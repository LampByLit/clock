import { daysInYear, startOfYearInZone } from "../calendar";
import { formatIsoDate, yearInZone } from "../format";

export type YearDay = {
  index: number;
  key: string;
  month: number;
  monthShort: string;
  day: number;
  dayPad: string;
  weekday: string;
  isMonday: boolean;
  cw: string;
  angle: number;
};

const MONTHS = [
  "JAN",
  "FEB",
  "MAR",
  "APR",
  "MAY",
  "JUN",
  "JUL",
  "AUG",
  "SEP",
  "OCT",
  "NOV",
  "DEC",
] as const;

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function isoWeekFromParts(y: number, m: number, d: number): number {
  const dt = new Date(Date.UTC(y, m - 1, d));
  const dayNum = dt.getUTCDay() || 7;
  dt.setUTCDate(dt.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(dt.getUTCFullYear(), 0, 1));
  return Math.ceil(((dt.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
}

/** Civil year days in IANA timezone (for dial texture). */
export function buildYearDays(
  anchor: Date,
  timeZone: string,
): { year: number; days: YearDay[]; dayIndexByKey: Map<string, number> } {
  const year = yearInZone(anchor, timeZone);
  const total = daysInYear(year);
  const days: YearDay[] = [];
  const dayIndexByKey = new Map<string, number>();

  const yearStart = startOfYearInZone(anchor, timeZone);
  for (let i = 0; i < total; i++) {
    const probe = new Date(yearStart.getTime() + i * 86_400_000);
    const key = formatIsoDate(probe, timeZone);
    const parts = key.split("-").map(Number);
    const y = parts[0]!;
    const month = parts[1]! - 1;
    const day = parts[2]!;

    const weekdayShort = new Intl.DateTimeFormat("en-US", {
      timeZone,
      weekday: "short",
    }).format(probe);
    const weekdayLabel = new Intl.DateTimeFormat("en-US", {
      timeZone,
      weekday: "long",
    }).format(probe);

    const weekdayIndex = WEEKDAYS.indexOf(weekdayShort);

    const entry: YearDay = {
      index: i,
      key,
      month,
      monthShort: MONTHS[month]!,
      day,
      dayPad: String(day).padStart(2, "0"),
      weekday: weekdayLabel,
      isMonday: weekdayIndex === 1,
      cw: `CW${String(isoWeekFromParts(y, month + 1, day)).padStart(2, "0")}`,
      angle: (i / total) * Math.PI * 2,
    };
    days.push(entry);
    dayIndexByKey.set(key, i);
  }

  return { year, days, dayIndexByKey };
}

export function todayKey(anchor: Date, timeZone: string): string {
  return formatIsoDate(anchor, timeZone);
}