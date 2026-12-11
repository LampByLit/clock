const SYNODIC_DAYS = 29.530588853;
const REF_NEW_MOON = Date.UTC(2000, 0, 6, 18, 14, 0);

const PHASES = [
  "New",
  "Wax crescent",
  "First quarter",
  "Wax gibbous",
  "Full",
  "Wane gibbous",
  "Last quarter",
  "Wane crescent",
] as const;

export function julianDate(d: Date): number {
  return d.getTime() / 86_400_000 + 2_440_587.5;
}

export function modifiedJulianDate(d: Date): number {
  return julianDate(d) - 2_400_000.5;
}

export function moonPhase(d: Date): {
  name: string;
  illumination: number;
  ageDays: number;
} {
  const age =
    (((d.getTime() - REF_NEW_MOON) / 86_400_000) % SYNODIC_DAYS + SYNODIC_DAYS) %
    SYNODIC_DAYS;
  const illum =
    ((1 - Math.cos((2 * Math.PI * age) / SYNODIC_DAYS)) / 2) * 100;
  const idx = Math.floor(((age / SYNODIC_DAYS) * 8 + 0.5) % 8);
  return {
    name: PHASES[idx]!,
    illumination: illum,
    ageDays: age,
  };
}

type Solstice = { month: number; day: number; label: string };

const SOLSTICES: Solstice[] = [
  { month: 3, day: 20, label: "March equinox" },
  { month: 6, day: 21, label: "June solstice" },
  { month: 9, day: 22, label: "September equinox" },
  { month: 12, day: 21, label: "December solstice" },
];

export function daysUntilNextSolsticeEvent(
  now: Date,
  timeZone: string,
): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  })
    .formatToParts(now)
    .reduce(
      (acc, p) => {
        if (p.type === "year") acc.y = Number(p.value);
        if (p.type === "month") acc.m = Number(p.value);
        if (p.type === "day") acc.d = Number(p.value);
        return acc;
      },
      { y: 0, m: 0, d: 0 },
    );

  const todayOrd = ordinal(parts.m, parts.d);
  let best: { days: number; label: string } | null = null;

  for (const ev of SOLSTICES) {
    let days = ordinal(ev.month, ev.day) - todayOrd;
    if (days < 0) days += 365 + (isLeap(parts.y) ? 1 : 0);
    if (!best || days < best.days) best = { days, label: ev.label };
  }

  return best ? `${best.days}d to ${best.label}` : "";
}

function ordinal(month: number, day: number): number {
  const md = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  return md[month - 1]! + day;
}

function isLeap(y: number): boolean {
  return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
}