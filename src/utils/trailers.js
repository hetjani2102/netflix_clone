// Helper to select and rank Official Trailers (excluding Shorts, Clips, Featurettes, and TV Spots)

const EXCLUDED_NAME_PATTERNS = [
  /#shorts?/i,
  /\bshorts?\b/i,
  /\btv spot\b/i,
  /\bspot\b/i,
  /\breact(s|ing|ion)?\b/i,
  /\brecreation\b/i,
  /\blego\b/i,
  /\bcountdown\b/i,
  /\btickets\b/i,
  /\bsneak peek\b/i,
  /\bbehind the scenes\b/i,
  /\bfeaturette\b/i,
  /\binterview\b/i,
  /\bpromo\b/i,
  /\bclip\b/i,
];

function isExcludedName(name = "") {
  return EXCLUDED_NAME_PATTERNS.some((re) => re.test(name));
}

function scoreTrailerVideo(video) {
  const name = (video?.name || "").toLowerCase();
  let score = 0;

  if (video.type === "Trailer") score += 1000;
  else if (video.type === "Teaser") score += 200;

  if (video.official === true) score += 400;
  if (video.iso_639_1 === "en") score += 80;

  if (name === "official trailer" || name.includes("official trailer")) score += 300;
  else if (name.includes("main trailer") || name.includes("theatrical trailer")) score += 220;
  else if (name.includes("final trailer")) score += 180;
  else if (name.includes("official teaser trailer") || name.includes("teaser trailer")) score += 140;
  else if (name.includes("official teaser")) score += 90;
  else if (name.includes("trailer")) score += 60;

  if (isExcludedName(name)) score -= 500;

  if (video.size >= 2160) score += 30;
  else if (video.size >= 1080) score += 20;
  else if (video.size >= 720) score += 10;

  return score;
}

/**
 * Returns sorted list of official Trailer videos (or real Teaser trailers only if no Trailer exists).
 * Excludes Clips, Featurettes, Behind the Scenes, Bloopers, and Shorts.
 */
export function getOfficialTrailers(rawVideos = []) {
  const youtubeOnly = (rawVideos || []).filter(
    (v) => v && v.site === "YouTube" && v.key
  );

  // Primary pool: actual "Trailer" type videos without short/promo noise
  const cleanTrailers = youtubeOnly.filter(
    (v) => v.type === "Trailer" && !isExcludedName(v.name)
  );
  if (cleanTrailers.length > 0) {
    return [...cleanTrailers].sort((a, b) => scoreTrailerVideo(b) - scoreTrailerVideo(a));
  }

  // Secondary pool: any "Trailer" type (e.g. if title has a benign keyword)
  const anyTrailers = youtubeOnly.filter((v) => v.type === "Trailer");
  if (anyTrailers.length > 0) {
    return [...anyTrailers].sort((a, b) => scoreTrailerVideo(b) - scoreTrailerVideo(a));
  }

  // Fallback only to official Teaser trailers (never Clips/Featurettes/Shorts)
  const cleanTeasers = youtubeOnly.filter(
    (v) =>
      v.type === "Teaser" &&
      !isExcludedName(v.name) &&
      (v.official === true || /teaser|trailer/i.test(v.name || ""))
  );
  return [...cleanTeasers].sort((a, b) => scoreTrailerVideo(b) - scoreTrailerVideo(a));
}

/**
 * Picks the single best Official Trailer for autoplay hero / modal / watch preview.
 */
export function pickOfficialTrailer(rawVideos = []) {
  const ranked = getOfficialTrailers(rawVideos);
  return ranked[0] || null;
}
