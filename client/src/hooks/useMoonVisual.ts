import { useEffect, useMemo, useState } from "react";
import { setMoonPhaseSvg } from "../moon/visual";

export type MoonVisualState = {
  svg: string | null;
  loading: boolean;
};

function fetchKey(now: Date, tz: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    hour12: false,
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}`;
}

export function useMoonVisual(
  now: Date,
  timeZone: string,
  latitude: number | null,
  longitude: number | null,
): MoonVisualState {
  const [svg, setSvg] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const hourKey = useMemo(
    () => fetchKey(now, timeZone),
    [Math.floor(now.getTime() / 3_600_000), timeZone],
  );

  useEffect(() => {
    let cancelled = false;

    const load = () => {
      const qs = new URLSearchParams({
        date: new Date().toISOString(),
        tz: timeZone,
      });
      if (latitude != null && longitude != null) {
        qs.set("lat", String(latitude));
        qs.set("lon", String(longitude));
      }
      setLoading(true);
      fetch(`/api/moon/phase?${qs}`)
        .then((r) => {
          if (!r.ok) throw new Error("moon phase");
          return r.json() as Promise<{ moonVisualSvg?: string | null }>;
        })
        .then((data) => {
          if (cancelled) return;
          const next = data.moonVisualSvg ?? null;
          setSvg(next);
          setMoonPhaseSvg(next);
          setLoading(false);
        })
        .catch(() => {
          if (cancelled) return;
          setSvg(null);
          setMoonPhaseSvg(null);
          setLoading(false);
        });
    };

    load();
    const id = window.setInterval(load, 30 * 60_000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [hourKey, timeZone, latitude, longitude]);

  return { svg, loading };
}