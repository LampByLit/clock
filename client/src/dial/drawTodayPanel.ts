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

function drawMiniOrbit(
  ctx: CanvasRenderingContext2D,
  earthOrbitAngle: number,
  cx: number,
  cy: number,
  radius: number,
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(200, 255, 66, 0.5)";
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
  ctx.fillStyle = "#ffe9c4";
  ctx.fill();
  const ex = Math.cos(earthOrbitAngle) * radius;
  const ey = Math.sin(earthOrbitAngle) * radius;
  ctx.beginPath();
  ctx.arc(ex, ey, 4.5, 0, Math.PI * 2);
  ctx.fillStyle = "#8ecfff";
  ctx.fill();
  ctx.strokeStyle = LIME_DIM;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(ex, ey);
  ctx.stroke();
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
  earthOrbitAngle: number,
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

  drawMiniOrbit(ctx, earthOrbitAngle, 36, -100, 32);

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