import { Router } from "express";
import { resolveArticleUrl } from "../dial-events/articleUrl.js";

const router = Router();

router.get("/go", async (req, res) => {
  const uuid = typeof req.query.uuid === "string" ? req.query.uuid.trim() : "";
  if (!uuid) {
    res.status(400).json({ error: "uuid required" });
    return;
  }

  try {
    const url = await resolveArticleUrl(uuid);
    if (!url) {
      res.status(404).json({ error: "article link unavailable" });
      return;
    }
    res.redirect(302, url);
  } catch {
    res.status(502).json({ error: "article link unavailable" });
  }
});

export { router as newsRouter };