import { useEffect, useMemo, useState } from "react";
import {
  chineseZodiacAnimal,
  tropicalSunSignId,
  yearInZone,
  yearProgress,
} from "./calendar";
import { moonPhase } from "./astroExtras";
import { buildCarouselLines } from "./carouselStats";
import { OrbitalDial } from "./dial/OrbitalDial";
import type { DialHud } from "./dial/drawDial";
import {
  formatIsoDate,
  formatLocalTime,
  formatUtc,
  formatWeekdayDate,
  isoWeek,
} from "./format";
import { formatIpLocation } from "./formatGeo";
import { useGeo } from "./hooks/useGeo";
import { useNow } from "./hooks/useNow";
import { useEphemeris } from "./hooks/useEphemeris";
import { useDialEvents } from "./hooks/useDialEvents";
import { useMoonVisual } from "./hooks/useMoonVisual";
import { KM_PER_AU } from "./ephemeris/helpers";

const HOUR12_KEY = "clock.hour12";

/** `false` = 24-hour display (default). Only `"1"` in storage enables 12-hour. */
function readHour12(): boolean {
  try {
    const v = localStorage.getItem(HOUR12_KEY);
    if (v === null) return false;
    return v === "1";
  } catch {
    return false;
  }
}

function persistHour12(use12Hour: boolean) {
  try {
    localStorage.setItem(HOUR12_KEY, use12Hour ? "1" : "0");
  } catch {
    /* ignore */
  }
}

export function App() {
  const geo = useGeo();
  const tz = geo.timezone;
  const now = useNow(tz);
  const eph = useEphemeris();
  const dialEvents = useDialEvents(tz, geo.country);
  const [hour12, setHour12] = useState(() => readHour12());

  useEffect(() => {
    if (typeof localStorage === "undefined") return;
    if (localStorage.getItem(HOUR12_KEY) === null) {
      persistHour12(false);
    }
  }, []);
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

  const carouselTick = Math.floor(now.getTime() / 60_000);
  const carouselLines = useMemo(
    () =>
      buildCarouselLines({
        now,
        timeZone: tz,
        eph,
        country: geo.country,
        latitude: geo.latitude,
        longitude: geo.longitude,
        civilYear: y,
      }),
    [
      carouselTick,
      tz,
      eph.epoch,
      eph.source,
      eph.earthSunDistanceAu,
      geo.country,
      geo.latitude,
      geo.longitude,
      y,
    ],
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
      timezoneLine: geo.timeZoneAbbrev,
      locationLine:
        formatIpLocation(geo.city, geo.region, geo.country) ?? "",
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
    }),
    [
      now,
      tz,
      hour12,
      geo.timeZoneAbbrev,
      geo.city,
      geo.region,
      geo.country,
      progress,
      hourOfYear,
      eph.earthSunDistanceAu,
      moon,
      week,
      carouselLines,
      carouselIndex,
    ],
  );

  const toggleHour12 = () => {
    setHour12((v) => {
      const next = !v;
      persistHour12(next);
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
        dialEventsByDate={dialEvents.byDate}
        leadingNews={dialEvents.leadingNews}
        onToggleHour12={toggleHour12}
      />
    </div>
  );
}