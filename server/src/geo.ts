import type { Request, Response } from "express";
import type geoip from "geoip-lite";
import type { find as FindTimezone } from "geo-tz";

export type GeoPayload = {
  timezone: string;
  timeZoneAbbrev: string;
  country: string | null;
  city: string | null;
  region: string | null;
  latitude: number | null;
  longitude: number | null;
  source: "geoip" | "fallback";
};

const FALLBACK_TZ = "UTC";

function clientIp(req: Request): string {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string") {
    return forwarded.split(",")[0]?.trim() || req.socket.remoteAddress || "";
  }
  if (Array.isArray(forwarded) && forwarded[0]) {
    return forwarded[0].split(",")[0]?.trim() || "";
  }
  return req.socket.remoteAddress?.replace(/^::ffff:/, "") || "";
}

function abbrevForZone(timeZone: string, date: Date): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    timeZoneName: "short",
  }).formatToParts(date);
  return parts.find((p) => p.type === "timeZoneName")?.value ?? timeZone;
}

export function createGeoHandler(
  geoipLookup: typeof geoip,
  findTimezone: typeof FindTimezone,
) {
  return (req: Request, res: Response) => {
    const override = typeof req.query.tz === "string" ? req.query.tz : null;
    if (override) {
      try {
        Intl.DateTimeFormat(undefined, { timeZone: override });
      } catch {
        res.status(400).json({ error: "Invalid timezone" });
        return;
      }
      const now = new Date();
      const payload: GeoPayload = {
        timezone: override,
        timeZoneAbbrev: abbrevForZone(override, now),
        country: null,
        city: null,
        region: null,
        latitude: null,
        longitude: null,
        source: "fallback",
      };
      res.setHeader("Cache-Control", "private, max-age=86400");
      res.json(payload);
      return;
    }

    const ip = clientIp(req);
    const lookup = ip && ip !== "::1" && ip !== "127.0.0.1" ? geoipLookup.lookup(ip) : null;

    let timezone = FALLBACK_TZ;
    let latitude: number | null = null;
    let longitude: number | null = null;
    let country: string | null = null;
    let city: string | null = null;
    let region: string | null = null;
    let source: GeoPayload["source"] = "fallback";

    if (lookup?.ll) {
      latitude = lookup.ll[0];
      longitude = lookup.ll[1];
      country = lookup.country ?? null;
      city = lookup.city?.trim() ? lookup.city : null;
      region = lookup.region?.trim() ? lookup.region : null;
      const zones = findTimezone(latitude, longitude);
      if (zones[0]) {
        timezone = zones[0];
        source = "geoip";
      }
    }

    const now = new Date();
    const payload: GeoPayload = {
      timezone,
      timeZoneAbbrev: abbrevForZone(timezone, now),
      country,
      city,
      region,
      latitude,
      longitude,
      source,
    };

    res.setHeader("Cache-Control", "private, max-age=86400");
    res.json(payload);
  };
}