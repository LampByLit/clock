import fs from "node:fs/promises";
import path from "node:path";
import { dialEventsCacheDir } from "./cache.js";

export type HolidayRow = { date: string; name: string };

const STALE_MS = 30 * 24 * 60 * 60 * 1000;

function cachePath(country: string, year: number): string {
  const cc = country.toUpperCase();
  return path.join(dialEventsCacheDir(), "holidays", cc, `${year}.json`);
}

async function readDisk(
  country: string,
  year: number,
): Promise<{ fetchedAt: string; items: HolidayRow[] } | null> {
  try {
    const raw = await fs.readFile(cachePath(country, year), "utf8");
    return JSON.parse(raw) as { fetchedAt: string; items: HolidayRow[] };
  } catch {
    return null;
  }
}

async function writeDisk(
  country: string,
  year: number,
  items: HolidayRow[],
): Promise<void> {
  const file = cachePath(country, year);
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(
    file,
    JSON.stringify({ fetchedAt: new Date().toISOString(), items }),
    "utf8",
  );
}

export async function getHolidays(
  country: string,
  year: number,
): Promise<HolidayRow[]> {
  const cc = country.toUpperCase();
  if (!/^[A-Z]{2}$/.test(cc)) return [];

  const cached = await readDisk(cc, year);
  if (cached && Date.now() - new Date(cached.fetchedAt).getTime() < STALE_MS) {
    return cached.items;
  }

  try {
    const r = await fetch(
      `https://date.nager.at/api/v3/PublicHolidays/${year}/${cc}`,
    );
    if (!r.ok) return cached?.items ?? [];
    const rows = (await r.json()) as {
      date: string;
      localName?: string;
      name?: string;
    }[];
    const items: HolidayRow[] = rows.map((row) => ({
      date: row.date,
      name: (row.localName || row.name || "Holiday").trim(),
    }));
    await writeDisk(cc, year, items);
    return items;
  } catch {
    return cached?.items ?? [];
  }
}