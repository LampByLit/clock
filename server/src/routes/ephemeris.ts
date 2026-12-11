import { Router } from "express";
import { getEphemeris } from "../ephemeris/service.js";

const router = Router();

router.get("/", async (_req, res) => {
  try {
    const data = await getEphemeris();
    res.setHeader("Cache-Control", "public, max-age=30");
    res.json(data);
  } catch {
    res.status(502).json({ error: "ephemeris unavailable" });
  }
});

export { router as ephemerisRouter };