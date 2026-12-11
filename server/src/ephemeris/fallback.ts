import * as Astronomy from "astronomy-engine";
import type { BodyState, EphemerisPayload } from "./types.js";
import { BODY_COMMANDS } from "./types.js";

const BODY_MAP: Record<string, Astronomy.Body> = {
  mercury: Astronomy.Body.Mercury,
  venus: Astronomy.Body.Venus,
  earth: Astronomy.Body.Earth,
  mars: Astronomy.Body.Mars,
  jupiter: Astronomy.Body.Jupiter,
  saturn: Astronomy.Body.Saturn,
  moon: Astronomy.Body.Moon,
};

function helioState(body: Astronomy.Body, time: Astronomy.AstroTime): BodyState {
  const vec = Astronomy.HelioVector(body, time);
  const delta = 60; // seconds
  const t2 = time.AddDays(delta / 86_400);
  const vec2 = Astronomy.HelioVector(body, t2);
  return {
    x: vec.x,
    y: vec.y,
    z: vec.z,
    vx: (vec2.x - vec.x) / delta,
    vy: (vec2.y - vec.y) / delta,
    vz: (vec2.z - vec.z) / delta,
  };
}

export function buildFallbackEphemeris(now: Date): EphemerisPayload {
  const time = Astronomy.MakeTime(now);
  const bodies: Record<string, BodyState> = {
    sun: { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 },
  };

  for (const id of Object.keys(BODY_COMMANDS)) {
    const body = BODY_MAP[id];
    if (body) bodies[id] = helioState(body, time);
  }

  const earth = bodies.earth!;
  const earthSunDistanceAu = Math.sqrt(earth.x ** 2 + earth.y ** 2 + earth.z ** 2);

  const validUntil = new Date(now.getTime() + 60_000).toISOString();

  return {
    source: "fallback",
    epoch: now.toISOString(),
    validUntil,
    bodies,
    earthSunDistanceAu,
  };
}