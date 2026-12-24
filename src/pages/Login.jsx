import React, { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Play, Search, Film, Tv, Sparkles, Subtitles, Server, ShieldCheck } from "lucide-react";
import Footer from "../components/Footer";
import SearchSuggestions from "../components/SearchSuggestions";
import BrandLogo from "../components/BrandLogo";

function Login() {
  const [query, setQuery] = useState("");
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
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
      <div className="landing_backdrop_glow" aria-hidden="true" />

      <header className="landing_header">
        <Link to="/home" className="ott_logo_link" aria-label="VeloxPlay Home">
          <BrandLogo />
        </Link>

        <Link to="/home" className="landing_nav_cta">
          <Play size={15} fill="currentColor" />
          <span>Watch Here</span>
        </Link>
      </header>

      <main className="landing_main">
        <section className="landing_hero">
          <span className="landing_pill">Free Instant Streaming • No Account Required</span>
          <h1 className="landing_title">
            Stream Movies &amp; TV Shows{" "}
            <span className="landing_title_accent">Anytime</span>
          </h1>
          <p className="landing_subtitle">
            Browse trending blockbusters, full TV series, and new releases with
            multi-server playback and built-in subtitles — jump straight in without sign-ups.
          </p>

          <div className="landing_search_wrapper" ref={searchWrapperRef}>
            <form className="landing_search_form" onSubmit={handleSearch}>
              <Search size={20} className="landing_search_icon" />
              <input
                type="text"
                placeholder="Search movies, series, or genres..."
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
              <Play size={20} fill="currentColor" />
              <span>Watch Here</span>
            </Link>
          </div>

          <div className="landing_quick_links">
            <Link to="/movies" className="landing_quick_link">
              <Film size={15} /> Movies
            </Link>
            <Link to="/tv" className="landing_quick_link">
              <Tv size={15} /> TV Shows
            </Link>
            <Link to="/popular" className="landing_quick_link">
              <Sparkles size={15} /> New &amp; Popular
            </Link>
          </div>
        </section>

        <section className="landing_features_grid" aria-label="Platform highlights">
          <div className="landing_feature_card">
            <div className="landing_feature_icon">
              <Server size={20} />
            </div>
            <h3>Multiple Playback Servers</h3>
            <p>
              Switch seamlessly between streaming servers so every movie and episode plays smoothly.
            </p>
          </div>

          <div className="landing_feature_card">
            <div className="landing_feature_icon">
              <Subtitles size={20} />
            </div>
            <h3>Subtitles &amp; Clean Player</h3>
            <p>
              Built-in caption support, quality info badges for HD vs CAM releases, and clean controls.
            </p>
          </div>

          <div className="landing_feature_card">
            <div className="landing_feature_icon">
              <ShieldCheck size={20} />
            </div>
            <h3>Zero Login Barrier</h3>
            <p>
              Start watching immediately without creating accounts or switching profiles. Your watchlist stays saved locally.
            </p>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

export default Login;
