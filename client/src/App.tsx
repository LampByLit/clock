import { useEffect, useMemo, useState } from "react";
import {
  chineseZodiacAnimal,
  tropicalSunSign,
  yearProgress,
} from "./calendar";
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
  const [detailIndex, setDetailIndex] = useState(0);

  const tz = geo.timezone;
  const progress = useMemo(() => yearProgress(now, tz), [now, tz]);
  const { week } = useMemo(() => isoWeek(now, tz), [now, tz]);
  const hourOfYear = Math.floor(progress.hoursElapsed);
  const earth = eph.bodies.earth;
  const earthOrbitAngle = earth
    ? Math.atan2(earth.y, earth.x)
    : (progress.dayOfYear / progress.daysInYear) * Math.PI * 2;

  const detailLines = useMemo(
    () => [
      `${progress.dayOfYear}/${progress.daysInYear} · ${hourOfYear}/${progress.hoursInYear} · ${progress.percent.toFixed(2)}% of year`,
      `${eph.earthSunDistanceAu.toFixed(5)} au from Sun · ${tropicalSunSign(now, tz)} · ${chineseZodiacAnimal(now, tz)}`,
      `ISO ${formatIsoDate(now, tz)} · week ${week} · ${eph.source} ephemeris`,
    ],
    [
      now,
      tz,
      week,
      progress,
      hourOfYear,
      eph.earthSunDistanceAu,
      eph.source,
    ],
  );

  useEffect(() => {
    const id = window.setInterval(() => {
      setDetailIndex((i) => (i + 1) % detailLines.length);
    }, 14_000);
    return () => clearInterval(id);
  }, [detailLines.length]);

  const hud: DialHud = useMemo(
    () => ({
      localTime: formatLocalTime(now, tz, hour12),
      dateLine: `${formatWeekdayDate(now, tz)} · ${geo.timeZoneAbbrev}`,
      detailLine: detailLines[detailIndex] ?? "",
      metaLine: `UTC ${formatUtc(now)} · ${geo.country ?? "ORBIT"} · double-click for ${hour12 ? "24h" : "12h"}`,
    }),
    [
      now,
      tz,
      hour12,
      geo.timeZoneAbbrev,
      geo.country,
      detailLines,
      detailIndex,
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