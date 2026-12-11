import { useEffect, useState } from "react";

export type GeoState = {
  timezone: string;
  timeZoneAbbrev: string;
  country: string | null;
  city: string | null;
  region: string | null;
  latitude: number | null;
  longitude: number | null;
  loading: boolean;
  error: string | null;
};

const STORAGE_TZ = "clock.timezoneOverride";

export function readTimezoneOverride(): string | null {
  try {
    return localStorage.getItem(STORAGE_TZ);
  } catch {
    return null;
  }
}

export function writeTimezoneOverride(tz: string | null) {
  try {
    if (tz) localStorage.setItem(STORAGE_TZ, tz);
    else localStorage.removeItem(STORAGE_TZ);
  } catch {
    /* ignore */
  }
}

export function useGeo(): GeoState {
  const [state, setState] = useState<GeoState>({
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    timeZoneAbbrev: "···",
    country: null,
    city: null,
    region: null,
    latitude: null,
    longitude: null,
    loading: true,
    error: null,
  });

  useEffect(() => {
    let cancelled = false;
    const override = readTimezoneOverride();
    const qs = override ? `?tz=${encodeURIComponent(override)}` : "";

    fetch(`/api/geo${qs}`)
      .then((r) => {
        if (!r.ok) throw new Error("geo failed");
        return r.json();
      })
      .then(
        (data: {
          timezone: string;
          timeZoneAbbrev: string;
          country: string | null;
          city?: string | null;
          region?: string | null;
          latitude?: number | null;
          longitude?: number | null;
        }) => {
        if (cancelled) return;
        setState({
          timezone: data.timezone,
          timeZoneAbbrev: data.timeZoneAbbrev,
          country: data.country,
          city: data.city ?? null,
          region: data.region ?? null,
          latitude: data.latitude ?? null,
          longitude: data.longitude ?? null,
          loading: false,
          error: null,
        });
      },
      )
      .catch(() => {
        if (cancelled) return;
        setState((s) => ({
          ...s,
          loading: false,
          error: "using browser timezone",
        }));
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}