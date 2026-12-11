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
  ctx.fillText(text, x, y);
}

/**
 * Outer-rim captions beyond weekday labels.
 * Text runs **outward along the day spoke** (not tangentially along the arc).
 */
export function drawRimEvents(
  ctx: CanvasRenderingContext2D,
  events: DialEvent[],
  rimInner: number,
  rimOuter: number,
  emphasize: boolean,
) {
  if (!events.length) return;

  const list = events.slice(0, MAX_LINES);
  const radialWidth = Math.max(80, rimOuter - rimInner);

  ctx.save();
  ctx.translate(rimInner, 0);
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";

  const step = list.length > 3 ? LINE_STEP * 0.9 : LINE_STEP;
  let y = -((list.length - 1) * step) / 2;

  for (const ev of list) {
    const color = colorForKind(ev.kind);
    drawRadialLine(ctx, ev.title, 0, y, radialWidth, color);
    y += step;
  }

  ctx.restore();
}