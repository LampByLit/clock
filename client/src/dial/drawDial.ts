import type { YearDay } from "./yearDays";
import { LIME, LIME_DIM, LIME_SOFT } from "./colors";
import { drawInnerHud } from "./drawInnerHud";

export const TEX_SIZE = 4096;
const HALF = TEX_SIZE / 2;

export type DialHud = {
  localTime: string;
  utcTime: string;
  civilDate: string;
  timezoneLine: string;
  yearColLeft: string;
  yearColLeft2: string;
  yearColLeft3: string;
  orbitColRight: string;
  orbitColRight2: string;
  orbitColRight3: string;
  isoLine: string;
  carouselLine: string;
  hintLine: string;
};

export type DialDrawState = {
  days: YearDay[];
  todayKey: string;
  hoveredKey: string | null;
  earthOrbitAngle: number;
  earthDistanceAu: number;
  hud: DialHud;
};

function drawTodayIndicator(
  ctx: CanvasRenderingContext2D,
  radius: number,
  selected: boolean,
) {
  ctx.beginPath();
  ctx.arc(radius + 14, 0, 25, 0, Math.PI * 2);
  ctx.fillStyle = selected ? LIME_SOFT : "rgba(255,255,255,0.08)";
  ctx.fill();
  ctx.strokeStyle = selected ? LIME : "rgba(255,255,255,0.35)";
  ctx.lineWidth = 2.5;
  ctx.stroke();
}

function drawEarthOrbitDiagram(
  ctx: CanvasRenderingContext2D,
  earthOrbitAngle: number,
) {
  const orbitR = HALF * 0.115;

  ctx.save();
  ctx.translate(HALF, HALF - HALF * 0.06);

  ctx.beginPath();
  ctx.arc(0, 0, orbitR, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(200, 255, 66, 0.35)";
  ctx.lineWidth = 2;
  ctx.stroke();

  const sunGlow = ctx.createRadialGradient(0, 0, 2, 0, 0, 32);
  sunGlow.addColorStop(0, "rgba(255, 240, 200, 0.95)");
  sunGlow.addColorStop(0.45, "rgba(200, 255, 66, 0.25)");
  sunGlow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = sunGlow;
  ctx.beginPath();
  ctx.arc(0, 0, 32, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(0, 0, 9, 0, Math.PI * 2);
  ctx.fillStyle = "#fff2d0";
  ctx.fill();

  const ex = Math.cos(earthOrbitAngle) * orbitR;
  const ey = Math.sin(earthOrbitAngle) * orbitR;

  const earthGlow = ctx.createRadialGradient(ex, ey, 1, ex, ey, 20);
  earthGlow.addColorStop(0, "rgba(200, 255, 66, 0.85)");
  earthGlow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = earthGlow;
  ctx.beginPath();
  ctx.arc(ex, ey, 20, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(ex, ey, 8, 0, Math.PI * 2);
  ctx.fillStyle = "#9fd6ff";
  ctx.fill();

  ctx.strokeStyle = LIME_DIM;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(ex, ey);
  ctx.stroke();

  ctx.restore();
}

export function drawDialTexture(
  ctx: CanvasRenderingContext2D,
  state: DialDrawState,
): void {
  ctx.clearRect(0, 0, TEX_SIZE, TEX_SIZE);
  ctx.fillStyle = "#07080b";
  ctx.fillRect(0, 0, TEX_SIZE, TEX_SIZE);

  const bgGrad = ctx.createRadialGradient(
    HALF,
    HALF,
    HALF * 0.1,
    HALF,
    HALF,
    HALF * 0.98,
  );
  bgGrad.addColorStop(0, "#0a0c10");
  bgGrad.addColorStop(0.62, "#06070a");
  bgGrad.addColorStop(1, "#030406");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, TEX_SIZE, TEX_SIZE);

  const innerStart = HALF * 0.22;

  drawEarthOrbitDiagram(ctx, state.earthOrbitAngle);

  for (let ring = 0; ring < 8; ring++) {
    const radius = innerStart + ring * (HALF * 0.036);
    ctx.save();
    ctx.beginPath();
    ctx.arc(HALF, HALF, radius, 0, Math.PI * 2);
    ctx.setLineDash([3, 7]);
    ctx.strokeStyle =
      ring % 2 === 0 ? "rgba(255,255,255,0.14)" : "rgba(255,255,255,0.075)";
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();
  }

  drawInnerHud(ctx, state.hud, innerStart);

  const rMonth = HALF * 0.525;
  const rCW = HALF * 0.558;
  const rDateNum = HALF * 0.592;
  const rDateDay = HALF * 0.616;

  ctx.beginPath();
  ctx.arc(HALF, HALF, HALF * 0.58, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(255,255,255,0.07)";
  ctx.lineWidth = 1.2;
  ctx.stroke();

  const todayIndex = state.days.findIndex((d) => d.key === state.todayKey);
  const activeMonth =
    todayIndex >= 0 ? state.days[todayIndex]!.month : new Date().getMonth();

  for (const dayData of state.days) {
    const theta = dayData.angle;
    const isToday = dayData.key === state.todayKey;
    const isHovered = dayData.key === state.hoveredKey;
    const isSelected = isToday;

    ctx.save();
    ctx.translate(HALF, HALF);
    ctx.rotate(theta);

    if (isSelected || isHovered || isToday) {
      ctx.beginPath();
      ctx.moveTo(innerStart - 20, 0);
      ctx.lineTo(HALF * 0.96, 0);
      if (isSelected) {
        ctx.strokeStyle = "rgba(200,255,66,0.42)";
        ctx.lineWidth = 3.5;
      } else if (isToday) {
        ctx.strokeStyle = "rgba(200,255,66,0.22)";
        ctx.lineWidth = 2.8;
      } else {
        ctx.strokeStyle = "rgba(255,255,255,0.16)";
        ctx.lineWidth = 2;
      }
      ctx.stroke();
    }

    if (dayData.day === 6) {
      ctx.save();
      ctx.translate(rMonth, 0);
      ctx.rotate(-Math.PI / 2);
      ctx.font = '600 40px "Space Grotesk", sans-serif';
      ctx.fillStyle =
        dayData.month === activeMonth ? "#f8fafc" : "rgba(255,255,255,0.72)";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(dayData.monthShort, 0, 0);
      ctx.restore();
    }

    if (dayData.isMonday) {
      ctx.beginPath();
      ctx.moveTo(rCW + 8, 0);
      ctx.lineTo(rDateNum - 14, 0);
      ctx.strokeStyle = "rgba(255,255,255,0.42)";
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(rDateNum - 14, 0, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = "#e5e7eb";
      ctx.fill();
      ctx.font = '400 14px "JetBrains Mono", monospace';
      ctx.fillStyle = "rgba(255,255,255,0.55)";
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillText(dayData.cw, rCW, 0);
    }

    if (isToday) {
      drawTodayIndicator(ctx, rDateNum, isSelected);
      ctx.font = '500 12px "JetBrains Mono", monospace';
      ctx.fillStyle = LIME;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText("TODAY", HALF * 0.655, -18);
    }

    ctx.font =
      isSelected || isToday
        ? '600 17px "JetBrains Mono", monospace'
        : '400 15.5px "JetBrains Mono", monospace';
    ctx.fillStyle = isSelected
      ? LIME
      : isToday
        ? "rgba(200,255,66,0.75)"
        : "rgba(255,255,255,0.58)";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(dayData.dayPad, rDateNum, 0);

    ctx.font = '300 14.5px "Inter", sans-serif';
    ctx.fillStyle = isSelected
      ? "#f8fafc"
      : dayData.weekday === "Sun" || dayData.weekday === "Sat"
        ? "rgba(255,255,255,0.45)"
        : "rgba(255,255,255,0.65)";
    ctx.fillText(dayData.weekday, rDateDay, 0);

    ctx.restore();
  }
}