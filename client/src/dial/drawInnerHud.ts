import type { DialHud } from "./drawDial";
import { LIME, LIME_DIM, LIME_RGB, LIME_SOFT } from "./colors";

const HALF = 4096 / 2;

function text(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  content: string,
  size: number,
  color: string,
  align: CanvasTextAlign = "left",
  weight = "400",
) {
  ctx.font = `${weight} ${size}px "Inter", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  ctx.fillText(content, x, y);
}

export function drawInnerHud(
  ctx: CanvasRenderingContext2D,
  hud: DialHud,
  innerRadius: number,
): void {
  ctx.save();
  ctx.translate(HALF, HALF);

  ctx.beginPath();
  ctx.arc(0, 0, innerRadius * 0.96, 0, Math.PI * 2);
  ctx.clip();

  const glow = ctx.createRadialGradient(0, -30, 10, 0, 0, innerRadius * 0.9);
  glow.addColorStop(0, `rgba(${LIME_RGB}, 0.08)`);
  glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(-innerRadius, -innerRadius, innerRadius * 2, innerRadius * 2);

  text(ctx, 0, -innerRadius * 0.34, hud.localTime, 56, "#f4f7fb", "center", "300");
  text(ctx, 0, -innerRadius * 0.2, hud.utcTime, 20, LIME, "center", "500");
  text(ctx, 0, -innerRadius * 0.06, hud.civilDate, 21, "rgba(255,255,255,0.88)", "center");
  text(ctx, 0, innerRadius * 0.08, hud.timezoneLine, 16, LIME_DIM, "center");

  ctx.strokeStyle = LIME_SOFT;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-innerRadius * 0.52, innerRadius * 0.16);
  ctx.lineTo(innerRadius * 0.52, innerRadius * 0.16);
  ctx.stroke();

  const y0 = innerRadius * 0.28;
  const dy = innerRadius * 0.09;
  const leftX = -innerRadius * 0.48;
  const rightX = innerRadius * 0.08;

  text(ctx, leftX, y0, hud.yearColLeft, 14.5, "rgba(255,255,255,0.76)");
  text(ctx, leftX, y0 + dy, hud.yearColLeft2, 13.5, "rgba(255,255,255,0.56)");
  text(ctx, leftX, y0 + dy * 2, hud.yearColLeft3, 13.5, "rgba(255,255,255,0.56)");

  text(ctx, rightX, y0, hud.orbitColRight, 14.5, "rgba(255,255,255,0.76)");
  text(ctx, rightX, y0 + dy, hud.orbitColRight2, 13.5, "rgba(255,255,255,0.56)");
  text(ctx, rightX, y0 + dy * 2, hud.orbitColRight3, 13.5, "rgba(255,255,255,0.56)");

  text(
    ctx,
    0,
    y0 + dy * 3.55,
    hud.carouselLine,
    14.5,
    LIME,
    "center",
    "500",
  );
  text(ctx, 0, y0 + dy * 4.45, hud.isoLine, 12.5, "rgba(255,255,255,0.48)", "center");
  text(ctx, 0, y0 + dy * 5.2, hud.hintLine, 11.5, "rgba(255,255,255,0.34)", "center");

  ctx.restore();
}