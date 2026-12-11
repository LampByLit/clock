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

export function drawTodayPanel(
  ctx: CanvasRenderingContext2D,
  hud: DialHud,
  innerStart: number,
  rDateNum: number,
  rMonth: number,
  earthOrbitAngle: number,
) {
  const innerR = innerStart + 54;
  const timeR = Math.min(rDateNum - 115, rMonth + 175);
  const colW = 178;
  const lx = 0;
  const rx = colW + 22;
  const RH = 25;

  /* —— Inner band (focal/sharp): orbit + secondary stats —— */
  ctx.save();
  ctx.translate(innerR, 0);

  drawMiniOrbit(ctx, earthOrbitAngle, 48, -142, 36);

  let y = -78;
  line(ctx, lx, y, hud.utcTime, 15, LIME, "500", colW * 2 + 16);
  y += RH;
  line(ctx, lx, y, hud.civilDate, 15, "rgba(255,255,255,0.88)", "400", colW * 2 + 16);
  y += RH;
  line(ctx, lx, y, hud.timezoneLine, 13, LIME_DIM, "400", colW);

  y += RH + 8;
  ctx.strokeStyle = LIME_SOFT;
  ctx.beginPath();
  ctx.moveTo(lx, y);
  ctx.lineTo(rx + colW, y);
  ctx.stroke();

  y += 16;
  line(ctx, lx, y, hud.yearColLeft, 13, "rgba(255,255,255,0.8)", "400", colW);
  line(ctx, rx, y, hud.orbitColRight, 13, "rgba(255,255,255,0.8)", "400", colW);
  y += RH;
  line(ctx, lx, y, hud.yearColLeft2, 12.5, "rgba(255,255,255,0.62)", "400", colW);
  line(ctx, rx, y, hud.orbitColRight2, 12.5, "rgba(255,255,255,0.62)", "400", colW);
  y += RH;
  line(ctx, lx, y, hud.yearColLeft3, 12.5, "rgba(255,255,255,0.62)", "400", colW);
  line(ctx, rx, y, hud.orbitColRight3, 12.5, "rgba(255,255,255,0.62)", "400", colW);
  y += RH + 4;
  line(ctx, lx, y, hud.isoLine, 12, "rgba(255,255,255,0.55)", "400", colW * 2 + 20);
  y += RH;
  line(ctx, lx, y, hud.carouselLine, 12, LIME, "500", colW * 2 + 20);
  y += RH - 1;
  line(ctx, lx, y, hud.hintLine, 10.5, "rgba(255,255,255,0.38)", "400", colW * 2 + 20);

  ctx.restore();

  /* —— Outer band: hero local time (near rim, clear of day/month ticks) —— */
  ctx.save();
  ctx.translate(timeR, 0);
  line(ctx, 0, -6, hud.localTime, 36, "#f5f7fa", "300", rDateNum - timeR - 40);
  ctx.restore();
}

/** Beside the day number at the end of the spoke. */
export function drawTodayRimLabel(ctx: CanvasRenderingContext2D, rDateNum: number) {
  ctx.font = '500 12px "JetBrains Mono", monospace';
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = LIME;
  ctx.fillText("TODAY", rDateNum, -22);
}