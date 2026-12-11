let loadedSvg: string | null = null;
let img: HTMLImageElement | null = null;
const listeners = new Set<() => void>();

function notify() {
  for (const cb of listeners) cb();
}

export function onMoonVisualReady(cb: () => void): () => void {
  listeners.add(cb);
  if (img?.complete) cb();
  return () => listeners.delete(cb);
}

export function setMoonPhaseSvg(svg: string | null): void {
  if (svg === loadedSvg) return;
  loadedSvg = svg;
  img = null;
  if (!svg) {
    notify();
    return;
  }
  const next = new Image();
  next.decoding = "async";
  next.onload = () => {
    img = next;
    notify();
  };
  next.onerror = () => notify();
  next.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function drawMoonPhase(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  diameter: number,
): void {
  if (!img?.complete || img.naturalWidth === 0) return;
  ctx.drawImage(img, cx - diameter / 2, cy - diameter / 2, diameter, diameter);
}