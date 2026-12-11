import { fetchHorizonsBody } from "./horizons.js";
import { buildFallbackEphemeris } from "./fallback.js";
import type { EphemerisPayload } from "./types.js";
import { BODY_COMMANDS } from "./types.js";

let cache: EphemerisPayload | null = null;
let refreshPromise: Promise<void> | null = null;

async function fetchWithRetry(command: string, at: Date, attempts = 2) {
  for (let i = 0; i < attempts; i++) {
    const state = await fetchHorizonsBody(command, at);
    if (state) return state;
    await new Promise((r) => setTimeout(r, 250 * (i + 1)));
  }
  return null;
}

async function buildHorizons(now: Date): Promise<EphemerisPayload | null> {
  const entries: (readonly [string, Awaited<ReturnType<typeof fetchHorizonsBody>>])[] =
    [];
  for (const [id, command] of Object.entries(BODY_COMMANDS)) {
    const state = await fetchWithRetry(command, now);
    entries.push([id, state]);
    await new Promise((r) => setTimeout(r, 80));
  }

  if (entries.some(([, s]) => !s)) return null;

  const bodies: EphemerisPayload["bodies"] = {
    sun: { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 },
  };
  for (const [id, state] of entries) {
    if (state) bodies[id] = state;
  }

  const earth = bodies.earth!;
  const earthSunDistanceAu = Math.sqrt(earth.x ** 2 + earth.y ** 2 + earth.z ** 2);
  const validUntil = new Date(now.getTime() + 60_000).toISOString();

  return {
    source: "horizons",
    epoch: now.toISOString(),
    validUntil,
    bodies,
    earthSunDistanceAu,
  };
}

async function refreshInBackground() {
  try {
    const horizons = await buildHorizons(new Date());
    if (horizons) cache = horizons;
  } catch {
    /* keep existing cache */
  } finally {
    refreshPromise = null;
  }
}

export async function getEphemeris(): Promise<EphemerisPayload> {
  const now = new Date();
  if (cache && new Date(cache.validUntil) > now) {
    return cache;
  }

  const fallback = buildFallbackEphemeris(now);
  cache = fallback;
  if (!refreshPromise) {
    refreshPromise = refreshInBackground();
  }
  return fallback;
}

export function warmEphemeris(): void {
  void getEphemeris();
}