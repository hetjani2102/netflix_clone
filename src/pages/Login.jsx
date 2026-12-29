import React, { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Play, Search, ChevronRight } from "lucide-react";
import Footer from "../components/Footer";
import SearchSuggestions from "../components/SearchSuggestions";
import BrandLogo from "../components/BrandLogo";
import api from "../services/api";
import requests from "../services/requests";

const TMDB_IMAGE_BASE = "https://image.tmdb.org/t/p";

function Login() {
  const [query, setQuery] = useState("");
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [trendingPosters, setTrendingPosters] = useState([]);
  const [heroBackdrop, setHeroBackdrop] = useState("");
  const navigate = useNavigate();
  const searchWrapperRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (searchWrapperRef.current && !searchWrapperRef.current.contains(e.target)) {
        setSuggestionsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  useEffect(() => {
    let active = true;
    api
      .get(requests.fetchTrending)
      .then((res) => {
        if (!active) return;
        const items = (res.data?.results || []).filter(
          (item) => item && item.poster_path
        );
        setTrendingPosters(items.slice(0, 6));
        const withBackdrop = items.find((item) => item.backdrop_path);
        if (withBackdrop?.backdrop_path) {
          setHeroBackdrop(withBackdrop.backdrop_path);
        }
      })
      .catch(() => {
        if (active) setTrendingPosters([]);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    const trimmed = query.trim();
    setSuggestionsOpen(false);
    if (trimmed) {
      navigate(`/search?q=${encodeURIComponent(trimmed)}`);
    } else {
      navigate("/home");
    }
  };

  return (
    <div className="landing_page">
      {heroBackdrop && (
        <div
          className="landing_hero_bg"
          style={{
            backgroundImage: `url(${TMDB_IMAGE_BASE}/w1280${heroBackdrop})`,
          }}
          aria-hidden="true"
        />
      )}
      <div className="landing_backdrop_glow" aria-hidden="true" />

      <header className="landing_header">
        <Link to="/home" className="ott_logo_link" aria-label="VeloxPlay Home">
          <BrandLogo />
        </Link>

        <Link to="/home" className="landing_nav_cta">
          <Play size={14} fill="currentColor" />
          <span>Browse App</span>
        </Link>
      </header>

      <main className="landing_main">
        <section className="landing_hero">
          <h1 className="landing_title">
            Movies, Series{" "}
            <span className="landing_title_accent">&amp; Originals</span>
          </h1>
          <p className="landing_subtitle">
            Stream trending films and TV shows in HD — free, instant, no sign-up.
          </p>

          <div className="landing_search_wrapper" ref={searchWrapperRef}>
            <form className="landing_search_form" onSubmit={handleSearch}>
              <Search size={19} className="landing_search_icon" />
              <input
                type="text"
                placeholder="Search movies or series..."
                value={query}
                autoComplete="off"
                spellCheck={false}
                onFocus={() => setSuggestionsOpen(true)}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setSuggestionsOpen(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Escape") setSuggestionsOpen(false);
                }}
                aria-label="Search movies and TV shows"
              />
              <button type="submit" className="landing_search_btn">
                Search
              </button>
            </form>

            <SearchSuggestions
              query={query}
              isOpen={suggestionsOpen}
              onSelectItem={(item) => {
                setSuggestionsOpen(false);
                navigate(`/movie/${item.id}/${item.media_type}`);
              }}
              onViewAll={() => {
                setSuggestionsOpen(false);
                navigate(`/search?q=${encodeURIComponent(query.trim())}`);
              }}
            />
          </div>

          <div className="landing_cta_row">
            <Link to="/home" className="landing_watch_here_btn">
              <Play size={17} fill="currentColor" />
              <span>Start Watching</span>
            </Link>
          </div>

          <div className="landing_quick_links">
            <Link to="/movies" className="landing_quick_link">
              Movies
            </Link>
            <Link to="/tv" className="landing_quick_link">
              TV Shows
            </Link>
            <Link to="/popular" className="landing_quick_link">
              New &amp; Popular
            </Link>
          </div>
        </section>

        <section className="landing_trending_section" aria-label="Trending Now">
          <div className="landing_trending_header">
            <h2>Trending Now</h2>
            <Link to="/home" className="landing_trending_more">
              Explore all <ChevronRight size={15} />
            </Link>
          </div>

          <div className="landing_trending_grid">
            {trendingPosters.length > 0
              ? trendingPosters.map((item) => {
                  const mediaType =
                    item.media_type || (item.first_air_date ? "tv" : "movie");
                  const title =
                    item.title || item.name || item.original_name || "Title";
                  return (
                    <Link
                      key={item.id}
                      to={`/movie/${item.id}/${mediaType}`}
                      className="landing_poster_card"
                      aria-label={title}
                    >
                      <img
                        src={`${TMDB_IMAGE_BASE}/w342${item.poster_path}`}
                        alt={title}
                        loading="eager"
                      />
                    </Link>
                  );
                })
              : Array.from({ length: 6 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="landing_poster_skeleton"
                    aria-hidden="true"
                  />
                ))}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

export default Login;
