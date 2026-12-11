import { useMemo, useState } from "react";
import {
  chineseZodiacAnimal,
  tropicalSunSign,
  yearProgress,
} from "./calendar";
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
import { OrbitalScene } from "./scene/OrbitalScene";
import { StatCarousel } from "./StatCarousel";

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

  const carouselItems = useMemo(
    () => [
      `ISO ${formatIsoDate(now, tz)} · week ${week}`,
      `${eph.earthSunDistanceAu.toFixed(6)} AU · ${(eph.earthSunDistanceAu * 149_597_870.7).toLocaleString("en-US", { maximumFractionDigits: 0 })} km`,
      `ephemeris ${eph.source}${eph.error ? ` · ${eph.error}` : ""}`,
      `leap ${progress.daysInYear === 366 ? "yes" : "no"} · ${geo.country ?? "—"}`,
      `${tropicalSunSign(now, tz)} · ${chineseZodiacAnimal(now, tz)}`,
      geo.error ?? `zone ${tz}`,
    ],
    [
      now,
      tz,
      week,
      progress.daysInYear,
      geo.country,
      geo.error,
      eph.earthSunDistanceAu,
      eph.source,
      eph.error,
    ],
  );

  return (
    <div className="app">
      <OrbitalScene ephemeris={eph} />
      <div className="hud">
        <header className="hud-top">
          <span className="pixel tag">LIVE</span>
          <span className="utc">UTC {formatUtc(now)}</span>
        </header>

        <main className="hud-hero">
          <button
            type="button"
            className="clock-face"
            onClick={toggleHour12}
            title="Toggle 12/24 hour"
          >
            {formatLocalTime(now, tz, hour12)}
          </button>
          <p className="tz-line">
            <span className="pixel accent">{geo.timeZoneAbbrev}</span>
            <span className="dim">{tz}</span>
          </p>
          <p className="date-line">{formatWeekdayDate(now, tz)}</p>
        </main>

        <section className="hud-tier1">
          <span>
            {progress.dayOfYear}/{progress.daysInYear}
          </span>
          <span className="sep">·</span>
          <span>
            {hourOfYear}/{progress.hoursInYear}
          </span>
          <span className="sep">·</span>
          <span>{progress.percent.toFixed(2)}%</span>
        </section>

        <StatCarousel items={carouselItems} dwellMs={14_000} fadeMs={2_500} />

        <footer className="hud-foot">
          <span className="dim">
            {geo.loading ? "locating…" : "orbital clock · phase B"}
          </span>
        </footer>
      </div>
    </div>
  );
}