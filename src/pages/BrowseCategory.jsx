import React, { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { Globe } from "lucide-react";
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

function BrowseCategory({ type = "movie", pageTitle = "Movies" }) {
  const [searchParams] = useSearchParams();
  const genreParam = searchParams.get("genre");
  const langParam = searchParams.get("lang");
  const [selectedGenre, setSelectedGenre] = useState(genreParam || "all");
  const [selectedLang, setSelectedLang] = useState(langParam || "all");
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
    setPage(1);
  }, [genreParam, langParam, type]);

  const genres = type === "tv" ? TV_GENRES : MOVIE_GENRES;

  useEffect(() => {
    let cancelled = false;

    async function loadGenreItems() {
      if (page === 1) setLoading(true);
      else setLoadingMore(true);

      try {
        let endpoint = `/${type}/popular?api_key=${API_KEY}&page=${page}`;
        if (selectedGenre !== "all" || selectedLang !== "all") {
          const genreQ = selectedGenre !== "all" ? `&with_genres=${selectedGenre}` : "";
          const langQ = selectedLang !== "all" ? `&with_original_language=${selectedLang}` : "";
          endpoint = `/discover/${type}?api_key=${API_KEY}${genreQ}${langQ}&sort_by=popularity.desc&page=${page}`;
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
  }, [type, selectedGenre, selectedLang, page]);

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

      {/* Category Header */}
      <div className="category_header_bar">
        <div className="category_title_group">
          <h1>{pageTitle}</h1>
          <div className="genre_dropdown_wrapper">
            <select
              value={selectedGenre}
              onChange={(e) => handleGenreSelect(e.target.value)}
              className="genre_select_dropdown"
            >
              {genres.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Quick Genre Pills */}
        <div className="genre_pills_bar">
          {genres.slice(0, 7).map((g) => (
            <button
              key={g.id}
              className={`genre_pill_btn ${selectedGenre == g.id ? "active" : ""}`}
              onClick={() => handleGenreSelect(g.id)}
            >
              {g.name}
            </button>
          ))}
        </div>

        {/* Language Filter Pills */}
        <div className="lang_pills_bar">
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
      </div>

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
