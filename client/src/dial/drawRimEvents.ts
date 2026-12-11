import type { DialEvent } from "./types";
import { LIME_DIM } from "./colors";

export const RIM_NEWS_DWELL_MS = 12_000;

const NEWS_BASE = 13.5;
const NEWS_MIN = 10;
const ASTRO_SIZE = 12.5;
const ASTRO_LINE_STEP = 19;
const ASTRO_RADIAL_STAGGER = 20;
const HOLIDAY_BASE = 13;
const LINE_STEP = 16;

function chordWidth(radius: number, daysInYear: number): number {
  const angle = (2 * Math.PI) / daysInYear;
  return 2 * radius * Math.sin(angle / 2) * 0.88;
}

function fitFontSize(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  base: number,
  min: number,
): number {
  let size = base;
  while (size >= min) {
    ctx.font = `400 ${size}px "Inter", sans-serif`;
    if (ctx.measureText(text).width <= maxWidth) return size;
    size -= 0.25;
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
) {
  const size = fitFontSize(ctx, text, maxWidth, base, min);
  ctx.font = `400 ${size}px "Inter", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  const w = ctx.measureText(text).width;
  ctx.save();
  if (w > maxWidth) {
    ctx.translate(x, y);
    ctx.scale(maxWidth / w, 1);
    ctx.fillText(text, 0, 0);
  } else {
    ctx.fillText(text, x, y);
  }
  ctx.restore();
}

function pickNewsPair(news: DialEvent[], rimPhaseMs: number): DialEvent[] {
  if (news.length === 0) return [];
  if (news.length === 1) return news;
  const slots = Math.max(1, Math.ceil(news.length / 2));
  const idx = Math.floor(rimPhaseMs / RIM_NEWS_DWELL_MS) % slots;
  const pair = news.slice(idx * 2, idx * 2 + 2);
  return pair.length ? pair : news.slice(0, 2);
}

function spokeFlip(spokeAngle: number): boolean {
  const half = spokeAngle % (Math.PI * 2);
  return half > Math.PI / 2 && half < (Math.PI * 3) / 2;
}

function astroSort(a: DialEvent, b: DialEvent): number {
  const rank = (t: string) => {
    const l = t.toLowerCase();
    if (l.includes("solstice")) return 0;
    if (l.includes("equinox")) return 1;
    if (l.includes("opposition")) return 2;
    if (l.includes("elongation")) return 3;
    return 4;
  };
  return rank(a.title) - rank(b.title);
}

function splitTwoLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  ctx.font = `400 ${ASTRO_SIZE}px "Inter", sans-serif`;
  const words = text.split(/\s+/);
  let line1 = "";
  let i = 0;
  for (; i < words.length; i++) {
    const next = line1 ? `${line1} ${words[i]}` : words[i]!;
    if (ctx.measureText(next).width > maxWidth && line1) break;
    line1 = next;
  }
  const rest = words.slice(i).join(" ");
  if (!rest) return [line1];
  return [line1, rest];
}

/** Fixed 12.5px astro line; wrap to a second tangent line before scaling. */
function drawAstroLine(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
) {
  ctx.font = `400 ${ASTRO_SIZE}px "Inter", sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "rgba(210,255,140,0.88)";

  if (ctx.measureText(text).width <= maxWidth) {
    ctx.fillText(text, x, y);
    return 1;
  }

  const lines = splitTwoLines(ctx, text, maxWidth);
  if (lines.length === 2) {
    ctx.fillText(lines[0]!, x, y - ASTRO_LINE_STEP / 2);
    const w2 = ctx.measureText(lines[1]!).width;
    if (w2 <= maxWidth) {
      ctx.fillText(lines[1]!, x, y + ASTRO_LINE_STEP / 2);
    } else {
      ctx.save();
      ctx.translate(x, y + ASTRO_LINE_STEP / 2);
      ctx.scale(maxWidth / w2, 1);
      ctx.fillText(lines[1]!, 0, 0);
      ctx.restore();
    }
    return 2;
  }

  const w = ctx.measureText(text).width;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(maxWidth / w, 1);
  ctx.fillText(text, 0, 0);
  ctx.restore();
  return 1;
}

/** Holidays + news — parallel to the spoke. */
function drawParallelBand(
  ctx: CanvasRenderingContext2D,
  items: DialEvent[],
  rimInner: number,
  rimOuter: number,
  spokeAngle: number,
) {
  if (!items.length) return;

  const radialWidth = Math.max(120, rimOuter - rimInner);
  const flip = spokeFlip(spokeAngle);

  ctx.save();
  ctx.translate(rimInner, 0);
  if (flip) ctx.rotate(Math.PI);

  const align: CanvasTextAlign = flip ? "right" : "left";
  const anchorX = flip ? radialWidth : 0;
  let y = -((items.length - 1) * LINE_STEP) / 2;

  for (const ev of items) {
    const color =
      ev.kind === "holiday" ? LIME_DIM : "rgba(255,255,255,0.84)";
    const base = ev.kind === "holiday" ? HOLIDAY_BASE : NEWS_BASE;
    drawLine(ctx, ev.title, anchorX, y, radialWidth, color, align, base, NEWS_MIN);
    y += LINE_STEP;
  }

  ctx.restore();
}

/**
 * Astro labels perpendicular to the spoke.
 * Alternate radius by day index to reduce overlap with neighbors; stack multiple
 * events on separate tangent lines (word-wrap within an event when needed).
 */
function drawAstroBand(
  ctx: CanvasRenderingContext2D,
  items: DialEvent[],
  baseRadius: number,
  daysInYear: number,
  spokeAngle: number,
  dayIndex: number,
) {
  if (!items.length) return;

  const tier = dayIndex % 2;
  const radius = baseRadius + tier * ASTRO_RADIAL_STAGGER;
  const maxW = chordWidth(radius, daysInYear);
  const flip = spokeFlip(spokeAngle);

  ctx.save();
  ctx.translate(radius, 0);
  ctx.rotate(Math.PI / 2);
  if (flip) ctx.rotate(Math.PI);

  const sorted = [...items].sort(astroSort);
  let y = -((sorted.length - 1) * ASTRO_LINE_STEP) / 2;

  for (const ev of sorted) {
    const linesUsed = drawAstroLine(ctx, ev.title, 0, y, maxW);
    y += ASTRO_LINE_STEP * linesUsed;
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
  dayKey: string,
  todayKey: string,
  leadingNews: readonly DialEvent[],
  dayIndex: number,
) {
  const holidays = events.filter((e) => e.kind === "holiday");
  const astro = events.filter((e) => e.kind === "astro");
  let news = events.filter((e) => e.kind === "news");

  if (dayKey === todayKey && leadingNews.length) {
    news = [...leadingNews];
  }

  const newsPair = pickNewsPair([...news], rimPhaseMs);

  if (astro.length) {
    drawAstroBand(
      ctx,
      astro,
      radii.astroRadius,
      daysInYear,
      spokeAngle,
      dayIndex,
    );
  }

  if (holidays.length || newsPair.length) {
    drawParallelBand(
      ctx,
      [...holidays, ...newsPair],
      radii.newsInner,
      radii.newsOuter,
      spokeAngle,
    );
  }
}