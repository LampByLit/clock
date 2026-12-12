import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import geoip from "geoip-lite";
import { find as findTimezone } from "geo-tz";
import { ephemerisRouter } from "./routes/ephemeris.js";
import { moonRouter } from "./routes/moon.js";
import { nasaRouter } from "./routes/nasa.js";
import { dialEventsRouter } from "./routes/dialEvents.js";
import { newsRouter } from "./routes/news.js";
import { createGeoHandler } from "./geo.js";
import { warmEphemeris } from "./ephemeris/service.js";
import { pruneAllDiskCaches } from "./cacheMaintenance.js";
import { ingestWorldHeadlines } from "./dial-events/news.js";

const NEWS_REFRESH_MS = 2 * 60 * 60 * 1000;
const DISK_PRUNE_MS = 24 * 60 * 60 * 1000;

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const clientDist = path.resolve(__dirname, "../../client/dist");

const app = express();
const port = Number(process.env.PORT) || 3000;

app.set("trust proxy", true);
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, app: "orbital-clock", hud: "chrono" });
});

app.get("/api/geo", createGeoHandler(geoip, findTimezone));

app.use("/api/ephemeris", ephemerisRouter);
app.use("/api/moon", moonRouter);
app.use("/api/nasa", nasaRouter);
app.use("/api/dial-events", dialEventsRouter);
app.use("/api/news", newsRouter);

app.use(express.static(clientDist));

app.get("*", (_req, res) => {
  res.sendFile(path.join(clientDist, "index.html"), (err) => {
    if (err) res.status(404).json({ error: "not found" });
  });
});

app.listen(port, () => {
  console.log(`clock listening on ${port}`);
  warmEphemeris();
  void pruneAllDiskCaches();
  void ingestWorldHeadlines(false);
  setInterval(() => void ingestWorldHeadlines(false), NEWS_REFRESH_MS);
  setInterval(() => void pruneAllDiskCaches(), DISK_PRUNE_MS);
});