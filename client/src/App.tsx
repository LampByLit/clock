import { useEffect, useMemo, useState } from "react";
import {
  chineseZodiacAnimal,
  isGregorianLeapYear,
  tropicalSunSignId,
  yearInZone,
  yearProgress,
} from "./calendar";
import {
  daysUntilNextSolsticeEvent,
  julianDate,
  modifiedJulianDate,
  moonPhase,
} from "./astroExtras";
import { OrbitalDial } from "./dial/OrbitalDial";
import type { DialHud } from "./dial/drawDial";
import {
  formatIsoDate,
  formatLocalTime,
  formatUtc,
  formatWeekdayDate,
  isoWeek,
} from "./format";
import { useGeo } from "./hooks/useGeo";
import { useNow } from "./hooks/useNow";
import { useEphemeris } from "./hooks/useEphemeris";
import { useMoonVisual } from "./hooks/useMoonVisual";

const HOUR12_KEY = "clock.hour12";

function readHour12(): boolean {
  try {
    return localStorage.getItem(HOUR12_KEY) === "1";
  } catch {
    return false;
  }
}

const KM_PER_AU = 149_597_870.7;

export function App() {
  const geo = useGeo();
  const tz = geo.timezone;
  const now = useNow(tz);
  const eph = useEphemeris();
  const [hour12, setHour12] = useState(readHour12);
  const [carouselIndex, setCarouselIndex] = useState(0);
  useMoonVisual(now, tz, geo.latitude, geo.longitude);
  const progress = useMemo(() => yearProgress(now, tz), [now, tz]);
  const { week } = useMemo(() => isoWeek(now, tz), [now, tz]);
  const hourOfYear = Math.floor(progress.hoursElapsed);
  const y = yearInZone(now, tz);
  const moon = useMemo(() => moonPhase(now), [now]);
  const earth = eph.bodies.earth;
  const earthOrbitAngle = earth
    ? Math.atan2(earth.y, earth.x)
    : (progress.dayOfYear / progress.daysInYear) * Math.PI * 2;

  const carouselLines = useMemo(
    () => [
      `${eph.source} ephemeris · ${geo.country ?? "—"} · leap ${isGregorianLeapYear(y) ? "yes" : "no"}`,
      `orbital speed ${earth ? (Math.hypot(earth.vx, earth.vy, earth.vz) * KM_PER_AU).toFixed(2) : "—"} km/s`,
      `JD ${julianDate(now).toFixed(2)} · MJD ${modifiedJulianDate(now).toFixed(2)}`,
      daysUntilNextSolsticeEvent(now, tz),
    ],
    [eph.source, geo.country, y, earth, now, tz],
  );

  useEffect(() => {
    const id = window.setInterval(() => {
      setCarouselIndex((i) => (i + 1) % carouselLines.length);
    }, 12_000);
    return () => clearInterval(id);
  }, [carouselLines.length]);

  const hud: DialHud = useMemo(
    () => ({
      localTime: formatLocalTime(now, tz, hour12),
      utcTime: `UTC ${formatUtc(now)}`,
      civilDate: formatWeekdayDate(now, tz),
      timezoneLine: `${geo.timeZoneAbbrev}`,
      yearColLeft: `DOY ${progress.dayOfYear}/${progress.daysInYear}`,
      yearColLeft2: `Hour ${hourOfYear}/${progress.hoursInYear}`,
      yearColLeft3: `Year ${progress.percent.toFixed(2)}%`,
      orbitColRight: `${eph.earthSunDistanceAu.toFixed(5)} AU`,
      orbitColRight2: `${(eph.earthSunDistanceAu * KM_PER_AU).toLocaleString("en-US", { maximumFractionDigits: 0 })} km`,
      orbitColRight3: `Moon ${moon.name} ${moon.illumination.toFixed(0)}%`,
      isoLine: `ISO ${formatIsoDate(now, tz)} · CW${String(week).padStart(2, "0")} · `,
      sunSignId: tropicalSunSignId(now, tz),
      isoLineAfterSign: ` ${chineseZodiacAnimal(now, tz)}`,
      carouselLine: carouselLines[carouselIndex] ?? "",
      hintLine: `Double-click · ${hour12 ? "24h" : "12h"} clock`,
      dayOfYear: progress.dayOfYear,
      daysInYear: progress.daysInYear,
      earthOrbitAngle,
      earthSunDistanceAu: eph.earthSunDistanceAu,
    }),
    [
      now,
      tz,
      hour12,
      geo.timeZoneAbbrev,
      geo.country,
      progress,
      hourOfYear,
      eph.earthSunDistanceAu,
      earthOrbitAngle,
      moon,
      week,
      carouselLines,
      carouselIndex,
    ],
  );

  const toggleHour12 = () => {
    setHour12((v) => {
      const next = !v;
      try {
        localStorage.setItem(HOUR12_KEY, next ? "1" : "0");
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  return (
    <div className="app">
      <OrbitalDial
        now={now}
        timeZone={tz}
        earthOrbitAngle={earthOrbitAngle}
        earthDistanceAu={eph.earthSunDistanceAu}
        hud={hud}
        onToggleHour12={toggleHour12}
      />
    </div>
  );
}