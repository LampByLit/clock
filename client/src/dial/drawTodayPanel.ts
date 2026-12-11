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

function drawIsoZodiacLine(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  hud: DialHud,
  maxWidth: number,
) {
  const size = 11;
  const glyphH = 13;
  ctx.font = `400 ${size}px "Inter", sans-serif`;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = LIME;

  let cx = x;
  const limit = x + maxWidth;
  ctx.fillText(hud.isoLine, cx, y);
  cx += ctx.measureText(hud.isoLine).width;
  if (cx > limit) return;
  cx += drawZodiacSign(ctx, hud.sunSignId, cx, y, glyphH);
  if (cx > limit) return;

  let tail = hud.isoLineAfterSign;
  while (
    tail.length > 1 &&
    cx + ctx.measureText(`${tail}…`).width > limit
  ) {
    tail = tail.slice(0, -1);
  }
  if (tail !== hud.isoLineAfterSign) tail = `${tail}…`;
  ctx.fillText(tail, cx, y);
}

/** Rotating stat — full width below ISO row; wraps to two lines before truncating. */
function drawCarouselLine(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  text: string,
  maxWidth: number,
) {
  const size = 11;
  const lineGap = 14;
  const font = `400 ${size}px "Inter", sans-serif`;
  ctx.font = font;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = LIME;

  if (!text) return;

  if (ctx.measureText(text).width <= maxWidth) {
    ctx.fillText(text, x, y);
    return;
  }

  const words = text.split(/\s+/);
  let line1 = "";
  let i = 0;
  for (; i < words.length; i++) {
    const next = line1 ? `${line1} ${words[i]}` : words[i]!;
    if (ctx.measureText(next).width > maxWidth && line1) break;
    line1 = next;
  }
  const rest = words.slice(i).join(" ");
  if (!rest) {
    let t = line1;
    while (t.length > 1 && ctx.measureText(`${t}…`).width > maxWidth) {
      t = t.slice(0, -1);
    }
    ctx.fillText(t !== line1 ? `${t}…` : t, x, y);
    return;
  }

  ctx.fillText(line1, x, y);

  let line2 = rest;
  while (line2.length > 1 && ctx.measureText(`${line2}…`).width > maxWidth) {
    line2 = line2.slice(0, -1);
  }
  if (line2 !== rest) line2 = `${line2}…`;
  ctx.fillText(line2, x, y + lineGap);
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

  /* Stats: inner (sharp along focal axis) */
  ctx.save();
  ctx.translate(statsR, 0);

  line(ctx, lx, -36, hud.utcTime, 14, LIME, "500", "left", colW * 2 + 12);
  line(ctx, lx, -14, hud.civilDate, 14, "rgba(255,255,255,0.9)", "400", "left", colW * 2 + 12);

  line(ctx, lx, 30, hud.yearColLeft, 12, "rgba(255,255,255,0.78)", "400", "left", colW);
  line(ctx, rx, 30, hud.orbitColRight, 12, "rgba(255,255,255,0.78)", "400", "left", colW);
  line(ctx, lx, 48, hud.yearColLeft2, 11.5, "rgba(255,255,255,0.58)", "400", "left", colW);
  line(ctx, rx, 48, hud.orbitColRight2, 11.5, "rgba(255,255,255,0.58)", "400", "left", colW);
  line(ctx, lx, 66, hud.yearColLeft3, 11.5, "rgba(255,255,255,0.58)", "400", "left", colW);
  line(ctx, rx, 66, hud.orbitColRight3, 11.5, "rgba(255,255,255,0.58)", "400", "left", colW);

  const hudTextW = colW * 2 + 40;
  const carouselW = Math.max(hudTextW, timeR - statsR - 16);
  drawIsoZodiacLine(ctx, lx, 82, hud, hudTextW);
  drawCarouselLine(ctx, lx, 100, hud.carouselLine, carouselW);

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