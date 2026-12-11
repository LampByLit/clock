import fs from "node:fs";
import path from "node:path";

export function dialEventsCacheDir(): string {
  const fromEnv = process.env.DIAL_EVENTS_CACHE_DIR?.trim();
  if (fromEnv) return fromEnv;
  if (fs.existsSync("/data")) return path.join("/data", "dial-events");
  return path.join(process.cwd(), ".dial-events-cache");
}