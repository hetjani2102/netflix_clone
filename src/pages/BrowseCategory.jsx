import React, { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { Globe, Film, Tv } from "lucide-react";
import Navbar from "../components/Navbar";
import CinemaLoader from "../components/Loader";
import MovieCard from "../components/MovieCard";
import Footer from "../components/Footer";
import ToastContainer from "../components/Toast";
import api from "../services/api";
import { API_KEY } from "../services/requests";
import { STREAM_LANGUAGES } from "../utils/languages";

const MOVIE_GENRES = [
  { id: "all", name: "All Genres" },
  { id: 28, name: "Action" },
  { id: 35, name: "Comedy" },
  { id: 18, name: "Drama" },
  { id: 878, name: "Sci-Fi" },
  { id: 27, name: "Horror" },
  { id: 10749, name: "Romance" },
  { id: 16, name: "Animation" },
  { id: 99, name: "Documentary" },
  { id: 53, name: "Thriller" },
];

const TV_GENRES = [
  { id: "all", name: "All Genres" },
  { id: 10759, name: "Action & Adventure" },
  { id: 35, name: "Comedy" },
  { id: 18, name: "Drama" },
  { id: 10765, name: "Sci-Fi & Fantasy" },
  { id: 9648, name: "Mystery" },
  { id: 16, name: "Animation" },
  { id: 80, name: "Crime" },
  { id: 10768, name: "War & Politics" },
];

const SORT_OPTIONS = [
  { id: "popularity.desc", label: "Most Popular" },
  { id: "vote_average.desc", label: "Top Rated" },
  { id: "newest", label: "Newest" },
];

function BrowseCategory({ type = "movie", pageTitle = "Movies" }) {
  const [searchParams] = useSearchParams();
  const genreParam = searchParams.get("genre");
  const langParam = searchParams.get("lang");
  const [selectedGenre, setSelectedGenre] = useState(genreParam || "all");
  const [selectedLang, setSelectedLang] = useState(langParam || "all");
  const [sortBy, setSortBy] = useState("popularity.desc");
  const [gridItems, setGridItems] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  useEffect(() => {
    if (genreParam) {
      setSelectedGenre(isNaN(genreParam) ? genreParam : Number(genreParam));
    } else {
      setSelectedGenre("all");
    }
    setSelectedLang(langParam || "all");
    setSortBy("popularity.desc");
    setPage(1);
  }, [genreParam, langParam, type]);

  const genres = type === "tv" ? TV_GENRES : MOVIE_GENRES;
  const activeGenreName =
    genres.find((g) => String(g.id) === String(selectedGenre))?.name || "All Genres";
  const HeaderIcon = type === "tv" ? Tv : Film;

  useEffect(() => {
    let cancelled = false;

    async function loadGenreItems() {
      if (page === 1) setLoading(true);
      else setLoadingMore(true);

      try {
        const useDiscover =
          selectedGenre !== "all" || selectedLang !== "all" || sortBy !== "popularity.desc";
        let endpoint = `/${type}/popular?api_key=${API_KEY}&page=${page}`;
        if (useDiscover) {
          const genreQ = selectedGenre !== "all" ? `&with_genres=${selectedGenre}` : "";
          const langQ = selectedLang !== "all" ? `&with_original_language=${selectedLang}` : "";
          const sortField =
            sortBy === "newest"
              ? type === "tv"
                ? "first_air_date.desc"
                : "primary_release_date.desc"
              : sortBy;
          const voteFloor = sortBy === "vote_average.desc" ? "&vote_count.gte=150" : "";
          endpoint = `/discover/${type}?api_key=${API_KEY}${genreQ}${langQ}&sort_by=${sortField}${voteFloor}&page=${page}`;
        }
        const res = await api.get(endpoint);
        if (cancelled) return;

        const results = (res.data?.results || []).filter(
          (item) => item.poster_path || item.backdrop_path
        );
        setGridItems((prev) => {
          if (page === 1) return results;
          const seen = new Set(prev.map((x) => x.id));
          return [...prev, ...results.filter((x) => !seen.has(x.id))];
        });
        setHasMore(page < (res.data?.total_pages || 1) && results.length > 0);
      } catch (err) {
        console.error("Failed to load category items", err);
      } finally {
        if (!cancelled) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    }

    loadGenreItems();
    return () => {
      cancelled = true;
    };
  }, [type, selectedGenre, selectedLang, sortBy, page]);

  const handleGenreSelect = (genreId) => {
    setSelectedGenre(genreId);
    setPage(1);
  };

  const handleLangSelect = (langCode) => {
    setSelectedLang(langCode);
    setPage(1);
  };

  return (
    <div className="ott_category_page">
      <Navbar />
      <ToastContainer />

      {/* Sleek Editorial Category Header */}
      <header className="category_editorial_header">
        <div className="category_editorial_top">
          <div className="category_title_lead">
            <div className="category_icon_tile tone_teal" aria-hidden="true">
              <HeaderIcon size={24} />
            </div>
            <div className="category_title_copy">
              <h1>
                {selectedGenre !== "all" ? `${activeGenreName} ${pageTitle}` : pageTitle}
              </h1>
              <p>
                {type === "tv"
                  ? "Browse binge-worthy series across genres and languages with instant multi-server streaming."
                  : "Explore trending blockbusters, timeless classics, and regional cinema across every genre."}
              </p>
            </div>
          </div>

          <div className="topic_sort_group">
            {SORT_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`filter_pill ${sortBy === opt.id ? "active" : ""}`}
                onClick={() => {
                  setSortBy(opt.id);
                  setPage(1);
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Genre Pills (only shown when browsing the full Movies/TV catalog, not a locked category) */}
        {!genreParam && (
          <div className="genre_pills_bar">
            {genres.map((g) => (
              <button
                key={g.id}
                type="button"
                className={`genre_pill_btn ${selectedGenre == g.id ? "active" : ""}`}
                onClick={() => handleGenreSelect(g.id)}
              >
                {g.name}
              </button>
            ))}
          </div>
        )}

        {/* Language Filter Pills */}
        <div className="home_lang_filters" style={{ padding: 0, margin: 0 }}>
          <span className="home_lang_label">
            <Globe size={14} /> Language
          </span>
          <div className="home_lang_pills">
            {STREAM_LANGUAGES.map((lang) => (
              <button
                key={lang.code}
                type="button"
                className={`home_lang_chip ${selectedLang === lang.code ? "active" : ""}`}
                onClick={() => handleLangSelect(lang.code)}
              >
                {lang.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Content Grid */}
      <div className="category_grid_section">
        {loading ? (
          <CinemaLoader message={`Loading ${pageTitle}...`} />
        ) : (
          <>
            <div className="category_media_grid">
              {gridItems.map((item, idx) => (
                <MovieCard
                  key={`${item.id}-${idx}`}
                  movie={{ ...item, media_type: type }}
                />
              ))}
            </div>

            {hasMore && gridItems.length > 0 && (
              <div className="load_more_container">
                <button
                  type="button"
                  className="load_more_btn"
                  disabled={loadingMore}
                  onClick={() => setPage((p) => p + 1)}
                >
                  {loadingMore ? "Loading more..." : `Load More ${pageTitle}`}
                </button>
              </div>
            )}
          </>
        )}
      </div>

      <Footer />
    </div>
  );
}

export default BrowseCategory;
