import { API_KEY } from "../services/requests";

export const STREAM_LANGUAGES = [
  { code: "all", label: "All Languages" },
  { code: "hi", label: "Hindi" },
  { code: "en", label: "English" },
  { code: "ta", label: "Tamil" },
  { code: "te", label: "Telugu" },
  { code: "es", label: "Spanish" },
  { code: "ko", label: "Korean" },
  { code: "ja", label: "Japanese" },
];

/**
 * Builds a TMDB discover URL when a language filter is active, preserving optional genre/media type.
 */
export function buildHomeFilteredUrl({ filter, langCode }) {
  if (!langCode || langCode === "all") {
    return filter.fetchUrl;
  }

  const isTV = filter.mediaType === "tv";
  const endpointType = isTV ? "tv" : "movie";
  const genreParam = filter.genreId ? `&with_genres=${filter.genreId}` : "";
  return `/discover/${endpointType}?api_key=${API_KEY}&with_original_language=${langCode}${genreParam}&sort_by=popularity.desc`;
}
