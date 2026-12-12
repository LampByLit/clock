import type { DialEvent } from "./types";
import { LIME_DIM } from "./colors";

export const RIM_NEWS_DWELL_MS = 16_000;
/** Ease-in at the start of each dwell only (avoids end+start double-fade glitch). */
export const NEWS_CROSSFADE_FRAC = 0.28;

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

function smootherstep(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x * x * x * (x * (x * 6 - 15) + 10);
}

/** True while the rim news crossfade should run at display refresh rate. */
export function rimNewsAnimating(rimPhaseMs: number, headlineCount: number): boolean {
  const slots = Math.max(1, Math.ceil(headlineCount / 2));
  if (slots <= 1) return false;
  const phase = rimPhaseMs / RIM_NEWS_DWELL_MS;
  const u = phase - Math.floor(phase);
  return u < NEWS_CROSSFADE_FRAC;
}

function newsPairAt(news: DialEvent[], slotIdx: number, _slots: number): DialEvent[] {
  const pair = news.slice(slotIdx * 2, slotIdx * 2 + 2);
  return pair.length ? pair : news.slice(0, 2);
}

type NewsBlend = {
  outgoing: string[];
  incoming: string[];
  outAlpha: number;
  inAlpha: number;
};

export function newsBlend(news: DialEvent[], rimPhaseMs: number): NewsBlend | null {
  if (!news.length) return null;
  const slots = Math.max(1, Math.ceil(news.length / 2));
  const cycle = rimPhaseMs / RIM_NEWS_DWELL_MS;
  const slotIdx = ((Math.floor(cycle) % slots) + slots) % slots;
  const u = cycle - Math.floor(cycle);

  const incoming = newsPairAt(news, slotIdx, slots).map((e) => e.title);

  if (slots <= 1) {
    return { outgoing: [], incoming, outAlpha: 0, inAlpha: 1 };
  }

  if (u < NEWS_CROSSFADE_FRAC) {
    const t = smootherstep(u / NEWS_CROSSFADE_FRAC);
    const outgoing = newsPairAt(
      news,
      (slotIdx - 1 + slots) % slots,
      slots,
    ).map((e) => e.title);
    return { outgoing, incoming, outAlpha: 1 - t, inAlpha: t };
  }

  return { outgoing: [], incoming, outAlpha: 0, inAlpha: 1 };
}

function titlesToBlocks(
  ctx: CanvasRenderingContext2D,
  titles: string[],
  radialWidth: number,
): string[][] {
  return titles.map((t) => wrapTitleLines(ctx, t, radialWidth, NEWS_SIZE));
}

function blocksHeight(blocks: string[][]): number {
  if (!blocks.length) return 0;
  const totalLines = blocks.reduce((n, b) => n + b.length, 0);
  const gapCount = Math.max(0, blocks.length - 1);
  return (
    totalLines * NEWS_LINE_STEP + gapCount * NEWS_HEADLINE_GAP - NEWS_LINE_STEP
  );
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

function paintNewsBlocks(
  ctx: CanvasRenderingContext2D,
  blocks: string[][],
  anchorX: number,
  startY: number,
  alpha: number,
) {
  if (!blocks.length || alpha <= 0.002) return;
  ctx.globalAlpha = alpha;
  let y = startY;
  for (let b = 0; b < blocks.length; b++) {
    for (const ln of blocks[b]!) {
      ctx.fillText(ln, anchorX, y);
      y += NEWS_LINE_STEP;
    }
    if (b < blocks.length - 1) y += NEWS_HEADLINE_GAP;
  }
}

/** Headlines along the spoke — one transform, shared vertical anchor when crossfading. */
function drawNewsBand(
  ctx: CanvasRenderingContext2D,
  blend: NewsBlend,
  rimInner: number,
  rimOuter: number,
  spokeAngle: number,
) {
  const { outgoing, incoming, outAlpha, inAlpha } = blend;
  if (
    (!outgoing.length && !incoming.length) ||
    (outAlpha <= 0.002 && inAlpha <= 0.002)
  ) {
    return;
  }

  const radialWidth = Math.max(100, rimOuter - rimInner);
  const flip = spokeFlip(spokeAngle);
  const family = '"Inter", sans-serif';

  const outBlocks = outgoing.length
    ? titlesToBlocks(ctx, outgoing, radialWidth)
    : [];
  const inBlocks = incoming.length
    ? titlesToBlocks(ctx, incoming, radialWidth)
    : [];

  const maxH = Math.max(
    blocksHeight(outBlocks),
    blocksHeight(inBlocks),
    NEWS_LINE_STEP,
  );
  const outH = blocksHeight(outBlocks);
  const inH = blocksHeight(inBlocks);
  const bandTop = -maxH / 2 + NEWS_LINE_STEP / 2;
  const outY = bandTop + (maxH - outH) / 2;
  const inY = bandTop + (maxH - inH) / 2;

  ctx.save();
  ctx.translate(rimInner, 0);
  if (flip) ctx.rotate(Math.PI);

  ctx.font = `400 ${NEWS_SIZE}px ${family}`;
  ctx.fillStyle = "rgba(255,255,255,0.82)";
  ctx.textBaseline = "middle";
  ctx.textAlign = flip ? "right" : "left";
  const anchorX = flip ? radialWidth : 0;

  paintNewsBlocks(ctx, outBlocks, anchorX, outY, outAlpha);
  paintNewsBlocks(ctx, inBlocks, anchorX, inY, inAlpha);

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

  const blend = newsBlend([...news], rimPhaseMs);

  if (astro.length) {
    drawAstroBand(ctx, astro, radii.astroRadius, daysInYear, spokeAngle);
  }

  if (blend) {
    drawNewsBand(
      ctx,
      blend,
      radii.newsInner,
      radii.newsOuter,
      spokeAngle,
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

export const RIM_NEWS_TEXTURE = {
  newsInner: 0.668,
  newsOuter: 0.752,
} as const;

type NewsHit = { uuid: string; left: number; top: number; right: number; bottom: number };

/** Bounding boxes in spoke-local texture units (origin at dial center, +x along spoke). */
export function leadingNewsHitBoxes(
  ctx: CanvasRenderingContext2D,
  leadingNews: readonly DialEvent[],
  rimPhaseMs: number,
  texHalf: number,
  spokeAngle: number,
): NewsHit[] {
  const blend = newsBlend([...leadingNews], rimPhaseMs);
  if (!blend) return [];

  const newsInner = texHalf * RIM_NEWS_TEXTURE.newsInner;
  const newsOuter = texHalf * RIM_NEWS_TEXTURE.newsOuter;
  const radialWidth = Math.max(100, newsOuter - newsInner);
  const flip = spokeFlip(spokeAngle);

  const byTitle = new Map<string, DialEvent>();
  for (const ev of leadingNews) {
    if (ev.uuid) byTitle.set(ev.title, ev);
  }

  const hits: NewsHit[] = [];
  const addPair = (titles: string[], alpha: number) => {
    if (alpha <= 0.08) return;
    if (!titles.length) return;
    const blocks = titlesToBlocks(ctx, titles, radialWidth);
    const h = blocksHeight(blocks);
    const bandTop = -h / 2 + NEWS_LINE_STEP / 2;
    let y = bandTop;
    for (let b = 0; b < blocks.length; b++) {
      const title = titles[b];
      const ev = title ? byTitle.get(title) : undefined;
      const uuid = ev?.uuid;
      if (uuid) {
        let maxW = 0;
        for (const ln of blocks[b]!) {
          ctx.font = `400 ${NEWS_SIZE}px "Inter", sans-serif`;
          maxW = Math.max(maxW, ctx.measureText(ln).width);
        }
        const top = y - NEWS_LINE_STEP / 2;
        const bottom =
          y +
          (blocks[b]!.length - 1) * NEWS_LINE_STEP +
          NEWS_LINE_STEP / 2;
        const w = Math.min(radialWidth, maxW + 4);
        const left = flip ? newsOuter - w : newsInner;
        const right = flip ? newsOuter : newsInner + w;
        hits.push({
          uuid,
          left,
          top,
          right,
          bottom,
        });
      }
      y += blocks[b]!.length * NEWS_LINE_STEP;
      if (b < blocks.length - 1) y += NEWS_HEADLINE_GAP;
    }
  };

  addPair(blend.outgoing, blend.outAlpha);
  addPair(blend.incoming, blend.inAlpha);
  return hits;
}