export type Vec3 = { x: number; y: number; z: number };

export type BodyState = Vec3 & {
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

export const BODY_COMMANDS: Record<string, string> = {
  mercury: "199",
  venus: "299",
  earth: "399",
  mars: "499",
  jupiter: "599",
  saturn: "699",
  moon: "301",
};

export const KM_PER_AU = 149_597_870.7;