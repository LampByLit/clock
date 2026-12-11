import type { DialEvent } from "./types";
import { LIME_DIM } from "./colors";

const BASE_SIZE = 9.5;
const MIN_SIZE = 4.25;
const LINE_STEP = 12.5;

function tangentSlotWidth(radius: number, daysInYear: number): number {
  const angle = (2 * Math.PI) / daysInYear;
  return 2 * radius * Math.sin(angle / 2) * 0.86;
}

function colorForKind(kind: DialEvent["kind"]): string {
  switch (kind) {
    case "holiday":
      return LIME_DIM;
    case "astro":
      return "rgba(200,255,120,0.62)";
    default:
      return "rgba(255,255,255,0.48)";
  }
}

/** Draw full title on one line — shrink font, then uniform horizontal scale (no ellipsis). */
function drawFitLine(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  color: string,
) {
  let size = BASE_SIZE;
  const family = '"Inter", sans-serif';
  while (size >= MIN_SIZE) {
    ctx.font = `400 ${size}px ${family}`;
    const w = ctx.measureText(text).width;
    if (w <= maxWidth) {
      ctx.fillStyle = color;
      ctx.fillText(text, x, y);
      return;
    }
    size -= 0.2;
  }
  ctx.font = `400 ${MIN_SIZE}px ${family}`;
  const w = ctx.measureText(text).width;
  ctx.fillStyle = color;
  if (w <= maxWidth) {
    ctx.fillText(text, x, y);
    return;
  }
  const scale = maxWidth / w;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, 1);
  ctx.fillText(text, 0, 0);
  ctx.restore();
}

const MAX_LINES = 8;

/** Outer-rim captions on each day spoke (CodePen-style band beyond weekday). */
export function drawRimEvents(
  ctx: CanvasRenderingContext2D,
  events: DialEvent[],
  rimRadius: number,
  daysInYear: number,
  emphasize: boolean,
) {
  if (!events.length) return;

  const list = events.slice(0, MAX_LINES);
  const maxWidth = tangentSlotWidth(rimRadius, daysInYear);
  const r0 = rimRadius;

  ctx.save();
  ctx.translate(r0, 0);
  ctx.rotate(Math.PI / 2);
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";

  const step =
    list.length > 5 ? LINE_STEP * 0.82 : emphasize ? LINE_STEP * 0.95 : LINE_STEP;
  let y = -((list.length - 1) * step) / 2;

  for (const ev of list) {
    const color = emphasize ? colorForKind(ev.kind) : colorForKind(ev.kind);
    drawFitLine(ctx, ev.title, 0, y, maxWidth, color);
    y += step;
  }

  ctx.restore();
}