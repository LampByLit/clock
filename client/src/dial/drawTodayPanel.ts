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

/** Earth orbit e ≈ 0.0167; perihelion ≈ DOY 4 (Jan 4). */
const ORBIT_ECCENTRICITY = 0.01671;
const PERIHELION_DOY = 4;

function trueAnomalyFromDoy(doy: number, daysInYear: number): number {
  let m =
    ((doy - PERIHELION_DOY) / daysInYear) * Math.PI * 2;
  m %= Math.PI * 2;
  if (m < 0) m += Math.PI * 2;
  const e = ORBIT_ECCENTRICITY;
  let E = m;
  for (let i = 0; i < 10; i++) {
    const d = E - e * Math.sin(E) - m;
    E -= d / (1 - e * Math.cos(E));
  }
  return (
    2 *
    Math.atan2(
      Math.sqrt(1 + e) * Math.sin(E / 2),
      Math.sqrt(1 - e) * Math.cos(E / 2),
    )
  );
}

function orbitRadius(majorAxis: number, nu: number): number {
  const e = ORBIT_ECCENTRICITY;
  return (majorAxis * (1 - e * e)) / (1 + e * Math.cos(nu));
}

/** Real e ≈ 0.017 — exaggerate radial swing so perihelion vs aphelion reads at mini scale. */
const ORBIT_DISTANCE_EXAGGERATION = 5.5;

function displayOrbitRadius(semiMajor: number, nu: number): number {
  const physical = orbitRadius(semiMajor, nu);
  return semiMajor + (physical - semiMajor) * ORBIT_DISTANCE_EXAGGERATION;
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
    const rr = displayOrbitRadius(semiMajor, v);
    const px = rr * Math.cos(v);
    const py = rr * Math.sin(v);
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

function drawMiniOrbit(
  ctx: CanvasRenderingContext2D,
  doy: number,
  daysInYear: number,
  cx: number,
  cy: number,
  semiMajor: number,
) {
  const nu = trueAnomalyFromDoy(doy, daysInYear);
  const er = displayOrbitRadius(semiMajor, nu);
  const ex = er * Math.cos(nu);
  const ey = er * Math.sin(nu);
  const periR = displayOrbitRadius(semiMajor, 0);
  const aphR = displayOrbitRadius(semiMajor, Math.PI);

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
  ctx.moveTo(-aphR - 2, 0);
  ctx.lineTo(periR + 2, 0);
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
  for (const [px, py] of [
    [periR, 0],
    [-aphR, 0],
  ] as const) {
    ctx.beginPath();
    ctx.arc(px, py, 1.4, 0, Math.PI * 2);
    ctx.fill();
  }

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

  drawMiniOrbit(ctx, hud.dayOfYear, hud.daysInYear, 44, -152, ORBIT_SEMI_MAJOR);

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