import { Router } from "express";
import { getDialEvents } from "../dial-events/service.js";

const router = Router();

router.get("/", async (req, res) => {
  const tz =
    typeof req.query.tz === "string" && req.query.tz
      ? req.query.tz
      : "UTC";
  const country =
    typeof req.query.country === "string" ? req.query.country : null;

  try {
    Intl.DateTimeFormat(undefined, { timeZone: tz });
  } catch {
    res.status(400).json({ error: "Invalid timezone" });
    return;
  }

  try {
    const payload = await getDialEvents(tz, country);
    res.setHeader("Cache-Control", "private, max-age=120");
    res.json(payload);
  } catch {
    res.status(502).json({ error: "dial events unavailable" });
  }
});

export { router as dialEventsRouter };