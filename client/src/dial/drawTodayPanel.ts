import type { DialHud } from "./drawDial";
import { LIME, LIME_DIM, LIME_SOFT } from "./colors";
import { drawMoonPhase } from "../moon/visual";
import {
  drawZodiacSign,
  drawZodiacWatermark,
  measureZodiacSignAdvance,
} from "../zodiac/images";

const MONO = '"JetBrains Mono", monospace';
/** Right edge of hero block — wide enough for 12h `88:88:88 pm` at 38px mono */
const HERO_TIME_SLOT_W = 318;
const HERO_TZ_SEP = "  ·  ";

/** TZ abbrev stays right-aligned at anchorX; location grows left without shifting TZ. */
function drawHeroTimezoneRow(
  ctx: CanvasRenderingContext2D,
  anchorX: number,
  y: number,
  timezoneAbbrev: string,
  location: string,
) {
  const size = 12.5;
  const font = `400 ${size}px ${MONO}`;
  ctx.font = font;
  ctx.textBaseline = "middle";
  ctx.fillStyle = LIME_DIM;
  ctx.textAlign = "right";

  ctx.fillText(timezoneAbbrev, anchorX, y);
  if (!location) return;

  const tzLeft = anchorX - ctx.measureText(timezoneAbbrev).width;
  ctx.fillText(HERO_TZ_SEP, tzLeft, y);
  const sepW = ctx.measureText(HERO_TZ_SEP).width;
  const locRight = tzLeft - sepW;

  const locMax = HERO_TIME_SLOT_W + 200;
  let loc = location;
  while (loc.length > 1 && ctx.measureText(loc).width > locMax) {
    loc = loc.slice(0, -1);
  }
  if (loc !== location) loc = `${loc}…`;
  ctx.fillText(loc, locRight, y);
}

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

const ISO_CAROUSEL_SEP = "  ·  ";
const ISO_CAROUSEL_BASE_SIZE = 11;
const ISO_CAROUSEL_MIN_SIZE = 6.5;

function measureIsoCarouselWidth(
  ctx: CanvasRenderingContext2D,
  hud: DialHud,
  size: number,
  glyphH: number,
): number {
  const font = `400 ${size}px "Inter", sans-serif`;
  ctx.font = font;
  return (
    ctx.measureText(hud.isoLine).width +
    measureZodiacSignAdvance(hud.sunSignId, glyphH) +
    ctx.measureText(hud.isoLineAfterSign).width +
    ctx.measureText(ISO_CAROUSEL_SEP).width +
    ctx.measureText(hud.carouselLine).width
  );
}

function isoCarouselFontSize(
  ctx: CanvasRenderingContext2D,
  hud: DialHud,
  maxWidth: number,
): { size: number; glyphH: number } {
  for (let size = ISO_CAROUSEL_BASE_SIZE; size >= ISO_CAROUSEL_MIN_SIZE; size -= 0.25) {
    const glyphH = (size / ISO_CAROUSEL_BASE_SIZE) * 13;
    if (measureIsoCarouselWidth(ctx, hud, size, glyphH) <= maxWidth) {
      return { size, glyphH };
    }
  }
  const glyphH = (ISO_CAROUSEL_MIN_SIZE / ISO_CAROUSEL_BASE_SIZE) * 13;
  return { size: ISO_CAROUSEL_MIN_SIZE, glyphH };
}

/** ISO week · zodiac · rotating stat — one line, scales down to fit (no truncation). */
function drawIsoCarouselLine(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  hud: DialHud,
  maxWidth: number,
) {
  const { size, glyphH } = isoCarouselFontSize(ctx, hud, maxWidth);
  let totalW = measureIsoCarouselWidth(ctx, hud, size, glyphH);
  const scale = totalW > maxWidth ? maxWidth / totalW : 1;

  ctx.save();
  if (scale < 1) {
    ctx.translate(x, y);
    ctx.scale(scale, 1);
    ctx.translate(-x, -y);
  }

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
  ctx.fillText(ISO_CAROUSEL_SEP, cx, y);
  cx += ctx.measureText(ISO_CAROUSEL_SEP).width;
  ctx.fillText(hud.carouselLine, cx, y);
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
  const statsEndR = statsR + 420;
  const rMonth = rDateNum * (0.525 / 0.592);
  /* Right-aligned hero: tuck inward so long 12h times clear DEC on nearby day-6 spokes. */
  const timeR = Math.min(statsEndR - 52, rMonth - 148);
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

  const isoCarouselW = Math.max(colW * 2 + 40, timeR - statsR - 12);
  drawIsoCarouselLine(ctx, lx, 86, hud, isoCarouselW);

  ctx.restore();

  /* Hero clock: fixed slot so digit ticks do not shift (proportional Inter jitters). */
  ctx.save();
  ctx.translate(timeR, 0);
  line(ctx, 0, -46, hud.localTime, 38, "#f5f7fa", "300", "right", HERO_TIME_SLOT_W, MONO);
  drawHeroTimezoneRow(ctx, 0, -8, hud.timezoneLine, hud.locationLine);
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