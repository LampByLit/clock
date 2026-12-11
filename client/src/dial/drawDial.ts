import type { YearDay } from "./yearDays";
import { LIME, LIME_DIM, LIME_SOFT } from "./colors";
import { drawTodayPanel, drawTodayRimLabel } from "./drawTodayPanel";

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
  centerR: number,
  selected: boolean,
) {
  ctx.beginPath();
  ctx.arc(centerR, 0, 25, 0, Math.PI * 2);
  ctx.fillStyle = selected ? LIME_SOFT : "rgba(255,255,255,0.08)";
  ctx.fill();
  ctx.strokeStyle = selected ? LIME : "rgba(255,255,255,0.35)";
  ctx.lineWidth = 2.5;
  ctx.stroke();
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
  /** Green TODAY ring: on spoke, outside weekday column */
  const rTodayMarker = rDateDay + 64;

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
      ctx.font = '600 40px "Inter", sans-serif';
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
      drawTodayPanel(
        ctx,
        state.hud,
        innerStart,
        rDateNum,
        state.earthOrbitAngle,
      );
      drawTodayIndicator(ctx, rTodayMarker, isSelected);
      drawTodayRimLabel(ctx, rTodayMarker);
    }

    if (!isToday) {
      ctx.font =
        isSelected || isHovered
          ? '600 17px "JetBrains Mono", monospace'
          : '400 15.5px "JetBrains Mono", monospace';
      ctx.fillStyle = isSelected
        ? LIME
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
    } else {
      ctx.font = '600 17px "JetBrains Mono", monospace';
      ctx.fillStyle = LIME;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(dayData.dayPad, rDateNum, 0);
      ctx.font = '300 14.5px "Inter", sans-serif';
      ctx.fillStyle = "#f8fafc";
      ctx.fillText(dayData.weekday, rDateDay, 0);
    }

    ctx.restore();
  }
}