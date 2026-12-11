import type { DialEvent } from "./types";
import { LIME_DIM } from "./colors";

export const RIM_NEWS_DWELL_MS = 12_000;

const NEWS_BASE = 13.5;
const NEWS_MIN = 10;
const ASTRO_BASE = 11.5;
const ASTRO_MIN = 7.5;
const HOLIDAY_BASE = 13;
const LINE_STEP = 16;

const ASTRO_RANK: Record<string, number> = {
  solstice: 0,
  equinox: 1,
  opposition: 2,
  elongation: 3,
  Moon: 4,
};

function chordWidth(radius: number, daysInYear: number): number {
  const angle = (2 * Math.PI) / daysInYear;
  return 2 * radius * Math.sin(angle / 2) * 0.82;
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
  const family = '"Inter", sans-serif';
  ctx.font = `400 ${size}px ${family}`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  const w = ctx.measureText(text).width;
  ctx.save();
  if (w > maxWidth) {
    ctx.translate(x, y);
    ctx.scale(maxWidth / w, 1);
    ctx.fillText(text, align === "right" ? 0 : 0, 0);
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

function compactAstro(title: string): string {
  return title
    .replace(/December/g, "Dec")
    .replace(/January/g, "Jan")
    .replace(/February/g, "Feb")
    .replace(/September/g, "Sep")
    .replace(/maximum/gi, "max")
    .replace(/First quarter/g, "1st qtr")
    .replace(/Last quarter/g, "Last qtr");
}

function pickSingleAstro(astro: DialEvent[]): DialEvent | null {
  if (!astro.length) return null;
  const sorted = [...astro].sort((a, b) => {
    const ra = astroRank(a.title);
    const rb = astroRank(b.title);
    return ra - rb;
  });
  return sorted[0]!;
}

function astroRank(title: string): number {
  const l = title.toLowerCase();
  if (l.includes("solstice")) return ASTRO_RANK.solstice!;
  if (l.includes("equinox")) return ASTRO_RANK.equinox!;
  if (l.includes("opposition")) return ASTRO_RANK.opposition!;
  if (l.includes("elongation")) return ASTRO_RANK.elongation!;
  return ASTRO_RANK.Moon!;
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

/** One compact astro label per day, perpendicular to the spoke (fits one angular slot). */
function drawAstroBand(
  ctx: CanvasRenderingContext2D,
  item: DialEvent,
  radius: number,
  daysInYear: number,
  spokeAngle: number,
) {
  const label = compactAstro(item.title);
  const maxW = chordWidth(radius, daysInYear);
  const flip = spokeFlip(spokeAngle);

  ctx.save();
  ctx.translate(radius, 0);
  ctx.rotate(Math.PI / 2);
  if (flip) ctx.rotate(Math.PI);

  drawLine(
    ctx,
    label,
    0,
    0,
    maxW,
    "rgba(210,255,140,0.88)",
    "center",
    ASTRO_BASE,
    ASTRO_MIN,
  );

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
) {
  const holidays = events.filter((e) => e.kind === "holiday");
  const astro = events.filter((e) => e.kind === "astro");
  let news = events.filter((e) => e.kind === "news");

  if (dayKey === todayKey && leadingNews.length) {
    news = [...leadingNews];
  }

  const newsPair = pickNewsPair([...news], rimPhaseMs);
  const astroOne = pickSingleAstro([...astro]);
  if (astroOne) {
    drawAstroBand(ctx, astroOne, radii.astroRadius, daysInYear, spokeAngle);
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