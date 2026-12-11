/** Gregorian leap year (civil calendar). */
export function isGregorianLeapYear(year: number): boolean {
  if (year % 4 !== 0) return false;
  if (year % 100 !== 0) return true;
  return year % 400 === 0;
}

export function daysInYear(year: number): number {
  return isGregorianLeapYear(year) ? 366 : 365;
}

export function hoursInYear(year: number): number {
  return daysInYear(year) * 24;
}

/** Start of civil year in a given IANA timezone. */
export function startOfYearInZone(now: Date, timeZone: string): Date {
  const y = yearInZone(now, timeZone);
  const guess = new Date(Date.UTC(y, 0, 1, 12, 0, 0));
  const offsetMs = zoneOffsetMs(guess, timeZone);
  return new Date(Date.UTC(y, 0, 1, 0, 0, 0) - offsetMs);
}

export function yearInZone(now: Date, timeZone: string): number {
  return Number(
    new Intl.DateTimeFormat("en-US", { timeZone, year: "numeric" }).format(now),
  );
}

/** Day of year (1-based) in local zone. */
export function dayOfYearInZone(now: Date, timeZone: string): number {
  const start = startOfYearInZone(now, timeZone);
  const ms = now.getTime() - start.getTime();
  return Math.floor(ms / 86_400_000) + 1;
}

export function yearProgress(now: Date, timeZone: string): {
  dayOfYear: number;
  daysInYear: number;
  hoursElapsed: number;
  hoursInYear: number;
  percent: number;
} {
  const y = yearInZone(now, timeZone);
  const diy = daysInYear(y);
  const hiy = hoursInYear(y);
  const start = startOfYearInZone(now, timeZone);
  const hoursElapsed = (now.getTime() - start.getTime()) / 3_600_000;
  const doy = dayOfYearInZone(now, timeZone);
  return {
    dayOfYear: doy,
    daysInYear: diy,
    hoursElapsed,
    hoursInYear: hiy,
    percent: (hoursElapsed / hiy) * 100,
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

const TROPICAL_SIGNS = [
  { sym: "♑", start: [1, 1] },
  { sym: "♒", start: [1, 20] },
  { sym: "♓", start: [2, 19] },
  { sym: "♈", start: [3, 21] },
  { sym: "♉", start: [4, 20] },
  { sym: "♊", start: [5, 21] },
  { sym: "♋", start: [6, 21] },
  { sym: "♌", start: [7, 23] },
  { sym: "♍", start: [8, 23] },
  { sym: "♎", start: [9, 23] },
  { sym: "♏", start: [10, 23] },
  { sym: "♐", start: [11, 22] },
  { sym: "♑", start: [12, 22] },
] as const;

export function tropicalSunSign(now: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    month: "numeric",
    day: "numeric",
  }).formatToParts(now);
  const m = Number(parts.find((p) => p.type === "month")?.value);
  const d = Number(parts.find((p) => p.type === "day")?.value);
  let sym = "♑";
  for (const sign of TROPICAL_SIGNS) {
    const [sm, sd] = sign.start;
    if (m > sm || (m === sm && d >= sd)) sym = sign.sym;
  }
  return sym;
}

/** Lunar New Year start (local date) — table through 2036; extend in build. */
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

const ZODIAC_ANIMALS = [
  "鼠",
  "牛",
  "虎",
  "兔",
  "龙",
  "蛇",
  "马",
  "羊",
  "猴",
  "鸡",
  "狗",
  "猪",
] as const;

const ANCHOR_YEAR = 2024;
const ANCHOR_ANIMAL_INDEX = 4; // 龙 (2024 lunar year)

export function chineseZodiacAnimal(now: Date, timeZone: string): string {
  const y = yearInZone(now, timeZone);
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    month: "numeric",
    day: "numeric",
  }).formatToParts(now);
  const m = Number(parts.find((p) => p.type === "month")?.value);
  const d = Number(parts.find((p) => p.type === "day")?.value);

  let lunarYear = y;
  const nyd = LUNAR_NEW_YEAR[y];
  if (nyd) {
    const [nm, nd] = nyd;
    if (m < nm || (m === nm && d < nd)) lunarYear = y - 1;
  } else if (m === 1) {
    lunarYear = y - 1;
  }

  const idx =
    ((lunarYear - ANCHOR_YEAR + ANCHOR_ANIMAL_INDEX) % 12 + 12) % 12;
  return ZODIAC_ANIMALS[idx]!;
}