import express from "express";
import { resolveHealthyStreams } from "../services/streamHealth.js";

const router = express.Router();

router.get("/", async (req, res) => {
  const { id, type = "movie", season = "1", episode = "1", mobile = "0" } = req.query;
  if (!id) {
    return res.status(400).json({ error: "Missing required query parameter: id" });
  }

  try {
    const result = await resolveHealthyStreams({ id, type, season, episode, mobile });
    return res.json(result);
  } catch (err) {
    console.error("Stream health check error:", err);
    return res.status(500).json({ error: "Failed to check stream servers" });
  }
});

export default router;
