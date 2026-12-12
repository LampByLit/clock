import type { DialEvent } from "./types";
import { LIME_DIM } from "./colors";

export const RIM_NEWS_DWELL_MS = 12_000;

const NEWS_BASE = 10.5;
const NEWS_MIN = 9;
const NEWS_LINE = 12;
const HOLIDAY_BASE = 13;
const HOLIDAY_MIN = 10.5;
const HOLIDAY_LINE = 15;
const ASTRO_BASE = 12.5;
const ASTRO_MIN = 12.5;
const ASTRO_LINE = 16;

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
  squash = true,
) {
  const size = fitFontSize(ctx, text, maxWidth, base, min);
  ctx.font = `400 ${size}px "Inter", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  const w = ctx.measureText(text).width;
  ctx.save();
  if (squash && w > maxWidth) {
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

function isRimAstro(title: string): boolean {
  return !/\b(first|last)\s+quarter\b/i.test(title);
}

function rimAstroTitle(title: string): string {
  const m = title.match(
    /^(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+(equinox|solstice)$/i,
  );
  if (m) {
    const word = m[1]!;
    return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
  }
  return title;
}

/** Labels parallel to the spoke between rimInner and rimOuter. */
function drawParallelBand(
  ctx: CanvasRenderingContext2D,
  titles: string[],
  rimInner: number,
  rimOuter: number,
  spokeAngle: number,
  color: string,
  base: number,
  min: number,
  lineStep: number,
) {
  if (!titles.length) return;

  const radialWidth = Math.max(100, rimOuter - rimInner);
  const flip = spokeFlip(spokeAngle);

  ctx.save();
  ctx.translate(rimInner, 0);
  if (flip) ctx.rotate(Math.PI);

  const align: CanvasTextAlign = flip ? "right" : "left";
  const anchorX = flip ? radialWidth : 0;
  let y = -((titles.length - 1) * lineStep) / 2;

  for (const text of titles) {
    drawLine(ctx, text, anchorX, y, radialWidth, color, align, base, min, true);
    y += lineStep;
  }

  ctx.restore();
}

/** Solstices, New/Full Moon, etc. — perpendicular to the spoke at a fixed radius. */
function drawAstroBand(
  ctx: CanvasRenderingContext2D,
  items: DialEvent[],
  radius: number,
  daysInYear: number,
  spokeAngle: number,
) {
  const visible = items.filter((e) => isRimAstro(e.title));
  if (!visible.length) return;

  const maxW = Math.max(64, chordWidth(radius, daysInYear) * 2.4);
  const flip = spokeFlip(spokeAngle);

  ctx.save();
  ctx.translate(radius, 0);
  ctx.rotate(Math.PI / 2);
  if (flip) ctx.rotate(Math.PI);

  let y = -((visible.length - 1) * (ASTRO_LINE - 1)) / 2;

  for (const ev of visible) {
    drawLine(
      ctx,
      rimAstroTitle(ev.title),
      0,
      y,
      maxW,
      "rgba(210,255,140,0.88)",
      "center",
      ASTRO_BASE,
      ASTRO_MIN,
    );
    y += ASTRO_LINE - 1;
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
    holidayInner: number;
    holidayOuter: number;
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

  if (astro.length) {
    drawAstroBand(ctx, astro, radii.astroRadius, daysInYear, spokeAngle);
  }

  if (newsPair.length) {
    drawParallelBand(
      ctx,
      newsPair.map((e) => e.title),
      radii.newsInner,
      radii.newsOuter,
      spokeAngle,
      "rgba(255,255,255,0.78)",
      NEWS_BASE,
      NEWS_MIN,
      NEWS_LINE,
    );
  }

  if (holidays.length) {
    drawParallelBand(
      ctx,
      holidays.map((e) => e.title),
      radii.holidayInner,
      radii.holidayOuter,
      spokeAngle,
      LIME_DIM,
      HOLIDAY_BASE,
      HOLIDAY_MIN,
      HOLIDAY_LINE,
    );
  }
}