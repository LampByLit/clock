import type { DialHud } from "./drawDial";
import { LIME, LIME_DIM, LIME_SOFT } from "./colors";

function line(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  text: string,
  size: number,
  color: string,
  weight = "400",
  align: CanvasTextAlign = "left",
  maxWidth?: number,
) {
  let t = text;
  if (maxWidth) {
    ctx.font = `${weight} ${size}px "Inter", sans-serif`;
    while (t.length > 1 && ctx.measureText(`${t}…`).width > maxWidth) {
      t = t.slice(0, -1);
    }
    if (t !== text) t = `${t}…`;
  }
  ctx.font = `${weight} ${size}px "Inter", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  ctx.fillText(t, x, y);
}

function drawMiniOrbit(
  ctx: CanvasRenderingContext2D,
  earthOrbitAngle: number,
  cx: number,
  cy: number,
  radius: number,
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(200, 255, 66, 0.45)";
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 6, 0, Math.PI * 2);
  ctx.fillStyle = "#ffe9c4";
  ctx.fill();
  const ex = Math.cos(earthOrbitAngle) * radius;
  const ey = Math.sin(earthOrbitAngle) * radius;
  ctx.beginPath();
  ctx.arc(ex, ey, 5, 0, Math.PI * 2);
  ctx.fillStyle = "#8ecfff";
  ctx.fill();
  ctx.strokeStyle = LIME_DIM;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(ex, ey);
  ctx.stroke();
  ctx.restore();
}

/**
 * HUD on the inner ring band, on today's spoke only.
 * Local +x = outward along focal ray; +y = perpendicular (band thickness).
 */
export function drawTodayPanel(
  ctx: CanvasRenderingContext2D,
  hud: DialHud,
  innerStart: number,
  rMonth: number,
  earthOrbitAngle: number,
) {
  const anchorR = innerStart + 56;
  const maxR = rMonth - 40;
  const colW = 185;
  const lx = 0;
  const rx = colW + 28;
  const RH = 26;

  ctx.save();
  ctx.translate(anchorR, 0);

  const clipW = Math.min(maxR - anchorR, lx + colW * 2 + 40);
  ctx.beginPath();
  ctx.rect(0, -150, clipW, 300);
  ctx.clip();

  drawMiniOrbit(ctx, earthOrbitAngle, 42, -118, 34);

  line(ctx, lx + 82, -118, "TODAY", 12, LIME, "600");

  let y = -82;
  line(ctx, lx, y, hud.localTime, 34, "#f5f7fa", "300", colW * 2 + 20);
  y += 38;
  line(ctx, lx, y, hud.utcTime, 15, LIME, "500", colW * 2 + 20);
  y += RH;
  line(ctx, lx, y, hud.civilDate, 16, "rgba(255,255,255,0.9)", "400", colW * 2 + 20);
  y += RH;
  line(ctx, lx, y, hud.timezoneLine, 13, LIME_DIM, "400", colW * 2 + 20);

  y += RH + 10;
  ctx.strokeStyle = LIME_SOFT;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(lx, y);
  ctx.lineTo(rx + colW, y);
  ctx.stroke();

  y += 18;
  line(ctx, lx, y, hud.yearColLeft, 13.5, "rgba(255,255,255,0.8)", "400", colW);
  line(ctx, rx, y, hud.orbitColRight, 13.5, "rgba(255,255,255,0.8)", "400", colW);
  y += RH;
  line(ctx, lx, y, hud.yearColLeft2, 13, "rgba(255,255,255,0.62)", "400", colW);
  line(ctx, rx, y, hud.orbitColRight2, 13, "rgba(255,255,255,0.62)", "400", colW);
  y += RH;
  line(ctx, lx, y, hud.yearColLeft3, 13, "rgba(255,255,255,0.62)", "400", colW);
  line(ctx, rx, y, hud.orbitColRight3, 13, "rgba(255,255,255,0.62)", "400", colW);
  y += RH + 6;
  line(ctx, lx, y, hud.isoLine, 12.5, "rgba(255,255,255,0.55)", "400", colW * 2 + 24);
  y += RH;
  line(ctx, lx, y, hud.carouselLine, 12.5, LIME, "500", colW * 2 + 24);
  y += RH - 2;
  line(ctx, lx, y, hud.hintLine, 11, "rgba(255,255,255,0.38)", "400", colW * 2 + 24);

  ctx.restore();
}