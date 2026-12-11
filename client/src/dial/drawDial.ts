import type { YearDay } from "./yearDays";

export const TEX_SIZE = 4096;
const HALF = TEX_SIZE / 2;

export type DialHud = {
  localTime: string;
  dateLine: string;
  detailLine: string;
  metaLine: string;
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
  ctx.fillStyle = selected
    ? "rgba(232, 155, 60, 0.18)"
    : "rgba(224, 108, 159, 0.16)";
  ctx.fill();
  ctx.strokeStyle = selected ? "#e89b3c" : "#e06c9f";
  ctx.lineWidth = 2.5;
  ctx.stroke();
}

function drawEarthOrbitDiagram(
  ctx: CanvasRenderingContext2D,
  earthOrbitAngle: number,
) {
  const orbitR = HALF * 0.17;

  ctx.save();
  ctx.translate(HALF, HALF);

  ctx.beginPath();
  ctx.arc(0, 0, orbitR, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(125, 211, 252, 0.28)";
  ctx.lineWidth = 2;
  ctx.stroke();

  const sunGlow = ctx.createRadialGradient(0, 0, 2, 0, 0, 36);
  sunGlow.addColorStop(0, "rgba(255, 228, 184, 0.95)");
  sunGlow.addColorStop(0.4, "rgba(255, 180, 90, 0.35)");
  sunGlow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = sunGlow;
  ctx.beginPath();
  ctx.arc(0, 0, 36, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(0, 0, 10, 0, Math.PI * 2);
  ctx.fillStyle = "#ffe4b8";
  ctx.fill();

  const ex = Math.cos(earthOrbitAngle) * orbitR;
  const ey = Math.sin(earthOrbitAngle) * orbitR;

  const earthGlow = ctx.createRadialGradient(ex, ey, 1, ex, ey, 22);
  earthGlow.addColorStop(0, "rgba(125, 211, 252, 0.9)");
  earthGlow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = earthGlow;
  ctx.beginPath();
  ctx.arc(ex, ey, 22, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(ex, ey, 9, 0, Math.PI * 2);
  ctx.fillStyle = "#5eb3ff";
  ctx.fill();

  ctx.strokeStyle = "rgba(232, 155, 60, 0.45)";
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
        ctx.strokeStyle = "rgba(232,155,60,0.38)";
        ctx.lineWidth = 3.5;
      } else if (isToday) {
        ctx.strokeStyle = "rgba(224,108,159,0.28)";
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
    }

    ctx.font =
      isSelected || isToday
        ? '600 17px "JetBrains Mono", monospace'
        : '400 15.5px "JetBrains Mono", monospace';
    ctx.fillStyle = isSelected
      ? "#e89b3c"
      : isToday
        ? "#e06c9f"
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

    if (isToday) {
      const labelX = HALF * 0.655;
      ctx.font = '500 13px "JetBrains Mono", monospace';
      ctx.fillStyle = "rgba(224,108,159,0.9)";
      ctx.fillText("TODAY", labelX, -52);

      ctx.font = '300 56px "Inter", sans-serif';
      ctx.fillStyle = "#f8fafc";
      ctx.fillText(state.hud.localTime, labelX, -8);

      ctx.font = '400 20px "Inter", sans-serif';
      ctx.fillStyle = "rgba(255,255,255,0.78)";
      ctx.fillText(state.hud.dateLine, labelX, 28);

      ctx.font = '400 17px "Inter", sans-serif';
      ctx.fillStyle = "rgba(232, 155, 60, 0.92)";
      ctx.fillText(state.hud.detailLine, labelX, 58);

      ctx.font = '400 14px "Inter", sans-serif';
      ctx.fillStyle = "rgba(255,255,255,0.48)";
      ctx.fillText(state.hud.metaLine, labelX, 82);
    }

    ctx.restore();
  }
}