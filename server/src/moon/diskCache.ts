import fs from "node:fs";
import fsPromises from "node:fs/promises";
import path from "node:path";
export type MoonPhasePayload = {
  timestamp: string;
  phase: { name: string; illumination: number };
  moonVisualSvg: string | null;
};

export type StoredMoonEntry = {
  localDate: string;
  cacheKey: string;
  fetchedAt: string;
  body: MoonPhasePayload;
};

export function moonCacheDir(): string {
  const fromEnv = process.env.MOON_CACHE_DIR?.trim();
  if (fromEnv) return fromEnv;
  if (fs.existsSync("/data")) return path.join("/data", "moon");
  return path.join(process.cwd(), ".moon-cache");
}

/** Bump when moon visual params change so stale SVGs are not reused. */
const CACHE_FILE_VERSION = 2;

function fileForKey(cacheKey: string): string {
  const safe = Buffer.from(cacheKey, "utf8").toString("base64url");
  return path.join(moonCacheDir(), `v${CACHE_FILE_VERSION}-${safe}.json`);
}

export function localCalendarDate(when: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(when);
}

export function buildDayCacheKey(
  localDate: string,
  lat: string | undefined,
  lon: string | undefined,
  tz: string | undefined,
): string {
  const latKey = lat ? Number(lat).toFixed(1) : "—";
  const lonKey = lon ? Number(lon).toFixed(1) : "—";
  return `${localDate}|${latKey}|${lonKey}|${tz ?? "UTC"}`;
}

export async function readMoonDiskCache(
  cacheKey: string,
  localDate: string,
): Promise<MoonPhasePayload | null> {
  try {
    const raw = await fsPromises.readFile(fileForKey(cacheKey), "utf8");
    const entry = JSON.parse(raw) as StoredMoonEntry;
    if (entry.localDate !== localDate || entry.cacheKey !== cacheKey) return null;
    return entry.body;
  } catch {
    return null;
  }
}

export async function writeMoonDiskCache(
  cacheKey: string,
  localDate: string,
  body: MoonPhasePayload,
): Promise<void> {
  const dir = moonCacheDir();
  await fsPromises.mkdir(dir, { recursive: true });
  const entry: StoredMoonEntry = {
    localDate,
    cacheKey,
    fetchedAt: new Date().toISOString(),
    body,
  };
  await fsPromises.writeFile(fileForKey(cacheKey), JSON.stringify(entry), "utf8");
}