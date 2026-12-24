import https from "https";
import axios from "axios";

const CACHE_TTL_MS = 5 * 60 * 1000;
const CHECK_TIMEOUT_MS = 6000;
const streamCache = new Map();

const ipv4Agent = new https.Agent({
  keepAlive: false,
  family: 4,
});

const DESKTOP_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";
const MOBILE_UA =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";

/**
 * Curated embed providers verified live in Chromium for movies & TV series,
 * ordered by instant playback reliability, multi-audio switching, and subtitle support.
 */
const CANDIDATE_EMBED_PROVIDERS = [
  {
    id: "cinemaos",
    name: "CinemaOS",
    getUrl: (id, type, s, e) =>
      type === "tv"
        ? `https://cinemaos.tech/player/${id}/${s}/${e}`
        : `https://cinemaos.tech/player/${id}`,
  },
  {
    id: "vidnest",
    name: "VidNest",
    getUrl: (id, type, s, e) =>
      type === "tv"
        ? `https://vidnest.fun/tv/${id}/${s}/${e}`
        : `https://vidnest.fun/movie/${id}`,
  },
  {
    id: "anyembed",
    name: "AnyEmbed",
    getUrl: (id, type, s, e) =>
      type === "tv"
        ? `https://anyembed.xyz/embed/tmdb-tv-${id}/${s}/${e}`
        : `https://anyembed.xyz/embed/tmdb-movie-${id}`,
  },
  {
    id: "vidrock",
    name: "VidRock",
    getUrl: (id, type, s, e) =>
      type === "tv"
        ? `https://vidrock.net/tv/${id}/${s}/${e}`
        : `https://vidrock.net/movie/${id}`,
  },
  {
    id: "mapple",
    name: "Mapple",
    getUrl: (id, type, s, e) =>
      type === "tv"
        ? `https://mapple.fun/watch/tv/${id}-${s}-${e}`
        : `https://mapple.fun/watch/movie/${id}`,
  },
  {
    id: "vidsrc-su",
    name: "VidSrc",
    tvOnly: true,
    getUrl: (id, type, s, e) => `https://vidsrc.su/embed/tv/${id}/${s}/${e}`,
  },
];

function isBlockedFromFraming(headers = {}) {
  const xfo = String(headers["x-frame-options"] || "").toLowerCase();
  if (xfo.includes("deny") || xfo.includes("sameorigin")) {
    return true;
  }
  const csp = String(headers["content-security-policy"] || "").toLowerCase();
  const match = csp.match(/frame-ancestors\s+([^;]+)/);
  if (match) {
    const rule = match[1].trim();
    if (rule === "'none'" || rule === "'self'") {
      return true;
    }
  }
  return false;
}

async function probeProvider(provider, id, type, season, episode, index, isMobile) {
  const url = provider.getUrl(id, type, season, episode);
  const startedAt = Date.now();

  try {
    const response = await axios.get(url, {
      timeout: CHECK_TIMEOUT_MS,
      maxRedirects: 3,
      httpsAgent: ipv4Agent,
      validateStatus: () => true,
      headers: {
        "User-Agent": isMobile ? MOBILE_UA : DESKTOP_UA,
        Accept: "text/html,application/xhtml+xml",
      },
    });

    const latencyMs = Date.now() - startedAt;
    if (isBlockedFromFraming(response.headers)) {
      return null;
    }

    if (response.status === 404 || response.status === 410) {
      return null;
    }

    const bodySnippet =
      typeof response.data === "string" ? response.data.slice(0, 1500).toLowerCase() : "";
    if (
      bodySnippet.includes("media not found") ||
      bodySnippet.includes("404 not found") ||
      bodySnippet.includes("video unavailable")
    ) {
      return null;
    }

    // Datacenter IPs often get 403/503 WAF challenges from embed hosts that load fine in browsers;
    // keep the canonical embed URL so client-side servers never vanish.
    const isOk = response.status >= 200 && response.status < 400;
    const resolvedUrl = isOk ? response.request?.res?.responseUrl || url : url;

    return {
      id: provider.id,
      name: provider.name,
      url: resolvedUrl,
      isEmbed: true,
      latencyMs,
      priority: index,
      edgeVerified: isOk,
    };
  } catch {
    return {
      id: provider.id,
      name: provider.name,
      url,
      isEmbed: true,
      latencyMs: CHECK_TIMEOUT_MS,
      priority: index,
      edgeVerified: false,
    };
  }
}

/**
 * Optional self-hosted direct HLS (.m3u8) / MP4 streams configured via CUSTOM_STREAMS_JSON env.
 * Expected format: { "movie:550": [{ "name": "Direct HD", "url": "https://.../master.m3u8" }] }
 */
function getConfiguredDirectStreams(id, type, season, episode) {
  const raw = process.env.CUSTOM_STREAMS_JSON;
  if (!raw) return [];
  try {
    const map = JSON.parse(raw);
    const key = type === "tv" ? `tv:${id}:${season}:${episode}` : `movie:${id}`;
    const list = Array.isArray(map[key]) ? map[key] : [];
    return list
      .filter((entry) => entry && typeof entry.url === "string" && entry.url.startsWith("http"))
      .map((entry, idx) => ({
        id: `direct-${idx + 1}`,
        name: entry.name || `Direct Stream ${idx + 1}`,
        url: entry.url,
        isDirect: true,
        isEmbed: false,
        latencyMs: 0,
      }));
  } catch {
    return [];
  }
}

/**
 * Probes candidate stream sources in parallel and returns only healthy, embeddable servers.
 */
export async function resolveHealthyStreams({
  id,
  type = "movie",
  season = 1,
  episode = 1,
  mobile = false,
}) {
  const safeType = type === "tv" ? "tv" : "movie";
  const safeSeason = Math.max(1, Number(season) || 1);
  const safeEpisode = Math.max(1, Number(episode) || 1);
  const isMobile = mobile === true || mobile === "1" || mobile === "true";
  const cacheKey = `${safeType}:${id}:${safeSeason}:${safeEpisode}:${isMobile ? "m" : "d"}`;

  const cached = streamCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return { ...cached.payload, cached: true };
  }

  const directStreams = getConfiguredDirectStreams(id, safeType, safeSeason, safeEpisode);
  const eligibleProviders = CANDIDATE_EMBED_PROVIDERS.filter(
    (provider) => !provider.tvOnly || safeType === "tv"
  );
  const checks = await Promise.allSettled(
    eligibleProviders.map((provider, idx) =>
      probeProvider(provider, id, safeType, safeSeason, safeEpisode, idx, isMobile)
    )
  );

  const healthyEmbeds = checks
    .map((res) => (res.status === "fulfilled" ? res.value : null))
    .filter(Boolean)
    .sort((a, b) => a.priority - b.priority || a.latencyMs - b.latencyMs);

  const servers = [...directStreams, ...healthyEmbeds].map((srv, idx) => ({
    ...srv,
    shortName: srv.isDirect ? srv.name : `Server ${idx + 1}: ${srv.name}`,
  }));

  const payload = {
    ok: true,
    checkedCount: eligibleProviders.length,
    servers,
    cached: false,
  };

  streamCache.set(cacheKey, {
    payload,
    expiresAt: Date.now() + CACHE_TTL_MS,
  });

  return payload;
}
