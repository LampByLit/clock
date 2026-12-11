import type { DialEvent } from "./types";
import { LIME_DIM } from "./colors";

export const RIM_NEWS_DWELL_MS = 12_000;
const FADE_FRAC = 0.18;

const NEWS_BASE = 13.5;
const NEWS_MIN = 10;
const ASTRO_BASE = 12.5;
const ASTRO_MIN = 9.5;
const HOLIDAY_BASE = 13;
const LINE_STEP = 16;

function chordWidth(radius: number, daysInYear: number): number {
  const angle = (2 * Math.PI) / daysInYear;
  return 2 * radius * Math.sin(angle / 2) * 0.92;
}

function fitFontSize(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  base: number,
  min: number,
): number {
  const family = '"Inter", sans-serif';
  let size = base;
  while (size >= min) {
    ctx.font = `400 ${size}px ${family}`;
    if (ctx.measureText(text).width <= maxWidth) return size;
    size -= 0.3;
  }
  return min;
}

function drawLine(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  color: string,
  align: CanvasTextAlign,
  base: number,
  min: number,
  alpha = 1,
) {
  const size = fitFontSize(ctx, text, maxWidth, base, min);
  ctx.font = `400 ${size}px "Inter", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}

function newsFadeAlpha(rimPhaseMs: number): number {
  const t = (rimPhaseMs % RIM_NEWS_DWELL_MS) / RIM_NEWS_DWELL_MS;
  if (t < FADE_FRAC) return t / FADE_FRAC;
  if (t > 1 - FADE_FRAC) return (1 - t) / FADE_FRAC;
  return 1;
}

function pickNewsPair(news: DialEvent[], rimPhaseMs: number): DialEvent[] {
  if (news.length === 0) return [];
  const slots = Math.max(1, Math.ceil(news.length / 2));
  const idx = Math.floor(rimPhaseMs / RIM_NEWS_DWELL_MS) % slots;
  return news.slice(idx * 2, idx * 2 + 2);
}

function spokeFlip(spokeAngle: number): boolean {
  const half = spokeAngle % (Math.PI * 2);
  return half > Math.PI / 2 && half < (Math.PI * 3) / 2;
}

/** Holidays + news — parallel to the spoke, outer band. */
function drawParallelBand(
  ctx: CanvasRenderingContext2D,
  items: DialEvent[],
  rimInner: number,
  rimOuter: number,
  spokeAngle: number,
  rimPhaseMs: number,
  newsOnlyFade: boolean,
) {
  if (!items.length) return;

  const radialWidth = Math.max(100, rimOuter - rimInner);
  const flip = spokeFlip(spokeAngle);

  ctx.save();
  ctx.translate(rimInner, 0);
  if (flip) ctx.rotate(Math.PI);

  const align: CanvasTextAlign = flip ? "right" : "left";
  const anchorX = flip ? radialWidth : 0;
  let y = -((items.length - 1) * LINE_STEP) / 2;
  for (const ev of items) {
    const color =
      ev.kind === "holiday" ? LIME_DIM : "rgba(255,255,255,0.82)";
    const base = ev.kind === "holiday" ? HOLIDAY_BASE : NEWS_BASE;
    const min = NEWS_MIN;
    const a =
      ev.kind === "news" && newsOnlyFade ? newsFadeAlpha(rimPhaseMs) : 1;
    drawLine(ctx, ev.title, anchorX, y, radialWidth, color, align, base, min, a);
    y += LINE_STEP;
  }

  ctx.restore();
}

/** Moon phases, solstices, etc. — perpendicular to the spoke (tangent to the year ring). */
function drawAstroBand(
  ctx: CanvasRenderingContext2D,
  items: DialEvent[],
  radius: number,
  daysInYear: number,
  spokeAngle: number,
) {
  if (!items.length) return;

  const maxW = Math.max(64, chordWidth(radius, daysInYear) * 2.4);
  const flip = spokeFlip(spokeAngle);

  ctx.save();
  ctx.translate(radius, 0);
  ctx.rotate(Math.PI / 2);
  if (flip) ctx.rotate(Math.PI);

  const align: CanvasTextAlign = "center";
  let y = -((items.length - 1) * (LINE_STEP - 1)) / 2;

  for (const ev of items) {
    drawLine(
      ctx,
      ev.title,
      0,
      y,
      maxW,
      "rgba(210,255,140,0.82)",
      align,
      ASTRO_BASE,
      ASTRO_MIN,
    );
    y += LINE_STEP - 1;
  }

  ctx.restore();
}

export function drawRimEvents(
  ctx: CanvasRenderingContext2D,
  events: readonly DialEvent[],
  radii: {
    astroRadius: number;
    newsInner: number;
    newsOuter: number;
  },
  spokeAngle: number,
  daysInYear: number,
  rimPhaseMs: number,
) {
  const holidays = events.filter((e) => e.kind === "holiday");
  const astro = events.filter((e) => e.kind === "astro");
  const news = events.filter((e) => e.kind === "news");
  const newsPair = pickNewsPair([...news], rimPhaseMs);

  drawAstroBand(ctx, astro, radii.astroRadius, daysInYear, spokeAngle);

  const parallel = [...holidays, ...newsPair];
  drawParallelBand(
    ctx,
    parallel,
    radii.newsInner,
    radii.newsOuter,
    spokeAngle,
    rimPhaseMs,
    newsPair.length > 0,
  );
}