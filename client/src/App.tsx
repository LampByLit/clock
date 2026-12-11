import { useMemo, useState } from "react";
import {
  chineseZodiacAnimal,
  tropicalSunSign,
  yearProgress,
} from "./calendar";
import { MonthStrip } from "./components/MonthStrip";
import {
  formatIsoDate,
  formatLocalTime,
  formatShortDateHeading,
  formatUtc,
  isoWeek,
  monthIndexInZone,
  yearInZone,
} from "./format";
import { useGeo } from "./hooks/useGeo";
import { useNow } from "./hooks/useNow";
import { useEphemeris } from "./hooks/useEphemeris";
import { OrbitalScene } from "./scene/OrbitalScene";
import { StatCarousel } from "./StatCarousel";

const HOUR12_KEY = "clock.hour12";
const ZEN_KEY = "clock.zen";

function readHour12(): boolean {
  try {
    return localStorage.getItem(HOUR12_KEY) === "1";
  } catch {
    return false;
  }
}

function readZen(): boolean {
  try {
    return localStorage.getItem(ZEN_KEY) === "1";
  } catch {
    return false;
  }
}

export function App() {
  const now = useNow();
  const geo = useGeo();
  const eph = useEphemeris();
  const [hour12, setHour12] = useState(readHour12);
  const [zen, setZen] = useState(readZen);

  const tz = geo.timezone;
  const progress = useMemo(() => yearProgress(now, tz), [now, tz]);
  const { week } = useMemo(() => isoWeek(now, tz), [now, tz]);
  const hourOfYear = Math.floor(progress.hoursElapsed);
  const civilYear = yearInZone(now, tz);
  const monthIdx = monthIndexInZone(now, tz);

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

  const toggleZen = () => {
    setZen((v) => {
      const next = !v;
      try {
        localStorage.setItem(ZEN_KEY, next ? "1" : "0");
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  const carouselItems = useMemo(
    () => [
      `ISO ${formatIsoDate(now, tz)} · CW${String(week).padStart(2, "0")}`,
      `${eph.earthSunDistanceAu.toFixed(6)} AU · ${(eph.earthSunDistanceAu * 149_597_870.7).toLocaleString("en-US", { maximumFractionDigits: 0 })} km solar`,
      `ephemeris ${eph.source}${eph.error ? ` · ${eph.error}` : ""}`,
      `leap ${progress.daysInYear === 366 ? "yes" : "no"} · ${geo.country ?? "—"}`,
      `${tropicalSunSign(now, tz)} · ${chineseZodiacAnimal(now, tz)}`,
      geo.error ? geo.error : `${geo.timeZoneAbbrev} · ${tz}`,
    ],
    [
      now,
      tz,
      week,
      progress.daysInYear,
      geo.country,
      geo.error,
      geo.timeZoneAbbrev,
      eph.earthSunDistanceAu,
      eph.source,
      eph.error,
    ],
  );

  const focalLabel = formatShortDateHeading(now, tz).toUpperCase();

  return (
    <div className="app">
      <OrbitalScene ephemeris={eph} />
      <div className="vignette" aria-hidden />

      <div className={`hud${zen ? " zen-hidden" : ""}`}>
        <header className="top-bar">
          <div className="brand-pill">
            <span className="pulse-dot" />
            <span>
              ORBITAL CHRONO // {civilYear}
            </span>
          </div>

          <MonthStrip activeMonth={monthIdx} />

          <div className="top-actions">
            <span className="icon-btn icon-btn-static mono">
              UTC {formatUtc(now)}
            </span>
            <button
              type="button"
              className="icon-btn"
              onClick={toggleHour12}
              title="Toggle 12/24 hour"
            >
              {hour12 ? "12H" : "24H"}
            </button>
            <button
              type="button"
              className={`icon-btn${zen ? " active" : ""}`}
              onClick={toggleZen}
              title="Toggle zen view"
            >
              ZEN
            </button>
          </div>
        </header>

        <div className="workspace-row">
          <div className="telemetry-panel hud-panel">
            <div className="panel-title">
              <span>ORBITAL TELEMETRY</span>
              <span className="telemetry-tag">{eph.source}</span>
            </div>
            <div className="telemetry-grid">
              <motionStat
                label="Year"
                value={`${progress.percent.toFixed(2)}%`}
              />
              <motionStat
                label="Day"
                value={`${progress.dayOfYear}/${progress.daysInYear}`}
              />
              <motionStat
                label="Hour"
                value={`${hourOfYear}/${progress.hoursInYear}`}
              />
              <motionStat
                label="AU"
                value={eph.earthSunDistanceAu.toFixed(4)}
              />
            </div>
          </div>

          <aside className="clock-panel hud-panel">
            <div className="clock-panel-header">
              <div>
                <div className="date-kicker">
                  CW{String(week).padStart(2, "0")} · DAY {progress.dayOfYear}{" "}
                  · {hourOfYear}/{progress.hoursInYear}
                </div>
                <p className="date-heading">{formatShortDateHeading(now, tz)}</p>
              </div>
              <div className="tz-chip mono">{geo.timeZoneAbbrev}</div>
            </div>

            <div className="filter-row">
              <div className="filter-pills">
                <span className="filter-pill active">LOCAL</span>
                <span className="filter-pill">LIVE</span>
              </div>
              <span className="task-count">
                {geo.loading ? "LOCATING…" : geo.country ?? "ORBIT"}
              </span>
            </div>

            <div className="clock-panel-body">
              <button
                type="button"
                className="hero-clock"
                onClick={toggleHour12}
                title="Toggle 12/24 hour"
              >
                {formatLocalTime(now, tz, hour12)}
              </button>
              <p className="hero-sub mono">{tz}</p>
            </div>

            <div className="carousel-wrap">
              <StatCarousel items={carouselItems} dwellMs={14_000} fadeMs={2_500} />
            </div>
          </aside>
        </div>

        <footer className="bottom-hint">
          <span>
            FOCAL BAND: {focalLabel} · {geo.timeZoneAbbrev} · SCROLL THE WALL OF
            TIME
          </span>
          <span className="mono">
            {eph.source.toUpperCase()} · {progress.percent.toFixed(2)}% Y
            {civilYear}
          </span>
        </footer>
      </div>

      {zen ? (
        <button
          type="button"
          className="zen-clock"
          onClick={toggleZen}
          title="Exit zen"
        >
          {formatLocalTime(now, tz, hour12)}
        </button>
      ) : null}
    </div>
  );
}

function motionStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="telemetry-cell">
      <span className="telemetry-label">{label}</span>
      <span className="telemetry-value mono">{value}</span>
    </div>
  );
}