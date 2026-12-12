import * as THREE from "three";
import { onMoonVisualReady } from "../moon/visual";
import { onZodiacImagesReady, preloadZodiacImages } from "../zodiac/images";
import { drawDialTexture, TEX_SIZE, type DialHud } from "./drawDial";
import { leadingNewsHitBoxes, rimNewsAnimating } from "./drawRimEvents";
import type { DialEvent } from "./types";
import { buildYearDays, todayKey, type YearDay } from "./yearDays";

const DISC_RADIUS = 16;

const STAR_VERTEX = `
  attribute vec3 aColor;
  attribute float aSize;
  attribute float aPhase;
  varying vec3 vColor;
  varying float vAlpha;
  uniform float uTime;
  uniform float uShimmer;
  uniform float uPixelRatio;
  void main() {
    vColor = aColor;
    float twinkle = 0.55 + 0.45 * sin(uTime * 1.4 + aPhase);
    vAlpha = mix(0.68, twinkle, clamp(uShimmer, 0.0, 1.5));
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * uPixelRatio * (10.5 / -mvPosition.z);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const STAR_FRAGMENT = `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    if (d > 0.5) discard;
    float soft = smoothstep(0.5, 0.12, d);
    gl_FragColor = vec4(vColor, soft * vAlpha * 0.78);
  }
`;

const POST_VERTEX = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position, 1.0);
  }
`;

const POST_FRAGMENT = `
  uniform sampler2D tDiffuse;
  uniform vec2 uResolution;
  uniform float uFocusY;
  uniform float uBlurAmount;
  uniform float uTime;
  varying vec2 vUv;
  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }
  void main() {
    float tiltedY = vUv.y + (vUv.x - 0.5) * 0.10;
    float dist = abs(tiltedY - uFocusY);
    float coc = smoothstep(0.12, 0.52, dist) * uBlurAmount * 0.011;
    vec2 aspect = vec2(uResolution.y / uResolution.x, 1.0);
    vec4 col = vec4(0.0);
    if (coc < 0.0005) {
      col = texture2D(tDiffuse, vUv);
    } else {
      const int SAMPLES = 16;
      float goldenAngle = 2.39996323;
      for (int i = 0; i < SAMPLES; i++) {
        float fi = float(i);
        float r = sqrt((fi + 0.5) / float(SAMPLES)) * coc;
        float a = fi * goldenAngle;
        vec2 offset = vec2(cos(a), sin(a)) * aspect * r;
        col += texture2D(tDiffuse, clamp(vUv + offset, 0.001, 0.999));
      }
      col /= float(SAMPLES);
    }
    float grain = (hash(vUv * uResolution + fract(uTime) * 100.0) - 0.5) * 0.018;
    float vig = 1.0 - smoothstep(0.55, 1.25, length((vUv - 0.5) * vec2(1.1, 1.0)));
    col.rgb = col.rgb * mix(0.84, 1.04, vig) + grain;
    gl_FragColor = col;
  }
`;

const RECENTER_LERP = 0.026;
const TRACK_LERP = 0.09;
const DRAG_GAIN = 0.0022;
const WHEEL_VEL_GAIN = 0.0038;
const SPIN_FRICTION = 4.2;
const CLICK_MOVE_PX = 6;
const TEX_PER_DISC = TEX_SIZE / 2 / DISC_RADIUS;

export type OrbitalDialHandle = {
  dispose: () => void;
  setNow: (d: Date) => void;
  setTimeZone: (tz: string) => void;
  setEarthOrbit: (angleRad: number, distanceAu: number) => void;
  setHud: (hud: DialHud) => void;
  setDialEvents: (
    byDate: Record<string, DialEvent[]>,
    leading: DialEvent[],
  ) => void;
};

export function createOrbitalDial(container: HTMLElement): OrbitalDialHandle {
  let timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  let now = new Date();
  let earthOrbitAngle = 0;
  let earthDistanceAu = 1;

  let days: YearDay[] = [];
  let dayIndexByKey = new Map<string, number>();

  const dialCanvas = document.createElement("canvas");
  dialCanvas.width = TEX_SIZE;
  dialCanvas.height = TEX_SIZE;
  const ctx2d = dialCanvas.getContext("2d");
  if (!ctx2d) throw new Error("2d context unavailable");
  const ctx: CanvasRenderingContext2D = ctx2d;

  let hoveredKey: string | null = null;
  let hud: DialHud = {
    localTime: "00:00:00",
    utcTime: "",
    civilDate: "",
    timezoneLine: "",
    locationLine: "",
    yearColLeft: "",
    yearColLeft2: "",
    yearColLeft3: "",
    orbitColRight: "",
    orbitColRight2: "",
    orbitColRight3: "",
    isoLine: "",
    sunSignId: "capricorn",
    isoLineAfterSign: "",
    carouselLine: "",
    hintLine: "",
  };
  let lastHudKey = "";
  let eventsByDate = new Map<string, DialEvent[]>();
  let leadingNews: DialEvent[] = [];

  function rebuildCalendar() {
    const built = buildYearDays(now, timeZone);
    days = built.days;
    dayIndexByKey = built.dayIndexByKey;
  }

  function redrawDial() {
    drawDialTexture(ctx, {
      days,
      daysInYear: days.length,
      todayKey: todayKey(now, timeZone),
      hoveredKey,
      earthOrbitAngle,
      earthDistanceAu,
      hud,
      eventsByDate,
      rimPhaseMs: performance.now(),
      leadingNews,
    });
    dialTexture.needsUpdate = true;
  }

  rebuildCalendar();

  preloadZodiacImages();
  const offZodiacReady = onZodiacImagesReady(() => redrawDial());
  const offMoonReady = onMoonVisualReady(() => redrawDial());

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x050608);

  const camera = new THREE.PerspectiveCamera(
    34,
    window.innerWidth / window.innerHeight,
    0.1,
    120,
  );

  const dialTexture = new THREE.CanvasTexture(dialCanvas);
  dialTexture.anisotropy = Math.min(
    16,
    renderer.capabilities.getMaxAnisotropy(),
  );
  dialTexture.generateMipmaps = false;
  dialTexture.minFilter = THREE.LinearFilter;
  dialTexture.magFilter = THREE.LinearFilter;

  redrawDial();

  const discGroup = new THREE.Group();
  const discMesh = new THREE.Mesh(
    new THREE.CircleGeometry(DISC_RADIUS, 160),
    new THREE.MeshBasicMaterial({ map: dialTexture }),
  );
  discGroup.add(discMesh);
  scene.add(discGroup);

  const BG_STARS = 28000;
  const bgPos = new Float32Array(BG_STARS * 3);
  const bgCol = new Float32Array(BG_STARS * 3);
  const bgSize = new Float32Array(BG_STARS);
  const bgPhase = new Float32Array(BG_STARS);

  for (let i = 0; i < BG_STARS; i++) {
    const u = Math.random();
    const v = Math.random();
    const theta = 2 * Math.PI * u;
    const phi = Math.acos(2 * v - 1);
    const radius = 28 + Math.random() * 55;
    bgPos[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
    bgPos[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
    bgPos[i * 3 + 2] = -12 - Math.random() * 45;
    const t = Math.random();
    if (t < 0.75) {
      bgCol[i * 3] = 0.9;
      bgCol[i * 3 + 1] = 0.93;
      bgCol[i * 3 + 2] = 0.98;
    } else if (t < 0.9) {
      bgCol[i * 3] = 0.79;
      bgCol[i * 3 + 1] = 1;
      bgCol[i * 3 + 2] = 0.35;
    } else {
      bgCol[i * 3] = 0.86;
      bgCol[i * 3 + 1] = 0.95;
      bgCol[i * 3 + 2] = 0.65;
    }
    bgSize[i] = 0.8 + Math.random() * 2.8;
    bgPhase[i] = Math.random() * Math.PI * 2;
  }

  const bgGeo = new THREE.BufferGeometry();
  bgGeo.setAttribute("position", new THREE.BufferAttribute(bgPos, 3));
  bgGeo.setAttribute("aColor", new THREE.BufferAttribute(bgCol, 3));
  bgGeo.setAttribute("aSize", new THREE.BufferAttribute(bgSize, 1));
  bgGeo.setAttribute("aPhase", new THREE.BufferAttribute(bgPhase, 1));

  const bgStarMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uShimmer: { value: 1.15 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
    },
    vertexShader: STAR_VERTEX,
    fragmentShader: STAR_FRAGMENT,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  scene.add(new THREE.Points(bgGeo, bgStarMat));

  const STAR_COUNT = 18500;
  const starPos = new Float32Array(STAR_COUNT * 3);
  const starCol = new Float32Array(STAR_COUNT * 3);
  const starSize = new Float32Array(STAR_COUNT);
  const starPhase = new Float32Array(STAR_COUNT);

  for (let i = 0; i < STAR_COUNT; i++) {
    const angle = Math.random() * Math.PI * 2;
    const bandBias = Math.pow(Math.random(), 0.65);
    const radius = DISC_RADIUS * (0.635 + bandBias * 0.36);
    starPos[i * 3] = Math.cos(angle) * radius;
    starPos[i * 3 + 1] = Math.sin(angle) * radius;
    starPos[i * 3 + 2] = (Math.random() - 0.5) * 0.06 + 0.02;
    const colorType = Math.random();
    if (colorType < 0.82) {
      starCol[i * 3] = 0.88;
      starCol[i * 3 + 1] = 0.91;
      starCol[i * 3 + 2] = 0.96;
    } else if (colorType < 0.94) {
      starCol[i * 3] = 0.91;
      starCol[i * 3 + 1] = 0.61;
      starCol[i * 3 + 2] = 0.24;
    } else {
      starCol[i * 3] = 0.88;
      starCol[i * 3 + 1] = 0.42;
      starCol[i * 3 + 2] = 0.62;
    }
    starSize[i] = 1.1 + Math.random() * 2.4;
    starPhase[i] = Math.random() * Math.PI * 2;
  }

  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute("aColor", new THREE.BufferAttribute(starCol, 3));
  starGeo.setAttribute("aSize", new THREE.BufferAttribute(starSize, 1));
  starGeo.setAttribute("aPhase", new THREE.BufferAttribute(starPhase, 1));

  const starMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uShimmer: { value: 1 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
    },
    vertexShader: STAR_VERTEX,
    fragmentShader: STAR_FRAGMENT,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  discGroup.add(new THREE.Points(starGeo, starMat));

  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  const renderTarget = new THREE.WebGLRenderTarget(
    Math.floor(window.innerWidth * pixelRatio),
    Math.floor(window.innerHeight * pixelRatio),
    {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
    },
  );

  const postScene = new THREE.Scene();
  const postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const postMat = new THREE.ShaderMaterial({
    uniforms: {
      tDiffuse: { value: renderTarget.texture },
      uResolution: {
        value: new THREE.Vector2(window.innerWidth, window.innerHeight),
      },
      uFocusY: { value: 0.5 },
      uBlurAmount: { value: 0.88 },
      uTime: { value: 0 },
    },
    vertexShader: POST_VERTEX,
    fragmentShader: POST_FRAGMENT,
  });
  postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), postMat));

  const tiltDeg = 48;

  function updateCameraFromTilt() {
    const tiltRad = (tiltDeg * Math.PI) / 180;
    const distance = 10.4;
    const focusAnchorX = DISC_RADIUS * 0.56;
    camera.position.set(
      focusAnchorX + Math.sin(tiltRad) * 1.5,
      -Math.sin(tiltRad) * distance * 0.72,
      Math.cos(tiltRad) * distance * 0.88 + 1.55,
    );
    camera.lookAt(focusAnchorX - 0.55, 0.18, 0);
  }
  updateCameraFromTilt();

  let currentRotation = 0;
  let targetRotation = 0;
  let spinVelocity = 0;

  function focusToday(immediate = false) {
    const key = todayKey(now, timeZone);
    const index = dayIndexByKey.get(key);
    if (index === undefined) return;
    const desired = days[index]!.angle;
    let diff = desired - currentRotation;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    targetRotation = currentRotation + diff;
    if (immediate) currentRotation = targetRotation;
  }

  focusToday(true);

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let isDragging = false;
  let dragMoved = false;
  let isRecentering = true;
  let lastPointerY = 0;
  let pointerDownX = 0;
  let pointerDownY = 0;
  let lastMoveTs = 0;
  let hoveredNewsUuid: string | null = null;
  const webglElement = renderer.domElement;

  function getDateFromPointer(clientX: number, clientY: number) {
    pointer.x = (clientX / window.innerWidth) * 2 - 1;
    pointer.y = -(clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObject(discMesh);
    if (!hits.length) return null;
    const localPoint = discGroup.worldToLocal(hits[0]!.point.clone());
    const radius = Math.hypot(localPoint.x, localPoint.y);
    if (radius < DISC_RADIUS * 0.2 || radius > DISC_RADIUS * 0.99) return null;
    let angle = Math.atan2(-localPoint.y, localPoint.x);
    if (angle < 0) angle += Math.PI * 2;
    const index =
      Math.round((angle / (Math.PI * 2)) * days.length) % days.length;
    return days[index] ?? null;
  }

  function discLocalFromPointer(clientX: number, clientY: number) {
    pointer.x = (clientX / window.innerWidth) * 2 - 1;
    pointer.y = -(clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObject(discMesh);
    if (!hits.length) return null;
    return discGroup.worldToLocal(hits[0]!.point.clone());
  }

  function newsUuidAtPointer(clientX: number, clientY: number): string | null {
    if (!leadingNews.length) return null;
    const local = discLocalFromPointer(clientX, clientY);
    if (!local) return null;

    const key = todayKey(now, timeZone);
    const today = days[dayIndexByKey.get(key) ?? -1];
    if (!today) return null;

    const spokeAngle = today.angle;
    const cos = Math.cos(-spokeAngle);
    const sin = Math.sin(-spokeAngle);
    const tx = local.x * TEX_PER_DISC;
    const ty = local.y * TEX_PER_DISC;
    const sx = tx * cos - ty * sin;
    const sy = tx * sin + ty * cos;

    const rimMs = performance.now();
    const boxes = leadingNewsHitBoxes(
      ctx,
      leadingNews,
      rimMs,
      TEX_SIZE / 2,
      spokeAngle,
    );
    const pad = 6;
    for (const box of boxes) {
      if (
        sx >= box.left - pad &&
        sx <= box.right + pad &&
        sy >= box.top - pad &&
        sy <= box.bottom + pad
      ) {
        return box.uuid;
      }
    }
    return null;
  }

  const onPointerDown = (e: PointerEvent) => {
    if (e.button !== 0) return;
    isDragging = true;
    dragMoved = false;
    isRecentering = false;
    spinVelocity = 0;
    pointerDownX = e.clientX;
    pointerDownY = e.clientY;
    lastPointerY = e.clientY;
    lastMoveTs = e.timeStamp;
    webglElement.setPointerCapture?.(e.pointerId);
  };

  const onPointerMove = (e: PointerEvent) => {
    if (isDragging) {
      const dy = e.clientY - lastPointerY;
      if (
        !dragMoved &&
        Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY) >
          CLICK_MOVE_PX
      ) {
        dragMoved = true;
      }
      const dtMs = Math.max(4, e.timeStamp - lastMoveTs);
      const delta = -dy * DRAG_GAIN;
      currentRotation += delta;
      targetRotation = currentRotation;
      const instVel = delta / (dtMs / 1000);
      spinVelocity = spinVelocity * 0.35 + instVel * 0.65;
      lastPointerY = e.clientY;
      lastMoveTs = e.timeStamp;
      return;
    }
    const hit = getDateFromPointer(e.clientX, e.clientY);
    const nextKey = hit?.key ?? null;
    if (nextKey !== hoveredKey) {
      hoveredKey = nextKey;
      redrawDial();
    }
    const newsUuid = newsUuidAtPointer(e.clientX, e.clientY);
    if (newsUuid !== hoveredNewsUuid) {
      hoveredNewsUuid = newsUuid;
    }
    webglElement.style.cursor = newsUuid
      ? "pointer"
      : hit
        ? "pointer"
        : "grab";
  };

  const onPointerUp = (e: PointerEvent) => {
    const wasDragging = isDragging;
    isDragging = false;
    try {
      webglElement.releasePointerCapture?.(e.pointerId);
    } catch {
      /* ok */
    }
    if (
      wasDragging &&
      !dragMoved &&
      e.button === 0
    ) {
      const uuid = newsUuidAtPointer(e.clientX, e.clientY);
      if (uuid) {
        window.open(
          `/api/news/go?uuid=${encodeURIComponent(uuid)}`,
          "_blank",
          "noopener,noreferrer",
        );
        spinVelocity = 0;
        return;
      }
    }
  };

  const onWheel = (e: WheelEvent) => {
    e.preventDefault();
    isRecentering = false;
    spinVelocity -= e.deltaY * WHEEL_VEL_GAIN;
  };

  const onResize = () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h);
    renderTarget.setSize(Math.floor(w * ratio), Math.floor(h * ratio));
    postMat.uniforms.uResolution.value.set(w, h);
    starMat.uniforms.uPixelRatio.value = ratio;
    bgStarMat.uniforms.uPixelRatio.value = ratio;
  };

  webglElement.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerUp);
  webglElement.addEventListener("wheel", onWheel, { passive: false });
  window.addEventListener("resize", onResize);

  const clock = new THREE.Clock();
  let frame = 0;
  let lastYear = buildYearDays(now, timeZone).year;
  let lastTodayKey = todayKey(now, timeZone);

  function syncCalendarIfYearChanged(): boolean {
    const y = buildYearDays(now, timeZone).year;
    if (y === lastYear) return false;
    lastYear = y;
    rebuildCalendar();
    focusToday(true);
    return true;
  }

  let newsAnimActive = false;

  const animate = () => {
    frame = requestAnimationFrame(animate);
    const elapsed = clock.getElapsedTime();
    const rimMs = performance.now();
    const animating = rimNewsAnimating(rimMs, leadingNews.length);
    if (animating) {
      newsAnimActive = true;
      redrawDial();
    } else if (newsAnimActive) {
      newsAnimActive = false;
      redrawDial();
    }

    const dt = Math.min(0.05, clock.getDelta());

    if (isDragging) {
      currentRotation += (targetRotation - currentRotation) * TRACK_LERP;
    } else if (Math.abs(spinVelocity) > 0.015) {
      currentRotation += spinVelocity * dt;
      targetRotation = currentRotation;
      spinVelocity *= Math.exp(-SPIN_FRICTION * dt);
    } else {
      spinVelocity = 0;
      if (!isRecentering) {
        isRecentering = true;
        focusToday();
      }
      focusToday();
      const delta = Math.abs(targetRotation - currentRotation);
      const lerp =
        isRecentering && delta > 0.004 ? RECENTER_LERP : TRACK_LERP;
      currentRotation += (targetRotation - currentRotation) * lerp;
      if (isRecentering && delta < 0.004) isRecentering = false;
    }

    if (syncCalendarIfYearChanged()) redrawDial();

    discGroup.rotation.z = currentRotation;

    bgStarMat.uniforms.uTime.value = elapsed;
    starMat.uniforms.uTime.value = elapsed;
    postMat.uniforms.uTime.value = elapsed;

    renderer.setRenderTarget(renderTarget);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(postScene, postCamera);
  };
  animate();

  return {
    dispose() {
      cancelAnimationFrame(frame);
      webglElement.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      webglElement.removeEventListener("wheel", onWheel);
      window.removeEventListener("resize", onResize);
      renderer.dispose();
      discMesh.geometry.dispose();
      (discMesh.material as THREE.Material).dispose();
      dialTexture.dispose();
      container.removeChild(webglElement);
      offZodiacReady();
      offMoonReady();
    },
    setNow(d: Date) {
      now = d;
      if (syncCalendarIfYearChanged()) redrawDial();
      const key = todayKey(now, timeZone);
      if (key !== lastTodayKey) {
        lastTodayKey = key;
        redrawDial();
      }
    },
    setTimeZone(tz: string) {
      if (tz === timeZone) return;
      timeZone = tz;
      rebuildCalendar();
      redrawDial();
      focusToday(true);
      isRecentering = false;
    },
    setEarthOrbit(angleRad: number, distanceAu: number) {
      const changed =
        Math.abs(angleRad - earthOrbitAngle) > 0.0005 ||
        Math.abs(distanceAu - earthDistanceAu) > 0.0001;
      earthOrbitAngle = angleRad;
      earthDistanceAu = distanceAu;
      if (changed) redrawDial();
    },
    setHud(next: DialHud) {
      const key = JSON.stringify(next);
      if (key === lastHudKey) return;
      lastHudKey = key;
      hud = next;
      redrawDial();
    },
    setDialEvents(byDate: Record<string, DialEvent[]>, leading: DialEvent[]) {
      eventsByDate = new Map(Object.entries(byDate));
      leadingNews = leading;
      redrawDial();
    },
  };
}