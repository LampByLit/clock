import { useMemo, useState } from "react";
import {
  chineseZodiacAnimal,
  tropicalSunSign,
  yearProgress,
} from "./calendar";
import { MinimalReadouts } from "./components/MinimalReadouts";
import { OrbitalDial } from "./dial/OrbitalDial";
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

const HOUR12_KEY = "clock.hour12";

function readHour12(): boolean {
  try {
    return localStorage.getItem(HOUR12_KEY) === "1";
  } catch {
    return false;
  }
}

export function App() {
  const now = useNow();
  const geo = useGeo();
  const eph = useEphemeris();
  const [hour12, setHour12] = useState(readHour12);

  const tz = geo.timezone;
  const progress = useMemo(() => yearProgress(now, tz), [now, tz]);
  const { week } = useMemo(() => isoWeek(now, tz), [now, tz]);
  const hourOfYear = Math.floor(progress.hoursElapsed);
  const earth = eph.bodies.earth;
  const earthOrbitAngle = earth
    ? Math.atan2(earth.y, earth.x)
    : (progress.dayOfYear / progress.daysInYear) * Math.PI * 2;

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

  const tertiary = useMemo(
    () => [
      `${progress.dayOfYear}/${progress.daysInYear} · ${hourOfYear}/${progress.hoursInYear} · ${progress.percent.toFixed(2)}%`,
      `${eph.earthSunDistanceAu.toFixed(5)} au · ${tropicalSunSign(now, tz)} ${chineseZodiacAnimal(now, tz)}`,
      `ISO ${formatIsoDate(now, tz)} · week ${week} · ${eph.source} ephemeris`,
      `${geo.timeZoneAbbrev} · ${geo.country ?? "—"}`,
    ],
    [
      now,
      tz,
      week,
      progress,
      hourOfYear,
      eph.earthSunDistanceAu,
      eph.source,
      geo.timeZoneAbbrev,
      geo.country,
    ],
  );

  return (
    <div className="app">
      <OrbitalDial
        now={now}
        timeZone={tz}
        earthOrbitAngle={earthOrbitAngle}
        earthDistanceAu={eph.earthSunDistanceAu}
      />
      <MinimalReadouts
        primary={formatLocalTime(now, tz, hour12)}
        secondary={`${formatWeekdayDate(now, tz)} · UTC ${formatUtc(now)} · ${geo.timeZoneAbbrev}`}
        tertiary={tertiary}
      />
      <button
        type="button"
        className="hit-hour"
        onClick={toggleHour12}
        aria-label="Toggle 12 or 24 hour"
        title="Toggle 12/24 hour"
      />
    </div>
  );
}