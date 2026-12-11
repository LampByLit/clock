import { Router } from "express";
import {
  buildDayCacheKey,
  localCalendarDate,
  readMoonDiskCache,
  writeMoonDiskCache,
  type MoonPhasePayload,
} from "../moon/diskCache.js";

const router = Router();
const BASE = "https://api.freeastroapi.com/api/v1/moon/phase";

type MemoryEntry = { key: string; localDate: string; body: MoonPhasePayload };
let memory: MemoryEntry | null = null;

export type { MoonPhasePayload };

function apiKey(): string | null {
  const key = process.env.FREEASTRO_API_KEY?.trim();
  return key || null;
}

function requestTime(dateParam: string): Date {
  if (!dateParam || dateParam === "now") return new Date();
  const d = new Date(dateParam);
  return Number.isNaN(d.getTime()) ? new Date() : d;
}

router.get("/phase", async (req, res) => {
  const key = apiKey();
  if (!key) {
    res.status(503).json({ error: "FREEASTRO_API_KEY not configured" });
    return;
  }

  const dateParam =
    typeof req.query.date === "string" && req.query.date ? req.query.date : "now";
  const lat = typeof req.query.lat === "string" ? req.query.lat : undefined;
  const lon = typeof req.query.lon === "string" ? req.query.lon : undefined;
  const tz =
    typeof req.query.tz === "string" && req.query.tz ? req.query.tz : "UTC";

  const when = requestTime(dateParam);
  const localDate = localCalendarDate(when, tz);
  const dayKey = buildDayCacheKey(localDate, lat, lon, tz);

  if (memory && memory.key === dayKey && memory.localDate === localDate) {
    res.setHeader("Cache-Control", "public, max-age=3600");
    res.json(memory.body);
    return;
  }

  const fromDisk = await readMoonDiskCache(dayKey, localDate);
  if (fromDisk) {
    memory = { key: dayKey, localDate, body: fromDisk };
    res.setHeader("Cache-Control", "public, max-age=3600");
    res.json(fromDisk);
    return;
  }

  const qs = new URLSearchParams({
    date: when.toISOString(),
    include_visuals: "true",
    style_moon_color: "#e8edf2",
    style_shadow_color: "#000000",
  });
  if (lat) qs.set("lat", lat);
  if (lon) qs.set("lon", lon);
  qs.set("tz_str", tz);

  try {
    const r = await fetch(`${BASE}?${qs}`, {
      headers: { "x-api-key": key },
    });
    const data = (await r.json()) as {
      timestamp?: string;
      phase?: { name?: string; illumination?: number };
      moon_visual?: { svg?: string };
    };
    if (!r.ok) {
      res.status(r.status).json(data);
      return;
    }

    const body: MoonPhasePayload = {
      timestamp: data.timestamp ?? when.toISOString(),
      phase: {
        name: data.phase?.name ?? "—",
        illumination: Number(data.phase?.illumination ?? 0) * 100,
      },
      moonVisualSvg: data.moon_visual?.svg ?? null,
    };

    memory = { key: dayKey, localDate, body };
    try {
      await writeMoonDiskCache(dayKey, localDate, body);
    } catch (err) {
      console.warn("moon disk cache write failed:", err);
    }

    res.setHeader("Cache-Control", "public, max-age=3600");
    res.json(body);
  } catch {
    res.status(502).json({ error: "FreeAstro moon phase unreachable" });
  }
});

export { router as moonRouter };