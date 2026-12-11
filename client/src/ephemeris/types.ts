export type BodyState = {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
};

export type EphemerisPayload = {
  source: "horizons" | "fallback";
  epoch: string;
  validUntil: string;
  bodies: Record<string, BodyState>;
  earthSunDistanceAu: number;
};

export type BodyId =
  | "sun"
  | "mercury"
  | "venus"
  | "earth"
  | "mars"
  | "jupiter"
  | "saturn"
  | "moon";

export const INNER_BODIES: BodyId[] = [
  "sun",
  "mercury",
  "venus",
  "earth",
  "moon",
  "mars",
];

export const OUTER_BODIES: BodyId[] = ["jupiter", "saturn"];