import express from "express";
import axios from "axios";
import https from "https";

const router = express.Router();
const TMDB_BASE_URL = "https://api.themoviedb.org/3";
const CACHE_TTL_MS = 5 * 60 * 1000;
const cache = new Map();

const tmdbAgent = new https.Agent({
  keepAlive: false,
  family: 4,
});

async function fetchTmdbWithRetry(url, retries = 3) {
  try {
    return await axios.get(url, {
      timeout: 10000,
      httpsAgent: tmdbAgent,
    });
  } catch (err) {
    const transient =
      err.code === "ECONNRESET" ||
      err.code === "ETIMEDOUT" ||
      err.code === "ECONNABORTED";
    if (transient && retries > 0) {
      await new Promise((r) => setTimeout(r, 250));
      return fetchTmdbWithRetry(url, retries - 1);
    }
    throw err;
  }
}

router.use(async (req, res) => {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.TMDB_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "TMDB_API_KEY is not configured on the server" });
  }

  try {
    const incomingUrl = new URL(req.url, "http://localhost");
    incomingUrl.searchParams.set("api_key", apiKey);

    const targetUrl = `${TMDB_BASE_URL}${incomingUrl.pathname}${incomingUrl.search}`;
    const cached = cache.get(targetUrl);
    if (cached && cached.expiresAt > Date.now()) {
      return res.json(cached.data);
    }

    const response = await fetchTmdbWithRetry(targetUrl, 3);
    cache.set(targetUrl, {
      data: response.data,
      expiresAt: Date.now() + CACHE_TTL_MS,
    });

    return res.json(response.data);
  } catch (err) {
    const status = err.response?.status || 502;
    const message = err.response?.data || { error: "Failed to fetch from TMDB" };
    return res.status(status).json(message);
  }
});

export default router;
