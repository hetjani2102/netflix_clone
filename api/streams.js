import { resolveHealthyStreams } from "../server/services/streamHealth.js";

/**
 * Vercel Serverless Function for dynamic stream server health checks (/api/streams).
 */
export default async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { id, type = "movie", season = "1", episode = "1", mobile = "0" } = req.query || {};
  if (!id) {
    return res.status(400).json({ error: "Missing required query parameter: id" });
  }

  try {
    const result = await resolveHealthyStreams({ id, type, season, episode, mobile });
    res.setHeader("Cache-Control", "s-maxage=120, stale-while-revalidate=300");
    return res.status(200).json(result);
  } catch (err) {
    console.error("Vercel stream health error:", err);
    return res.status(500).json({ error: "Failed to check stream servers" });
  }
}
