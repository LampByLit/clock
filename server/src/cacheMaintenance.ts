import fs from "node:fs/promises";
import path from "node:path";
import { dialEventsCacheDir } from "./dial-events/cache.js";
import { moonCacheDir } from "./moon/diskCache.js";

const MOON_KEEP_DAYS = 21;

function utcYear(): number {
  return new Date().getUTCFullYear();
}

async function removeFile(file: string): Promise<void> {
  try {
    await fs.unlink(file);
  } catch {
    /* ignore */
  }
}

async function pruneYearJsonDir(
  dir: string,
  keepMin: number,
  keepMax: number,
): Promise<void> {
  let entries: string[];
  try {
    entries = await fs.readdir(dir);
  } catch {
    return;
  }
  for (const name of entries) {
    if (!name.endsWith(".json")) continue;
    const year = Number.parseInt(name.replace(/\.json$/, ""), 10);
    if (!Number.isFinite(year)) continue;
    if (year < keepMin || year > keepMax) {
      await removeFile(path.join(dir, name));
    }
  }
}

async function pruneDialEventsDisk(): Promise<void> {
  const root = dialEventsCacheDir();
  const y = utcYear();

  await pruneYearJsonDir(path.join(root, "astro"), y - 1, y + 1);

  let countries: string[];
  try {
    countries = await fs.readdir(path.join(root, "holidays"));
  } catch {
    return;
  }
  for (const cc of countries) {
    await pruneYearJsonDir(path.join(root, "holidays", cc), y - 1, y + 1);
  }
}

function calendarDaysAgo(days: number): string {
  const d = new Date(Date.now() - days * 86_400_000);
  return d.toISOString().slice(0, 10);
}

async function pruneMoonDisk(): Promise<void> {
  const dir = moonCacheDir();
  const oldest = calendarDaysAgo(MOON_KEEP_DAYS);
  let files: string[];
  try {
    files = await fs.readdir(dir);
  } catch {
    return;
  }
  for (const name of files) {
    if (!name.endsWith(".json")) continue;
    const file = path.join(dir, name);
    try {
      const raw = await fs.readFile(file, "utf8");
      const entry = JSON.parse(raw) as { localDate?: string };
      if (entry.localDate && entry.localDate < oldest) {
        await removeFile(file);
      }
    } catch {
      await removeFile(file);
    }
  }
}

export async function pruneAllDiskCaches(): Promise<void> {
  await Promise.all([pruneDialEventsDisk(), pruneMoonDisk()]);
}