import * as Astronomy from "astronomy-engine";
import {
  julianDate,
  modifiedJulianDate,
  moonPhase,
} from "./astroExtras";
import {
  calendarQuarter,
  daysLeftInMonth,
  daysLeftInYear,
  dstChangeInDays,
  daysUntilLunarNewYear,
  equationOfTimeMinutes,
  localDateParts,
  meteorologicalSeason,
} from "./civilExtras";
import { isGregorianLeapYear, yearProgress } from "./calendar";
import type { EphemerisPayload } from "./ephemeris/types";
import {
  helioDistanceAu,
  KM_PER_AU,
  lightMinutes,
  orbitLongitudeDeg,
  radialSpeedKmS,
  separationAu,
  speedKmS,
} from "./ephemeris/helpers";

const MOON_QUARTER_LABEL = [
  "new moon",
  "first quarter",
  "full moon",
  "third quarter",
] as const;

const EARTH_RADIUS_KM = 6_371;
const MEAN_ORBIT_KM_S = 29.78;
const C_KM_S = 299_792.458;

type BuildInput = {
  now: Date;
  timeZone: string;
  eph: EphemerisPayload;
  country: string | null;
  latitude: number | null;
  longitude: number | null;
  civilYear: number;
};

function push(lines: string[], s: string | null | undefined) {
  if (s) lines.push(s);
}

function daysUntil(from: Date, to: Date): number {
  return Math.max(0, Math.ceil((to.getTime() - from.getTime()) / 86_400_000));
}

function fmtDays(n: number): string {
  return `${n}d`;
}

function nextSeasonalEvent(now: Date): { days: number; label: string } | null {
  const y = now.getUTCFullYear();
  const seasons = Astronomy.Seasons(y);
  const events: { t: Astronomy.AstroTime; label: string }[] = [
    { t: seasons.mar_equinox, label: "March equinox" },
    { t: seasons.jun_solstice, label: "June solstice" },
    { t: seasons.sep_equinox, label: "September equinox" },
    { t: seasons.dec_solstice, label: "December solstice" },
  ];
  const nextY = Astronomy.Seasons(y + 1);
  events.push(
    { t: nextY.mar_equinox, label: "March equinox" },
    { t: nextY.jun_solstice, label: "June solstice" },
  );

  let best: { days: number; label: string } | null = null;
  for (const ev of events) {
    const d = daysUntil(now, ev.t.date);
    if (d === 0 && ev.t.date.getTime() < now.getTime()) continue;
    if (!best || d < best.days) best = { days: d, label: ev.label };
  }
  return best;
}

function currentAstronomicalSeason(now: Date, northern: boolean): string {
  const y = now.getUTCFullYear();
  const s = Astronomy.Seasons(y);
  const t = Astronomy.MakeTime(now);
  const order: { after: Astronomy.AstroTime; name: string }[] = [
    { after: s.dec_solstice, name: northern ? "winter" : "summer" },
    { after: s.mar_equinox, name: northern ? "spring" : "autumn" },
    { after: s.jun_solstice, name: northern ? "summer" : "winter" },
    { after: s.sep_equinox, name: northern ? "autumn" : "spring" },
  ];
  for (let i = order.length - 1; i >= 0; i--) {
    if (t.ut >= order[i]!.after.ut) return order[i]!.name;
  }
  return northern ? "winter" : "summer";
}

function perihelionAphelionDay(now: Date, distAu: number): string {
  const progress = yearProgress(now, "UTC");
  const periApprox = 4;
  const aphApprox = 186;
  const doy = progress.dayOfYear;
  let dPeri = periApprox - doy;
  if (dPeri < 0) dPeri += progress.daysInYear;
  let dAph = aphApprox - doy;
  if (dAph < 0) dAph += progress.daysInYear;
  const nearer =
    distAu < 1.0
      ? `approaching Sun · perihelion in ~${dPeri}d`
      : `receding from Sun · aphelion in ~${dAph}d`;
  return nearer;
}

function observerLines(
  lines: string[],
  now: Date,
  lat: number,
  lon: number,
): void {
  const obs = new Astronomy.Observer(lat, lon, 0);
  const time = Astronomy.MakeTime(now);

  const equ = Astronomy.Equator(
    Astronomy.Body.Sun,
    time,
    obs,
    true,
    true,
  );
  const hor = Astronomy.Horizon(time, obs, equ.ra, equ.dec, "normal");
  const alt = hor.altitude;
  if (alt > 0) {
    push(lines, `Sun altitude ${alt.toFixed(1)}°`);
    const set = Astronomy.SearchRiseSet(
      Astronomy.Body.Sun,
      obs,
      -1,
      now,
      1,
    );
    if (set) {
      const min = Math.round((set.date.getTime() - now.getTime()) / 60_000);
      if (min > 0 && min < 24 * 60) {
        push(lines, `Sunset in ${min} min`);
      }
    }
  } else {
    push(lines, `Sun below horizon (${alt.toFixed(1)}°)`);
    const rise = Astronomy.SearchRiseSet(
      Astronomy.Body.Sun,
      obs,
      +1,
      now,
      1,
    );
    if (rise) {
      const min = Math.round((rise.date.getTime() - now.getTime()) / 60_000);
      if (min > 0 && min < 24 * 60) {
        push(lines, `Sunrise in ${min} min`);
      }
    }
  }

  const riseD = Astronomy.SearchRiseSet(
    Astronomy.Body.Sun,
    obs,
    +1,
    now,
    1,
  );
  const setD = Astronomy.SearchRiseSet(
    Astronomy.Body.Sun,
    obs,
    -1,
    now,
    1,
  );
  if (riseD && setD && setD.date > riseD.date) {
    const hours =
      (setD.date.getTime() - riseD.date.getTime()) / 3_600_000;
    push(lines, `Daylight ${hours.toFixed(1)} h`);
  }

  const civilDawn = Astronomy.SearchAltitude(
    Astronomy.Body.Sun,
    obs,
    +1,
    now,
    1,
    -6,
  );
  const civilDusk = Astronomy.SearchAltitude(
    Astronomy.Body.Sun,
    obs,
    -1,
    now,
    1,
    -6,
  );
  if (civilDawn && civilDusk && civilDusk.date > civilDawn.date) {
    const twi =
      (civilDusk.date.getTime() - civilDawn.date.getTime()) / 3_600_000;
    push(lines, `Civil twilight span ${twi.toFixed(1)} h`);
  }

  const moonRise = Astronomy.SearchRiseSet(
    Astronomy.Body.Moon,
    obs,
    +1,
    now,
    2,
  );
  if (moonRise) {
    const min = Math.round((moonRise.date.getTime() - now.getTime()) / 60_000);
    if (min > 0 && min < 48 * 60) {
      push(lines, `Moon rises in ${Math.floor(min / 60)}h ${min % 60}m`);
    }
  }

  const gast = Astronomy.SiderealTime(time);
  const lst = (gast + lon / 15 + 24) % 24;
  push(lines, `LST ${lst.toFixed(2)} h`);
}

function planetSkyLines(name: string, body: Astronomy.Body, now: Date): string[] {
  const el = Astronomy.Elongation(body, now);
  const illum = Astronomy.Illumination(body, now);
  const angle = Astronomy.AngleFromSun(body, now);
  return [
    `${name} ${el.elongation.toFixed(0)}° from Sun · ${el.visibility}`,
    `${name} ${illum.geo_dist.toFixed(3)} AU · mag ${illum.mag.toFixed(1)}`,
    `${name}–Sun angle ${angle.toFixed(0)}°`,
  ];
}

export function buildCarouselLines(input: BuildInput): string[] {
  const { now, timeZone, eph, country, latitude, longitude, civilYear } =
    input;
  const lines: string[] = [];
  const progress = yearProgress(now, timeZone);
  const { m } = localDateParts(now, timeZone);
  const northern = latitude == null ? true : latitude >= 0;
  const earth = eph.bodies.earth;
  const moon = moonPhase(now);

  push(
    lines,
    `${eph.source} ephemeris · ${country ?? "—"} · leap ${isGregorianLeapYear(civilYear) ? "yes" : "no"}`,
  );

  if (earth) {
    const v = speedKmS(earth);
    push(lines, `orbital speed ${v.toFixed(2)} km/s`);
    push(
      lines,
      `vs mean orbit ${(v - MEAN_ORBIT_KM_S).toFixed(2)} km/s Δ`,
    );
    const radial = radialSpeedKmS(earth);
    push(
      lines,
      radial >= 0
        ? `receding from Sun ${radial.toFixed(2)} km/s radial`
        : `approaching Sun ${Math.abs(radial).toFixed(2)} km/s radial`,
    );
    push(lines, perihelionAphelionDay(now, eph.earthSunDistanceAu));
    push(
      lines,
      `heliocentric lon ${orbitLongitudeDeg(earth).toFixed(1)}°`,
    );
    const lonEcl = Astronomy.EclipticLongitude(Astronomy.Body.Earth, now);
    push(lines, `ecliptic longitude ${lonEcl.toFixed(1)}°`);
  }

  push(lines, `JD ${julianDate(now).toFixed(2)} · MJD ${modifiedJulianDate(now).toFixed(2)}`);
  push(lines, `unix ${Math.floor(now.getTime() / 1000)}`);

  const seasonEv = nextSeasonalEvent(now);
  if (seasonEv) {
    push(lines, `${fmtDays(seasonEv.days)} to ${seasonEv.label}`);
  }
  push(
    lines,
    `astronomical ${currentAstronomicalSeason(now, northern)} (${northern ? "N" : "S"}H)`,
  );
  push(
    lines,
    `meteorological ${meteorologicalSeason(m, northern)} (${northern ? "N" : "S"}H)`,
  );

  const sunLt = lightMinutes(eph.earthSunDistanceAu * KM_PER_AU);
  push(lines, `light from Sun ${sunLt.toFixed(2)} min`);

  const eot = equationOfTimeMinutes(progress.dayOfYear);
  push(
    lines,
    `equation of time ${eot >= 0 ? "+" : ""}${eot.toFixed(1)} min`,
  );

  push(lines, `Q${calendarQuarter(m)} · ${daysLeftInMonth(now, timeZone)}d left in month`);
  push(
    lines,
    `${daysLeftInYear(progress.dayOfYear, progress.daysInYear)}d left in ${civilYear}`,
  );
  push(lines, daysUntilLunarNewYear(now, timeZone));
  push(lines, dstChangeInDays(now, timeZone));

  push(lines, `Moon age ${moon.ageDays.toFixed(1)} d`);
  push(lines, `Moon illum ${moon.illumination.toFixed(1)}% · ${moon.name}`);

  const mq = Astronomy.SearchMoonQuarter(now);
  const nq = Astronomy.NextMoonQuarter(mq);
  push(
    lines,
    `${fmtDays(daysUntil(now, nq.time.date))} to ${MOON_QUARTER_LABEL[nq.quarter]}`,
  );

  const sunMoonAngle = Astronomy.MoonPhase(now);
  push(lines, `Moon–Sun elongation ${sunMoonAngle.toFixed(0)}°`);

  if (earth) {
    const moonBody = eph.bodies.moon;
    if (moonBody) {
      const dmAu = separationAu(earth, moonBody);
      const dmKm = dmAu * KM_PER_AU;
      push(
        lines,
        `Moon distance ${dmKm.toLocaleString("en-US", { maximumFractionDigits: 0 })} km`,
      );
      push(
        lines,
        `Moon ${(dmKm / EARTH_RADIUS_KM).toFixed(1)} Earth radii`,
      );
      push(lines, `Moon light time ${(dmKm / C_KM_S).toFixed(1)} s`);
      if (moonBody.vx) {
        push(lines, `Moon orbital speed ${speedKmS(moonBody).toFixed(2)} km/s`);
      }
    }
  }

  const illumMoon = Astronomy.Illumination(Astronomy.Body.Moon, now);
  push(lines, `Moon geo dist ${illumMoon.geo_dist.toFixed(5)} AU`);

  if (latitude != null && longitude != null) {
    observerLines(lines, now, latitude, longitude);
  }

  const bodies = eph.bodies;
  const planetDefs: { id: keyof typeof bodies; name: string; ab: Astronomy.Body }[] = [
    { id: "mercury", name: "Mercury", ab: Astronomy.Body.Mercury },
    { id: "venus", name: "Venus", ab: Astronomy.Body.Venus },
    { id: "mars", name: "Mars", ab: Astronomy.Body.Mars },
    { id: "jupiter", name: "Jupiter", ab: Astronomy.Body.Jupiter },
    { id: "saturn", name: "Saturn", ab: Astronomy.Body.Saturn },
  ];

  for (const p of planetDefs) {
    const st = bodies[p.id];
    if (!st || !earth) continue;
    push(lines, `${p.name} ${helioDistanceAu(st).toFixed(3)} AU from Sun`);
    push(lines, `${p.name} speed ${speedKmS(st).toFixed(2)} km/s`);
    push(lines, `${p.name}–Earth ${separationAu(earth, st).toFixed(3)} AU`);
    for (const card of planetSkyLines(p.name, p.ab, now)) {
      push(lines, card);
    }
    if (p.id === "saturn") {
      const sat = Astronomy.Illumination(Astronomy.Body.Saturn, now);
      if (sat.ring_tilt != null) {
        push(lines, `Saturn ring tilt ${sat.ring_tilt.toFixed(1)}°`);
      }
    }
    if (p.id === "mars") {
      try {
        const opp = Astronomy.SearchRelativeLongitude(
          Astronomy.Body.Mars,
          180,
          now,
        );
        push(
          lines,
          `${fmtDays(daysUntil(now, opp.date))} to Mars opposition`,
        );
      } catch {
        /* ignore */
      }
    }
  }

  if (earth && bodies.mercury) {
    const mercSpeed = speedKmS(bodies.mercury);
    push(
      lines,
      `Mercury ${(mercSpeed / (earth ? speedKmS(earth) : 1)).toFixed(2)}× Earth orbital speed`,
    );
  }

  push(lines, "sidereal day 23h 56m · solar day 24h");
  push(lines, "Earth axial tilt 23.44° to orbit");

  return lines;
}