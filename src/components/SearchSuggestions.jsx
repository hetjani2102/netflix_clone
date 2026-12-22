import React, { useEffect, useState } from "react";
import { Search, Star, Film, Tv, ArrowRight } from "lucide-react";
import api from "../services/api";
import { API_KEY } from "../services/requests";

export default function SearchSuggestions({
  query,
  isOpen,
  onSelectItem,
  onViewAll,
  align = "left",
}) {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [hasFetched, setHasFetched] = useState(false);

  const trimmed = (query || "").trim();

  useEffect(() => {
    if (!isOpen || trimmed.length < 2) {
      setResults([]);
      setHasFetched(false);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);

    const timer = setTimeout(async () => {
      try {
        const res = await api.get(
          `/search/multi?api_key=${API_KEY}&query=${encodeURIComponent(trimmed)}`
        );
        if (cancelled) return;
        const filtered = (res.data?.results || [])
          .filter(
            (item) =>
              (item.media_type === "movie" || item.media_type === "tv") &&
              (item.poster_path || item.backdrop_path)
          )
          .sort((a, b) => (b.popularity || 0) - (a.popularity || 0))
          .slice(0, 6);

        setResults(filtered);
        setHasFetched(true);
      } catch (err) {
        if (!cancelled) {
          console.error("Search suggestions error", err);
          setResults([]);
          setHasFetched(true);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 220);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [trimmed, isOpen]);

  if (!isOpen || trimmed.length < 2) return null;

  return (
    <div
      className={`search_suggest_dropdown ${align === "right" ? "align_right" : ""}`}
      role="listbox"
      aria-label="Suggested movies and series"
    >
      {loading && results.length === 0 ? (
        <div className="search_suggest_status">
          <Search size={15} />
          <span>Searching movies &amp; series...</span>
        </div>
      ) : results.length > 0 ? (
        <>
          <div className="search_suggest_list">
            {results.map((item) => {
              const title = item.title || item.name;
              const year = (item.release_date || item.first_air_date || "").slice(0, 4);
              const isTv = item.media_type === "tv";
              const thumb = item.poster_path || item.backdrop_path;
              const rating = item.vote_average ? item.vote_average.toFixed(1) : null;

              return (
                <button
                  key={`${item.media_type}-${item.id}`}
                  type="button"
                  className="search_suggest_item"
                  onPointerDown={(e) => {
                    e.preventDefault();
                  }}
                  onClick={() => onSelectItem(item)}
                >
                  <img
                    src={`https://image.tmdb.org/t/p/w92${thumb}`}
                    alt={title}
                    className="search_suggest_thumb"
                    loading="lazy"
                  />
                  <div className="search_suggest_info">
                    <span className="search_suggest_title">{title}</span>
                    <div className="search_suggest_meta">
                      <span className={`search_suggest_type ${isTv ? "tv" : "movie"}`}>
                        {isTv ? <Tv size={11} /> : <Film size={11} />}
                        {isTv ? "Series" : "Movie"}
                      </span>
                      {year && <span className="search_suggest_year">{year}</span>}
                      {rating && Number(rating) > 0 && (
                        <span className="search_suggest_rating">
                          <Star size={11} fill="currentColor" /> {rating}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            className="search_suggest_footer"
            onPointerDown={(e) => {
              e.preventDefault();
            }}
            onClick={() => onViewAll()}
          >
            <span>See all results for &ldquo;{trimmed}&rdquo;</span>
            <ArrowRight size={14} />
          </button>
        </>
      ) : (
        hasFetched && (
          <div className="search_suggest_status">
            <span>No movies or series found for &ldquo;{trimmed}&rdquo;</span>
          </div>
        )
      )}
    </div>
  );
}
