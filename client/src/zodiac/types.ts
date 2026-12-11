export const TROPICAL_SIGN_IDS = [
  "capricorn",
  "aquarius",
  "pisces",
  "aries",
  "taurus",
  "gemini",
  "cancer",
  "leo",
  "virgo",
  "libra",
  "scorpio",
  "sagittarius",
] as const;

export type TropicalSignId = (typeof TROPICAL_SIGN_IDS)[number];