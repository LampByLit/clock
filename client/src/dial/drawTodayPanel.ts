import type { DialHud } from "./drawDial";
import { LIME, LIME_DIM, LIME_SOFT } from "./colors";

const HALF = 4096 / 2;

function line(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  text: string,
  size: number,
  color: string,
  weight = "400",
  align: CanvasTextAlign = "left",
) {
  ctx.font = `${weight} ${size}px "Inter", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

/** Drawn in today's rotated frame (+x = outward along focal band). */
export function drawEarthOrbitOnSpoke(
  ctx: CanvasRenderingContext2D,
  earthOrbitAngle: number,
  anchorX: number,
) {
  const orbitR = 52;
  ctx.save();
  ctx.translate(anchorX, -95);

  ctx.beginPath();
  ctx.arc(0, 0, orbitR, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(200, 255, 66, 0.4)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, 12, 0, Math.PI * 2);
  ctx.fillStyle = "#fff0cc";
  ctx.fill();

  const ex = Math.cos(earthOrbitAngle) * orbitR;
  const ey = Math.sin(earthOrbitAngle) * orbitR;
  ctx.beginPath();
  ctx.arc(ex, ey, 10, 0, Math.PI * 2);
  ctx.fillStyle = "#8ecfff";
  ctx.fill();
  ctx.strokeStyle = LIME_DIM;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(ex, ey);
  ctx.stroke();

  ctx.restore();
}

export function drawTodayPanel(
  ctx: CanvasRenderingContext2D,
  hud: DialHud,
  innerStart: number,
  earthOrbitAngle: number,
) {
  const x = HALF * 0.56;
  const x2 = x + HALF * 0.14;

  drawEarthOrbitOnSpoke(ctx, earthOrbitAngle, innerStart * 0.92);

  line(ctx, x, -88, "TODAY", 13, LIME, "500");
  line(ctx, x, -42, hud.localTime, 50, "#f5f7fa", "300");
  line(ctx, x, 4, hud.utcTime, 19, LIME, "500");
  line(ctx, x, 34, hud.civilDate, 20, "rgba(255,255,255,0.9)");
  line(ctx, x, 62, hud.timezoneLine, 16, LIME_DIM);

  ctx.strokeStyle = LIME_SOFT;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x - 8, 82);
  ctx.lineTo(x2 + 120, 82);
  ctx.stroke();

  const y0 = 108;
  const step = 30;
  line(ctx, x, y0, hud.yearColLeft, 15, "rgba(255,255,255,0.78)");
  line(ctx, x, y0 + step, hud.yearColLeft2, 14, "rgba(255,255,255,0.62)");
  line(ctx, x, y0 + step * 2, hud.yearColLeft3, 14, "rgba(255,255,255,0.62)");

  line(ctx, x2, y0, hud.orbitColRight, 15, "rgba(255,255,255,0.78)");
  line(ctx, x2, y0 + step, hud.orbitColRight2, 14, "rgba(255,255,255,0.62)");
  line(ctx, x2, y0 + step * 2, hud.orbitColRight3, 14, "rgba(255,255,255,0.62)");

  line(ctx, x, y0 + step * 3.25, hud.isoLine, 13.5, "rgba(255,255,255,0.55)");
  line(ctx, x, y0 + step * 4.05, hud.carouselLine, 14.5, LIME, "500");
  line(ctx, x, y0 + step * 4.75, hud.hintLine, 11.5, "rgba(255,255,255,0.38)");
}