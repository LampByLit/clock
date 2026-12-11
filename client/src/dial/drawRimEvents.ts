import type { DialEvent } from "./types";
import { LIME_DIM } from "./colors";

const BASE_SIZE = 14;
const MIN_SIZE = 10.5;
const LINE_STEP = 17;
const MAX_LINES = 4;

function colorForKind(kind: DialEvent["kind"]): string {
  switch (kind) {
    case "holiday":
      return LIME_DIM;
    case "astro":
      return "rgba(210,255,140,0.78)";
    default:
      return "rgba(255,255,255,0.72)";
  }
}

/**
 * Fit text without ellipsis: step font down to MIN_SIZE only (no horizontal squash).
 * Radial layout gives hundreds of px along the spoke — headlines stay readable.
 */
function drawRadialLine(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxRadialWidth: number,
  color: string,
  align: CanvasTextAlign,
) {
  const family = '"Inter", sans-serif';
  let size = BASE_SIZE;
  while (size >= MIN_SIZE) {
    ctx.font = `400 ${size}px ${family}`;
    if (ctx.measureText(text).width <= maxRadialWidth) break;
    size -= 0.35;
  }
  ctx.font = `400 ${size}px ${family}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.fillText(text, x, y);
}

/**
 * Outer-rim captions beyond weekday labels (CodePen-style).
 * Each line is **parallel to the spoke** — lettering runs center → rim along +x in spoke space.
 */
export function drawRimEvents(
  ctx: CanvasRenderingContext2D,
  events: DialEvent[],
  rimInner: number,
  rimOuter: number,
  spokeAngle: number,
) {
  if (!events.length) return;

  const list = events.slice(0, MAX_LINES);
  const radialWidth = Math.max(120, rimOuter - rimInner);

  const half = spokeAngle % (Math.PI * 2);
  const flip = half > Math.PI / 2 && half < (Math.PI * 3) / 2;

  ctx.save();
  ctx.translate(rimInner, 0);
  if (flip) ctx.rotate(Math.PI);

  ctx.textBaseline = "middle";
  const align: CanvasTextAlign = flip ? "right" : "left";
  const anchorX = flip ? radialWidth : 0;

  const step = list.length > 3 ? LINE_STEP * 0.92 : LINE_STEP;
  let y = 0;
  if (list.length > 1) {
    y = -((list.length - 1) * step) / 2;
  }

  for (const ev of list) {
    const color = colorForKind(ev.kind);
    drawRadialLine(ctx, ev.title, anchorX, y, radialWidth, color, align);
    y += step;
  }

  ctx.restore();
}