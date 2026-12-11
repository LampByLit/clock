import type { BodyState } from "./types";

export const KM_PER_AU = 149_597_870.7;
const C_KM_S = 299_792.458;

export function helioDistanceAu(b: BodyState): number {
  return Math.hypot(b.x, b.y, b.z);
}

export function speedKmS(b: BodyState): number {
  return Math.hypot(b.vx, b.vy, b.vz) * KM_PER_AU;
}

/** Positive = moving away from the Sun (AU/s → km/s). */
export function radialSpeedKmS(earth: BodyState): number {
  const r = helioDistanceAu(earth);
  if (r === 0) return 0;
  const ux = earth.x / r;
  const uy = earth.y / r;
  const uz = earth.z / r;
  return (earth.vx * ux + earth.vy * uy + earth.vz * uz) * KM_PER_AU;
}

export function separationAu(a: BodyState, b: BodyState): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

/** Sun at origin; elongation at Earth between Sun and `body`. */
export function elongationDegFromVectors(earth: BodyState, body: BodyState): number {
  const sx = -earth.x;
  const sy = -earth.y;
  const sz = -earth.z;
  const px = body.x - earth.x;
  const py = body.y - earth.y;
  const pz = body.z - earth.z;
  const sl = Math.hypot(sx, sy, sz);
  const pl = Math.hypot(px, py, pz);
  if (sl === 0 || pl === 0) return 0;
  const dot = (sx * px + sy * py + sz * pz) / (sl * pl);
  return (Math.acos(Math.min(1, Math.max(-1, dot))) * 180) / Math.PI;
}

export function lightMinutes(distanceKm: number): number {
  return distanceKm / C_KM_S / 60;
}

export function orbitLongitudeDeg(earth: BodyState): number {
  const rad = Math.atan2(earth.y, earth.x);
  let deg = (rad * 180) / Math.PI;
  if (deg < 0) deg += 360;
  return deg;
}