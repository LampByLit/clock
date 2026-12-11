import { daysInYear } from "./calendar";

/** Local civil date parts in IANA zone. */
export function localDateParts(
  now: Date,
  timeZone: string,
): { y: number; m: number; d: number } {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(now);
  return {
    y: Number(parts.find((p) => p.type === "year")?.value),
    m: Number(parts.find((p) => p.type === "month")?.value),
    d: Number(parts.find((p) => p.type === "day")?.value),
  };
}

function zoneOffsetMs(at: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
    hour12: false,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(at);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0);
  const asUtc = Date.UTC(
    get("year"),
    get("month") - 1,
    get("day"),
    get("hour") % 24,
    get("minute"),
    get("second"),
  );
  return asUtc - at.getTime();
}

function daysInMonth(y: number, m: number): number {
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

export function daysLeftInYear(dayOfYear: number, daysInY: number): number {
  return daysInY - dayOfYear;
}

export function daysLeftInMonth(now: Date, timeZone: string): number {
  const { y, m, d } = localDateParts(now, timeZone);
  return daysInMonth(y, m) - d;
}

export function calendarQuarter(month: number): number {
  return Math.floor((month - 1) / 3) + 1;
}

export function meteorologicalSeason(
  month: number,
  northernHemisphere: boolean,
): string {
  const m = northernHemisphere ? month : ((month + 5) % 12) + 1;
  if (m >= 3 && m <= 5) return "spring";
  if (m >= 6 && m <= 8) return "summer";
  if (m >= 9 && m <= 11) return "autumn";
  return "winter";
}

const LUNAR_NEW_YEAR: Record<number, [number, number]> = {
  2024: [2, 10],
  2025: [1, 29],
  2026: [2, 17],
  2027: [2, 6],
  2028: [1, 26],
  2029: [2, 13],
  2030: [2, 3],
  2031: [1, 23],
  2032: [2, 11],
  2033: [1, 31],
  2034: [2, 19],
  2035: [2, 8],
  2036: [1, 28],
};

function ordinalLocal(y: number, m: number, d: number): number {
  const md = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  let o = md[m - 1]! + d;
  const leap =
    (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  if (leap && m > 2) o += 1;
  return o;
}

export function daysUntilLunarNewYear(now: Date, timeZone: string): string | null {
  const { y, m, d } = localDateParts(now, timeZone);
  const today = ordinalLocal(y, m, d);
  const thisNyd = LUNAR_NEW_YEAR[y];
  if (thisNyd) {
    const ord = ordinalLocal(y, thisNyd[0], thisNyd[1]);
    if (today < ord) return `${ord - today}d to Lunar New Year`;
  }
  const nextNyd = LUNAR_NEW_YEAR[y + 1];
  if (!nextNyd) return null;
  const ordNext = ordinalLocal(y + 1, nextNyd[0], nextNyd[1]);
  return `${daysInYear(y) - today + ordNext}d to Lunar New Year`;
}

export function dstChangeInDays(now: Date, timeZone: string): string | null {
  const off0 = zoneOffsetMs(now, timeZone);
  for (let d = 1; d <= 370; d++) {
    const t = new Date(now.getTime() + d * 86_400_000);
    const off1 = zoneOffsetMs(t, timeZone);
    if (off1 !== off0) {
      const longer = off1 > off0;
      const label = longer ? "local clocks jump forward" : "local clocks fall back";
      return `${d}d until ${label}`;
    }
  }
  return null;
}

export function equationOfTimeMinutes(dayOfYear: number): number {
  const b = ((2 * Math.PI) / 365) * (dayOfYear - 81);
  return 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b);
}