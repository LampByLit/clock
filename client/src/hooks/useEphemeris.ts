import { useEffect, useState } from "react";
import type { EphemerisPayload } from "../ephemeris/types";

export type EphemerisView = EphemerisPayload & {
  loading: boolean;
  error: string | null;
};

const EMPTY: EphemerisView = {
  source: "fallback",
  epoch: new Date(0).toISOString(),
  validUntil: new Date(0).toISOString(),
  bodies: {
    sun: { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 },
    earth: { x: 1, y: 0, z: 0, vx: 0, vy: 0, vz: 0 },
  },
  earthSunDistanceAu: 1,
  loading: true,
  error: null,
};

export function useEphemeris(pollMs = 60_000): EphemerisView {
  const [data, setData] = useState<EphemerisView>(EMPTY);

  useEffect(() => {
    let cancelled = false;

    const load = () => {
      fetch("/api/ephemeris")
        .then((r) => {
          if (!r.ok) throw new Error("ephemeris");
          return r.json() as Promise<EphemerisPayload>;
        })
        .then((payload) => {
          if (cancelled) return;
          setData({ ...payload, loading: false, error: null });
        })
        .catch(() => {
          if (cancelled) return;
          setData((prev) => ({
            ...prev,
            loading: false,
            error: "ephemeris degraded",
          }));
        });
    };

    load();
    const id = window.setInterval(load, pollMs);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [pollMs]);

  return data;
}