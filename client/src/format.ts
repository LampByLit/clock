export function formatLocalTime(
  now: Date,
  timeZone: string,
  hour12: boolean,
): string {
  const fmtOpts: Intl.DateTimeFormatOptions = {
    timeZone,
    minute: "2-digit",
    second: "2-digit",
  };
  if (hour12) {
    fmtOpts.hour = "numeric";
    fmtOpts.hour12 = true;
    fmtOpts.hourCycle = "h12";
  } else {
    fmtOpts.hour = "2-digit";
    fmtOpts.hour12 = false;
    fmtOpts.hourCycle = "h23";
  }

  const parts = new Intl.DateTimeFormat("en-GB", fmtOpts).formatToParts(now);
  const hourPart = parts.find((p) => p.type === "hour");
  const minutePart = parts.find((p) => p.type === "minute");
  const secondPart = parts.find((p) => p.type === "second");

  let hour = hourPart?.value ?? "00";
  const minute = minutePart?.value ?? "00";
  let second = secondPart?.value ?? "00";

  const s = Number(second);
  const even = s - (s % 2);
  second = String(even).padStart(2, "0");

  if (!hour12 && Number(hour) === 0) {
    hour = "24";
  } else if (!hour12) {
    hour = hour.padStart(2, "0");
  }

  if (hour12) {
    const dayPeriod = parts.find((p) => p.type === "dayPeriod")?.value ?? "";
    return `${hour}:${minute}:${second}${dayPeriod ? ` ${dayPeriod}` : ""}`;
  }

  return `${hour}:${minute}:${second}`;
}

export function formatUtc(now: Date): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(now);
}

export function formatWeekdayDate(now: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone,
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(now);
}

export function formatShortDateHeading(now: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone,
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(now);
}

export function formatIsoDate(now: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  return parts;
}

export function monthIndexInZone(now: Date, timeZone: string): number {
  const m = new Intl.DateTimeFormat("en-US", {
    timeZone,
    month: "numeric",
  }).format(now);
  return Number(m) - 1;
}

export function yearInZone(now: Date, timeZone: string): number {
  return Number(
    new Intl.DateTimeFormat("en-US", { timeZone, year: "numeric" }).format(now),
  );
}

export function isoWeek(now: Date, timeZone: string): { week: number; year: number } {
  const d = new Date(formatIsoDate(now, timeZone) + "T12:00:00Z");
  const target = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const dayNr = (target.getUTCDay() + 6) % 7;
  target.setUTCDate(target.getUTCDate() - dayNr + 3);
  const firstThursday = new Date(Date.UTC(target.getUTCFullYear(), 0, 4));
  const diff = target.getTime() - firstThursday.getTime();
  const week = 1 + Math.round(diff / (7 * 86_400_000));
  return { week, year: target.getUTCFullYear() };
}