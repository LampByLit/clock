import { Router } from "express";

const router = Router();
const BASE = "https://api.freeastroapi.com/api/v1/moon/phase";

type CacheEntry = { key: string; expires: number; body: MoonPhasePayload };
let cache: CacheEntry | null = null;

export type MoonPhasePayload = {
  timestamp: string;
  phase: { name: string; illumination: number };
  moonVisualSvg: string | null;
};

function apiKey(): string | null {
  const key = process.env.FREEASTRO_API_KEY?.trim();
  return key || null;
}

function cacheKey(
  date: string,
  lat: string | undefined,
  lon: string | undefined,
  tz: string | undefined,
): string {
  return `${date}|${lat ?? ""}|${lon ?? ""}|${tz ?? ""}`;
}

router.get("/phase", async (req, res) => {
  const key = apiKey();
  if (!key) {
    res.status(503).json({ error: "FREEASTRO_API_KEY not configured" });
    return;
  }

  const date =
    typeof req.query.date === "string" && req.query.date ? req.query.date : "now";
  const lat = typeof req.query.lat === "string" ? req.query.lat : undefined;
  const lon = typeof req.query.lon === "string" ? req.query.lon : undefined;
  const tz = typeof req.query.tz === "string" ? req.query.tz : undefined;

  const ck = cacheKey(date, lat, lon, tz);
  const now = Date.now();
  if (cache && cache.expires > now && cache.key === ck) {
    res.setHeader("Cache-Control", "public, max-age=300");
    res.json(cache.body);
    return;
  }

  const qs = new URLSearchParams({
    date,
    include_visuals: "true",
    style_moon_color: "#e8edf2",
    style_shadow_color: "#141820",
  });
  if (lat) qs.set("lat", lat);
  if (lon) qs.set("lon", lon);
  if (tz) qs.set("tz_str", tz);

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
      timestamp: data.timestamp ?? new Date().toISOString(),
      phase: {
        name: data.phase?.name ?? "—",
        illumination: Number(data.phase?.illumination ?? 0) * 100,
      },
      moonVisualSvg: data.moon_visual?.svg ?? null,
    };

    cache = { key: ck, expires: now + 15 * 60_000, body };

    res.setHeader("Cache-Control", "public, max-age=300");
    res.json(body);
  } catch {
    res.status(502).json({ error: "FreeAstro moon phase unreachable" });
  }
});

export { router as moonRouter };