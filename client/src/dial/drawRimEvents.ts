import type { DialEvent } from "./types";
import { LIME_DIM } from "./colors";

export const RIM_NEWS_DWELL_MS = 16_000;
/** Fraction of each dwell spent easing in/out (overlap = crossfade). */
export const NEWS_CROSSFADE_FRAC = 0.34;

const NEWS_SIZE = 13.5;
const NEWS_LINE_STEP = 15;
const NEWS_HEADLINE_GAP = 6;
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

function smoothstep(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
}

function newsPairAt(news: DialEvent[], slotIdx: number, slots: number): DialEvent[] {
  const pair = news.slice(slotIdx * 2, slotIdx * 2 + 2);
  return pair.length ? pair : news.slice(0, 2);
}

type NewsFadeState = {
  primary: string[];
  primaryAlpha: number;
  secondary: string[];
  secondaryAlpha: number;
};

function newsFadeState(news: DialEvent[], rimPhaseMs: number): NewsFadeState | null {
  if (!news.length) return null;
  const slots = Math.max(1, Math.ceil(news.length / 2));
  const slotIdx = Math.floor(rimPhaseMs / RIM_NEWS_DWELL_MS) % slots;
  const phase =
    (rimPhaseMs % RIM_NEWS_DWELL_MS) / RIM_NEWS_DWELL_MS;

  const current = newsPairAt(news, slotIdx, slots).map((e) => e.title);

  if (slots <= 1) {
    return { primary: current, primaryAlpha: 1, secondary: [], secondaryAlpha: 0 };
  }

  const prev = newsPairAt(news, (slotIdx - 1 + slots) % slots, slots).map(
    (e) => e.title,
  );
  const next = newsPairAt(news, (slotIdx + 1) % slots, slots).map(
    (e) => e.title,
  );

  if (phase < NEWS_CROSSFADE_FRAC) {
    const t = smoothstep(phase / NEWS_CROSSFADE_FRAC);
    return {
      primary: current,
      primaryAlpha: t,
      secondary: prev,
      secondaryAlpha: 1 - t,
    };
  }
  if (phase > 1 - NEWS_CROSSFADE_FRAC) {
    const t = smoothstep((phase - (1 - NEWS_CROSSFADE_FRAC)) / NEWS_CROSSFADE_FRAC);
    return {
      primary: current,
      primaryAlpha: 1 - t,
      secondary: next,
      secondaryAlpha: t,
    };
  }

  return { primary: current, primaryAlpha: 1, secondary: [], secondaryAlpha: 0 };
}

function spokeFlip(spokeAngle: number): boolean {
  const half = spokeAngle % (Math.PI * 2);
  return half > Math.PI / 2 && half < (Math.PI * 3) / 2;
}

function isRimAstro(title: string): boolean {
  return !/\b(first|last)\s+quarter\b/i.test(title);
}

function wrapTitleLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  fontSize: number,
): string[] {
  const family = '"Inter", sans-serif';
  ctx.font = `400 ${fontSize}px ${family}`;
  const words = text.split(/\s+/).filter(Boolean);
  if (!words.length) return [];

  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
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

/** Headlines along the spoke — fixed size, wrap within the news band width. */
function drawNewsBand(
  ctx: CanvasRenderingContext2D,
  titles: string[],
  rimInner: number,
  rimOuter: number,
  spokeAngle: number,
  alpha = 1,
) {
  if (!titles.length || alpha <= 0.002) return;

  const radialWidth = Math.max(100, rimOuter - rimInner);
  const flip = spokeFlip(spokeAngle);
  const family = '"Inter", sans-serif';

  const blocks: string[][] = titles.map((t) =>
    wrapTitleLines(ctx, t, radialWidth, NEWS_SIZE),
  );
  const totalLines = blocks.reduce((n, b) => n + b.length, 0);
  const gapCount = Math.max(0, blocks.length - 1);
  const totalHeight =
    totalLines * NEWS_LINE_STEP +
    gapCount * NEWS_HEADLINE_GAP -
    NEWS_LINE_STEP;

  ctx.save();
  ctx.translate(rimInner, 0);
  if (flip) ctx.rotate(Math.PI);
  ctx.globalAlpha = alpha;

  ctx.font = `400 ${NEWS_SIZE}px ${family}`;
  ctx.fillStyle = "rgba(255,255,255,0.82)";
  ctx.textBaseline = "middle";
  ctx.textAlign = flip ? "right" : "left";
  const anchorX = flip ? radialWidth : 0;

  let y = -totalHeight / 2 + NEWS_LINE_STEP / 2;

  for (let b = 0; b < blocks.length; b++) {
    const lines = blocks[b]!;
    for (const ln of lines) {
      ctx.fillText(ln, anchorX, y);
      y += NEWS_LINE_STEP;
    }
    if (b < blocks.length - 1) y += NEWS_HEADLINE_GAP;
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

  const fade = newsFadeState([...news], rimPhaseMs);

  if (astro.length) {
    drawAstroBand(ctx, astro, radii.astroRadius, daysInYear, spokeAngle);
  }

  if (fade) {
    const band = {
      inner: radii.newsInner,
      outer: radii.newsOuter,
      spoke: spokeAngle,
    };
    if (fade.secondaryAlpha > 0 && fade.secondary.length) {
      drawNewsBand(
        ctx,
        fade.secondary,
        band.inner,
        band.outer,
        band.spoke,
        fade.secondaryAlpha,
      );
    }
    if (fade.primaryAlpha > 0 && fade.primary.length) {
      drawNewsBand(
        ctx,
        fade.primary,
        band.inner,
        band.outer,
        band.spoke,
        fade.primaryAlpha,
      );
    }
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