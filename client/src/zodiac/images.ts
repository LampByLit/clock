import type { TropicalSignId } from "./types";
import { TROPICAL_SIGN_IDS } from "./types";

const cache = new Map<TropicalSignId, HTMLImageElement>();
let ready = false;
const listeners = new Set<() => void>();

function notify() {
  for (const cb of listeners) cb();
}

export function onZodiacImagesReady(cb: () => void): () => void {
  listeners.add(cb);
  if (ready) cb();
  return () => listeners.delete(cb);
}

export function preloadZodiacImages(): void {
  if (ready) return;
  let pending = TROPICAL_SIGN_IDS.length;
  for (const id of TROPICAL_SIGN_IDS) {
    const img = new Image();
    img.decoding = "async";
    img.src = `/zodiac/${id}.png`;
    const done = () => {
      pending -= 1;
      if (pending === 0) {
        ready = true;
        notify();
      }
    };
    img.onload = () => {
      cache.set(id, img);
      done();
    };
    img.onerror = done;
  }
}

/** Horizontal advance for layout (glyph + gap), without drawing. */
export function measureZodiacSignAdvance(
  id: TropicalSignId,
  height: number,
  gap = 5,
): number {
  const img = cache.get(id);
  if (!img?.complete || img.naturalWidth === 0) return 0;
  const w = (img.naturalWidth / img.naturalHeight) * height;
  return w + gap;
}

/** Draw white zodiac glyph; returns horizontal advance including gap. */
export function drawZodiacSign(
  ctx: CanvasRenderingContext2D,
  id: TropicalSignId,
  x: number,
  y: number,
  height: number,
  gap = 5,
): number {
  const img = cache.get(id);
  if (!img?.complete || img.naturalWidth === 0) return 0;
  const w = (img.naturalWidth / img.naturalHeight) * height;
  const top = y - height / 2;
  ctx.drawImage(img, x, top, w, height);
  return w + gap;
}

/** Large centered watermark behind the today HUD. */
export function drawZodiacWatermark(
  ctx: CanvasRenderingContext2D,
  id: TropicalSignId,
  cx: number,
  cy: number,
  height: number,
  alpha = 0.065,
): void {
  const img = cache.get(id);
  if (!img?.complete || img.naturalWidth === 0) return;
  const w = (img.naturalWidth / img.naturalHeight) * height;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.drawImage(img, cx - w / 2, cy - height / 2, w, height);
  ctx.restore();
}