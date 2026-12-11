import { Router } from "express";

const router = Router();
const NASA_BASE = "https://api.nasa.gov";

function apiKey(): string {
  return process.env.NASA_API_KEY?.trim() || "DEMO_KEY";
}

router.get("/apod", async (req, res) => {
  const date = typeof req.query.date === "string" ? req.query.date : undefined;
  const qs = new URLSearchParams({ api_key: apiKey() });
  if (date) qs.set("date", date);
  try {
    const r = await fetch(`${NASA_BASE}/planetary/apod?${qs}`);
    const data = await r.json();
    res.status(r.status).json(data);
  } catch {
    res.status(502).json({ error: "NASA APOD unreachable" });
  }
});

router.get("/donki/cme", async (req, res) => {
  const startDate = typeof req.query.startDate === "string" ? req.query.startDate : "";
  const endDate = typeof req.query.endDate === "string" ? req.query.endDate : "";
  const qs = new URLSearchParams({ api_key: apiKey() });
  if (startDate) qs.set("startDate", startDate);
  if (endDate) qs.set("endDate", endDate);
  try {
    const r = await fetch(`${NASA_BASE}/DONKI/CME?${qs}`);
    const data = await r.json();
    res.status(r.status).json(data);
  } catch {
    res.status(502).json({ error: "NASA DONKI unreachable" });
  }
});

router.get("/neo/feed", async (req, res) => {
  const start_date = typeof req.query.start_date === "string" ? req.query.start_date : "";
  const end_date = typeof req.query.end_date === "string" ? req.query.end_date : "";
  const qs = new URLSearchParams({ api_key: apiKey() });
  if (start_date) qs.set("start_date", start_date);
  if (end_date) qs.set("end_date", end_date);
  try {
    const r = await fetch(`${NASA_BASE}/neo/rest/v1/feed?${qs}`);
    const data = await r.json();
    res.status(r.status).json(data);
  } catch {
    res.status(502).json({ error: "NASA NeoWs unreachable" });
  }
});

export { router as nasaRouter };