import type { DialHud } from "./drawDial";
import { LIME, LIME_DIM, LIME_SOFT } from "./colors";
import { drawMoonPhase } from "../moon/visual";
import { drawZodiacSign, drawZodiacWatermark } from "../zodiac/images";

const MONO = '"JetBrains Mono", monospace';
/** Right edge of hero block — wide enough for 12h `88:88:88 pm` at 38px mono */
const HERO_TIME_SLOT_W = 318;

function line(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  text: string,
  size: number,
  color: string,
  weight = "400",
  align: CanvasTextAlign = "left",
  maxWidth?: number,
  fontFamily = '"Inter", sans-serif',
) {
  let t = text;
  const font = `${weight} ${size}px ${fontFamily}`;
  if (maxWidth) {
    ctx.font = font;
    while (t.length > 1 && ctx.measureText(`${t}…`).width > maxWidth) {
      t = t.slice(0, -1);
    }
    if (t !== text) t = `${t}…`;
  }
  ctx.font = font;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  ctx.fillText(t, x, y);
}

function drawIsoCarouselLine(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  hud: DialHud,
  maxWidth: number,
) {
  const size = 11;
  const glyphH = 13;
  const sep = "  ·  ";
  ctx.font = `400 ${size}px "Inter", sans-serif`;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = LIME;

  let cx = x;
  ctx.fillText(hud.isoLine, cx, y);
  cx += ctx.measureText(hud.isoLine).width;
  cx += drawZodiacSign(ctx, hud.sunSignId, cx, y, glyphH);

  ctx.fillText(hud.isoLineAfterSign, cx, y);
  cx += ctx.measureText(hud.isoLineAfterSign).width;

  ctx.fillText(sep, cx, y);
  cx += ctx.measureText(sep).width;

  const limit = x + maxWidth;
  let carousel = hud.carouselLine;
  while (carousel.length > 1 && cx + ctx.measureText(`${carousel}…`).width > limit) {
    carousel = carousel.slice(0, -1);
  }
  if (carousel !== hud.carouselLine) carousel = `${carousel}…`;
  ctx.fillText(carousel, cx, y);
}

/** Earth e ≈ 0.0167; heliocentric perihelion direction (ecliptic), ~Jan 4. */
const ORBIT_ECCENTRICITY = 0.01671;
const PERIHELION_DIRECTION = (104.97 * Math.PI) / 180;
/** Stretch AU 0.983–1.017 on the ellipse track only (Earth uses mean radius). */
const DISPLAY_AU_STRETCH = 8;

function orbitAuFromTrueAnomaly(nu: number): number {
  const e = ORBIT_ECCENTRICITY;
  return (1 - e * e) / (1 + e * Math.cos(nu));
}

function auToDisplayRadius(semiMajor: number, distanceAu: number): number {
  return semiMajor + (distanceAu - 1) * semiMajor * DISPLAY_AU_STRETCH;
}

function orbitPoint(
  semiMajor: number,
  nu: number,
): { px: number; py: number; au: number } {
  const au = orbitAuFromTrueAnomaly(nu);
  const r = auToDisplayRadius(semiMajor, au);
  const theta = nu + PERIHELION_DIRECTION;
  return { px: r * Math.cos(theta), py: r * Math.sin(theta), au };
}

const ORBIT_SEMI_MAJOR = 52;
const SUN_DOT_R = 5.5;
const EARTH_DOT_R = 4.5;

function traceOrbitPath(
  ctx: CanvasRenderingContext2D,
  semiMajor: number,
  steps: number,
) {
  for (let i = 0; i <= steps; i++) {
    const v = (i / steps) * Math.PI * 2;
    const { px, py } = orbitPoint(semiMajor, v);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
}

function glowBody(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  fill: string,
  glow: string,
  blur: number,
) {
  ctx.save();
  ctx.shadowColor = glow;
  ctx.shadowBlur = blur;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
}

function orbitLabel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  text: string,
  alongX: number,
  alongY: number,
) {
  ctx.font = '400 8px "JetBrains Mono", monospace';
  ctx.fillStyle = "rgba(255, 255, 255, 0.48)";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x + alongX * 10, y + alongY * 10);
}

function drawMiniOrbit(
  ctx: CanvasRenderingContext2D,
  orbitAngle: number,
  cx: number,
  cy: number,
  semiMajor: number,
) {
  const ex = semiMajor * Math.cos(orbitAngle);
  const ey = semiMajor * Math.sin(orbitAngle);
  const peri = orbitPoint(semiMajor, 0);
  const aph = orbitPoint(semiMajor, Math.PI);

  ctx.save();
  ctx.translate(cx, cy);

  const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, semiMajor * 1.08);
  halo.addColorStop(0, "rgba(200, 255, 66, 0.06)");
  halo.addColorStop(0.55, "rgba(200, 255, 66, 0.02)");
  halo.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, semiMajor * 1.08, 0, Math.PI * 2);
  ctx.fill();

  ctx.setLineDash([3, 5]);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(aph.px - 2, aph.py);
  ctx.lineTo(peri.px + 2, peri.py);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.save();
  ctx.beginPath();
  traceOrbitPath(ctx, semiMajor, 128);
  ctx.strokeStyle = "rgba(200, 255, 66, 0.22)";
  ctx.lineWidth = 2;
  ctx.shadowColor = "rgba(200, 255, 66, 0.35)";
  ctx.shadowBlur = 5;
  ctx.stroke();
  ctx.restore();

  ctx.beginPath();
  traceOrbitPath(ctx, semiMajor, 128);
  ctx.strokeStyle = LIME_DIM;
  ctx.lineWidth = 0.75;
  ctx.stroke();

  ctx.fillStyle = LIME_DIM;
  for (const { px, py } of [peri, aph]) {
    ctx.beginPath();
    ctx.arc(px, py, 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
  const periLen = Math.hypot(peri.px, peri.py) || 1;
  const aphLen = Math.hypot(aph.px, aph.py) || 1;
  orbitLabel(ctx, peri.px, peri.py, "near · Jan", peri.px / periLen, peri.py / periLen);
  orbitLabel(ctx, aph.px, aph.py, "far · Jul", aph.px / aphLen, aph.py / aphLen);

  ctx.setLineDash([2, 4]);
  ctx.strokeStyle = "rgba(200, 255, 66, 0.32)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(ex, ey);
  ctx.stroke();
  ctx.setLineDash([]);

  glowBody(ctx, 0, 0, SUN_DOT_R, "#ffe9c4", "rgba(255, 220, 140, 0.9)", 14);
  glowBody(ctx, ex, ey, EARTH_DOT_R, "#8ecfff", "rgba(120, 190, 255, 0.85)", 11);

  ctx.restore();
}

/**
 * All HUD sits near y≈0 on today's spoke so it stays on the sharp focal band.
 * Layout: [ inner stats block ] — [ hero time ] — [ TODAY + ring on date num ]
 */
export function drawTodayPanel(
  ctx: CanvasRenderingContext2D,
  hud: DialHud,
  innerStart: number,
  rDateNum: number,
) {
  const statsR = innerStart + 62;
  const statsEndR = statsR + 380;
  const rMonth = rDateNum * (0.525 / 0.592);
  /* Right-aligned hero: tuck inward so long 12h times clear DEC on nearby day-6 spokes. */
  const timeR = Math.min(statsEndR - 72, rMonth - 160);
  const colW = 165;
  const lx = 0;
  const rx = colW + 16;

  const hudTop = -72;
  const hudBottom = 100;
  const hudCenterX = (statsR + timeR) / 2;
  const hudCenterY = (hudTop + hudBottom) / 2;
  const watermarkH = Math.min(
    timeR - statsR + HERO_TIME_SLOT_W * 0.55,
    (hudBottom - hudTop) * 1.35,
  );
  drawZodiacWatermark(ctx, hud.sunSignId, hudCenterX, hudCenterY, watermarkH);

  /* Stats + orbit: inner (sharp along focal axis) */
  ctx.save();
  ctx.translate(statsR, 0);

  drawMiniOrbit(ctx, hud.earthOrbitAngle, 44, -152, ORBIT_SEMI_MAJOR);

  line(ctx, lx, -36, hud.utcTime, 14, LIME, "500", "left", colW * 2 + 12);
  line(ctx, lx, -14, hud.civilDate, 14, "rgba(255,255,255,0.9)", "400", "left", colW * 2 + 12);

  line(ctx, lx, 30, hud.yearColLeft, 12, "rgba(255,255,255,0.78)", "400", "left", colW);
  line(ctx, rx, 30, hud.orbitColRight, 12, "rgba(255,255,255,0.78)", "400", "left", colW);
  line(ctx, lx, 48, hud.yearColLeft2, 11.5, "rgba(255,255,255,0.58)", "400", "left", colW);
  line(ctx, rx, 48, hud.orbitColRight2, 11.5, "rgba(255,255,255,0.58)", "400", "left", colW);
  line(ctx, lx, 66, hud.yearColLeft3, 11.5, "rgba(255,255,255,0.58)", "400", "left", colW);
  line(ctx, rx, 66, hud.orbitColRight3, 11.5, "rgba(255,255,255,0.58)", "400", "left", colW);

  drawIsoCarouselLine(ctx, lx, 86, hud, colW * 2 + 40);

  ctx.restore();

  /* Hero clock: fixed slot so digit ticks do not shift (proportional Inter jitters). */
  ctx.save();
  ctx.translate(timeR, 0);
  line(ctx, 0, -46, hud.localTime, 38, "#f5f7fa", "300", "right", HERO_TIME_SLOT_W, MONO);
  line(ctx, 0, -8, hud.timezoneLine, 12.5, LIME_DIM, "400", "right", HERO_TIME_SLOT_W, MONO);
  ctx.restore();

  const moonSpokeR = timeR + (rDateNum - timeR) * 0.42;
  drawMoonPhase(ctx, moonSpokeR, 0, 58);
}

/** Ring on today's date number only (CodePen ref); "TODAY" just inward of the ring. */
export function drawTodayDateRing(
  ctx: CanvasRenderingContext2D,
  rDateNum: number,
  dayPad: string,
  selected: boolean,
) {
  ctx.font = '600 17px "JetBrains Mono", monospace';
  const numW = ctx.measureText(dayPad).width;
  const cx = rDateNum + numW / 2;
  const ringR = 25;

  ctx.beginPath();
  ctx.arc(cx, 0, ringR, 0, Math.PI * 2);
  ctx.fillStyle = selected ? LIME_SOFT : "rgba(255,255,255,0.08)";
  ctx.fill();
  ctx.strokeStyle = selected ? LIME : "rgba(255,255,255,0.35)";
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.font = '500 11px "JetBrains Mono", monospace';
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  ctx.fillStyle = LIME;
  ctx.fillText("TODAY", cx - ringR - 8, 0);
}