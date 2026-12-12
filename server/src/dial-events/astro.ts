import fs from "node:fs/promises";
import path from "node:path";
import * as Astronomy from "astronomy-engine";
import { dialEventsCacheDir } from "./cache.js";

export type AstroRow = { at: string; title: string };

const ASTRO_CACHE_VERSION = 3;

const MOON_PHASE_TITLE: Partial<Record<number, string>> = {
  0: "New Moon",
  2: "Full Moon",
};

function cachePath(year: number): string {
  return path.join(dialEventsCacheDir(), "astro", `${year}.json`);
}

function buildAstroRows(year: number): AstroRow[] {
  const rows: AstroRow[] = [];
  const seasons = Astronomy.Seasons(year);
  const seasonEvents: { t: Astronomy.AstroTime; title: string }[] = [
    { t: seasons.mar_equinox, title: "March equinox" },
    { t: seasons.jun_solstice, title: "June solstice" },
    { t: seasons.sep_equinox, title: "September equinox" },
    { t: seasons.dec_solstice, title: "December solstice" },
  ];
  for (const ev of seasonEvents) {
    rows.push({ at: ev.t.date.toISOString(), title: ev.title });
  }

  const start = new Date(Date.UTC(year, 0, 1, 0, 0, 0));
  let mq = Astronomy.SearchMoonQuarter(start);
  const stop = new Date(Date.UTC(year + 1, 0, 15, 0, 0, 0));
  while (mq.time.date < stop) {
    if (mq.time.date.getUTCFullYear() === year) {
      const title = MOON_PHASE_TITLE[mq.quarter];
      if (title) {
        rows.push({ at: mq.time.date.toISOString(), title });
      }
    }
    mq = Astronomy.NextMoonQuarter(mq);
  }

  try {
    const opp = Astronomy.SearchRelativeLongitude(
      Astronomy.Body.Mars,
      180,
      start,
    );
    if (opp.date.getUTCFullYear() === year) {
      rows.push({ at: opp.date.toISOString(), title: "Mars opposition" });
    }
  } catch {
    /* ignore */
  }

  try {
    const maxEl = Astronomy.SearchMaxElongation(
      Astronomy.Body.Venus,
      start,
    );
    if (maxEl.time.date.getUTCFullYear() === year) {
      rows.push({
        at: maxEl.time.date.toISOString(),
        title: `Venus max elongation (${maxEl.visibility})`,
      });
    }
  } catch {
    /* ignore */
  }

  return rows;
}

export async function getAstroEvents(year: number): Promise<AstroRow[]> {
  try {
    const raw = await fs.readFile(cachePath(year), "utf8");
    const parsed = JSON.parse(raw) as {
      version?: number;
      year: number;
      items: AstroRow[];
    };
    if (
      parsed.year === year &&
      parsed.version === ASTRO_CACHE_VERSION &&
      parsed.items?.length
    ) {
      return parsed.items;
    }
  } catch {
    /* build */
  }

  const items = buildAstroRows(year);
  await fs.mkdir(path.dirname(cachePath(year)), { recursive: true });
  await fs.writeFile(
    cachePath(year),
    JSON.stringify({
      version: ASTRO_CACHE_VERSION,
      year,
      fetchedAt: new Date().toISOString(),
      items,
    }),
    "utf8",
  );
  return items;
}