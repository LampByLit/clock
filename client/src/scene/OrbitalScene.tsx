import { useEffect, useRef } from "react";
import * as THREE from "three";
import { extrapolate, eclipticToThree, RADIUS_AU } from "../ephemeris/math";
import type { BodyId, EphemerisPayload } from "../ephemeris/types";
import { INNER_BODIES, OUTER_BODIES } from "../ephemeris/types";
import { CameraRig } from "./cameraRig";

const LABELS: Record<BodyId, string> = {
  sun: "Sun",
  mercury: "Mercury",
  venus: "Venus",
  earth: "Earth",
  moon: "Moon",
  mars: "Mars",
  jupiter: "Jupiter",
  saturn: "Saturn",
};

type Props = {
  ephemeris: EphemerisPayload;
};

type LabelEl = {
  root: HTMLDivElement;
  line: SVGLineElement;
};

export function OrbitalScene({ ephemeris }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const ephemerisRef = useRef(ephemeris);
  ephemerisRef.current = ephemeris;

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    const svg = svgRef.current;
    if (!wrap || !canvas || !svg) return;

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;

    const scene = new THREE.Scene();
    const rig = new CameraRig(1);
    scene.add(rig.camera);

    const stars = makeStars();
    scene.add(stars);

    const light = new THREE.DirectionalLight(0xfff2dd, 2.2);
    light.position.set(0, 0, 0);
    scene.add(light);
    scene.add(new THREE.AmbientLight(0x223044, 0.35));

    const meshes = new Map<BodyId, THREE.Mesh>();
    const atmospheres = new Map<BodyId, THREE.Mesh>();
    const allBodies: BodyId[] = [...INNER_BODIES, ...OUTER_BODIES];

    for (const id of allBodies) {
      const radius = RADIUS_AU[id] ?? 1e-4;
      const mesh = makeBodyMesh(id, radius);
      meshes.set(id, mesh);
      scene.add(mesh);
      if (id === "earth") {
        const atm = makeAtmosphere(radius);
        atmospheres.set(id, atm);
        scene.add(atm);
      }
    }

    const orbitLine = makeOrbitRing();
    scene.add(orbitLine);

    const labelLayer = document.createElement("div");
    labelLayer.className = "scene-labels";
    wrap.appendChild(labelLayer);

    const labels = new Map<BodyId, LabelEl>();
    for (const id of allBodies) {
      const root = document.createElement("div");
      root.className = `body-label${id === "earth" ? " body-label-earth" : ""}`;
      root.innerHTML = `<span class="pixel">${LABELS[id]}</span>`;
      labelLayer.appendChild(root);
      const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
      line.classList.add("leader");
      svg.appendChild(line);
      labels.set(id, { root, line });
    }

    const clockStart = performance.now();
    const projected = new THREE.Vector3();

    const resize = () => {
      const w = wrap.clientWidth;
      const h = wrap.clientHeight;
      renderer.setSize(w, h, false);
      rig.resize(w / h);
      svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);

    let frame = 0;
    const animate = () => {
      frame = requestAnimationFrame(animate);
      const now = new Date();
      const ep = ephemerisRef.current;
      const epochMs = new Date(ep.epoch).getTime();
      const dt = (now.getTime() - epochMs) / 1000;

      const positions = new Map<BodyId, THREE.Vector3>();
      for (const id of allBodies) {
        const state = ep.bodies[id];
        if (!state) continue;
        const p = extrapolate(state, dt);
        const t = eclipticToThree(p.x, p.y, p.z);
        const v = new THREE.Vector3(t.x, t.y, t.z);
        positions.set(id, v);
        const mesh = meshes.get(id);
        if (mesh) mesh.position.copy(v);
        const atm = atmospheres.get(id);
        if (atm) atm.position.copy(v);
      }

      const earthPos = positions.get("earth") ?? new THREE.Vector3(1, 0, 0);
      orbitLine.position.set(0, earthPos.y, 0);

      const elapsedS = (performance.now() - clockStart) / 1000;
      rig.update(elapsedS, earthPos);
      renderer.render(scene, rig.camera);

      const w = wrap.clientWidth;
      const h = wrap.clientHeight;
      for (const id of allBodies) {
        const label = labels.get(id);
        const pos = positions.get(id);
        const mesh = meshes.get(id);
        if (!label || !pos || !mesh) continue;

        const radius = RADIUS_AU[id] ?? 1e-4;
        projected.copy(pos).add(new THREE.Vector3(0, radius * 10, 0));
        projected.project(rig.camera);
        if (projected.z > 1) {
          label.root.style.opacity = "0";
          label.line.style.opacity = "0";
          continue;
        }
        const sx = (projected.x * 0.5 + 0.5) * w;
        const sy = (-projected.y * 0.5 + 0.5) * h;

        projected.copy(pos);
        projected.project(rig.camera);
        const bx = (projected.x * 0.5 + 0.5) * w;
        const by = (-projected.y * 0.5 + 0.5) * h;

        label.root.style.opacity = id === "sun" || INNER_BODIES.includes(id) ? "1" : "0.55";
        label.root.style.transform = `translate(${sx}px, ${sy}px)`;
        label.line.setAttribute("x1", String(bx));
        label.line.setAttribute("y1", String(by));
        label.line.setAttribute("x2", String(sx));
        label.line.setAttribute("y2", String(sy));
        label.line.style.opacity = label.root.style.opacity;
      }
    };
    animate();

    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      renderer.dispose();
      labelLayer.remove();
      for (const [, m] of meshes) {
        m.geometry.dispose();
        (m.material as THREE.Material).dispose();
      }
    };
  }, []);

  return (
    <div ref={wrapRef} className="scene-canvas-wrap">
      <canvas ref={canvasRef} className="scene-canvas" />
      <svg ref={svgRef} className="scene-leaders" aria-hidden />
    </div>
  );
}

function makeBodyMesh(id: BodyId, radius: number): THREE.Mesh {
  const geo = new THREE.SphereGeometry(radius, 64, 64);
  let mat: THREE.MeshStandardMaterial;
  if (id === "sun") {
    mat = new THREE.MeshBasicMaterial({ color: 0xffe4b8 });
  } else if (id === "earth") {
    mat = new THREE.MeshStandardMaterial({
      color: 0x3d7ab8,
      emissive: 0x0a1a28,
      metalness: 0.05,
      roughness: 0.85,
    });
  } else if (id === "moon") {
    mat = new THREE.MeshStandardMaterial({ color: 0x9a9a9a, roughness: 1 });
  } else {
    const palette: Partial<Record<BodyId, number>> = {
      mercury: 0x8c8c8c,
      venus: 0xd4a373,
      mars: 0xc14436,
      jupiter: 0xd4b08c,
      saturn: 0xc9b58c,
    };
    mat = new THREE.MeshStandardMaterial({
      color: palette[id] ?? 0x888888,
      roughness: 0.95,
    });
  }
  return new THREE.Mesh(geo, mat);
}

function makeAtmosphere(radius: number): THREE.Mesh {
  const geo = new THREE.SphereGeometry(radius * 1.03, 48, 48);
  const mat = new THREE.MeshBasicMaterial({
    color: 0x6ef0c2,
    transparent: true,
    opacity: 0.12,
    depthWrite: false,
  });
  return new THREE.Mesh(geo, mat);
}

function makeOrbitRing(): THREE.LineLoop {
  const segments = 256;
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i < segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(a), 0, Math.sin(a)));
  }
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  const mat = new THREE.LineBasicMaterial({
    color: 0x6ef0c2,
    transparent: true,
    opacity: 0.14,
  });
  const line = new THREE.LineLoop(geo, mat);
  line.scale.setScalar(1);
  return line;
}

function makeStars(): THREE.Points {
  const count = 3200;
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const r = 25 + Math.random() * 20;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    pos[i * 3 + 1] = r * Math.cos(phi);
    pos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({
    color: 0xc8d4e0,
    size: 0.02,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.7,
  });
  return new THREE.Points(geo, mat);
}