import type { BodyState } from "./types";

const AU_KM = 149_597_870.7;

export const RADIUS_AU: Record<string, number> = {
  sun: 696_340 / AU_KM,
  mercury: 2_439.7 / AU_KM,
  venus: 6_051.8 / AU_KM,
  earth: 6_371 / AU_KM,
  moon: 1_737.4 / AU_KM,
  mars: 3_389.5 / AU_KM,
  jupiter: 69_911 / AU_KM,
  saturn: 58_232 / AU_KM,
};

/** Ecliptic J2000 (X,Y in plane, Z north) → Three.js Y-up */
export function eclipticToThree(x: number, y: number, z: number) {
  return { x, y: z, z: -y };
}

export function extrapolate(state: BodyState, dtSeconds: number) {
  return {
    x: state.x + state.vx * dtSeconds,
    y: state.y + state.vy * dtSeconds,
    z: state.z + state.vz * dtSeconds,
  };
}

export function distanceAu(a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = a.z - b.z;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}