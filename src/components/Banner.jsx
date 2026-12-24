import React, { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Play,
  Info,
  Plus,
  Check,
  Sparkles,
  Star,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import api from "../services/api";
import requests from "../services/requests";
import { getMediaQuality } from "../utils/quality";
import { addToWatchlist, removeFromWatchlist, isInWatchlist } from "../services/storage";
import { showToast } from "./Toast";

const TMDB_GENRE_MAP = {
  28: "Action",
  12: "Adventure",
  16: "Animation",
  35: "Comedy",
  80: "Crime",
  99: "Documentary",
  18: "Drama",
  10751: "Family",
  14: "Fantasy",
  36: "History",
  27: "Horror",
  10402: "Music",
  9648: "Mystery",
  10749: "Romance",
  878: "Sci-Fi",
  53: "Thriller",
  10752: "War",
  37: "Western",
  10759: "Action & Adventure",
  10765: "Sci-Fi & Fantasy",
};

function Banner({ isPaused = false }) {
  const [slides, setSlides] = useState([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [inList, setInList] = useState(false);

  const navigate = useNavigate();

  const movie = slides[activeIndex] || null;
  const mediaType =
    movie?.media_type === "tv" || movie?.first_air_date ? "tv" : "movie";

  // Fetch top featured spotlights on mount
  useEffect(() => {
    async function fetchSlides() {
      try {
        const res = await api.get(requests.fetchTrending);
        const results = (res.data?.results || [])
          .filter((m) => m.backdrop_path && (m.title || m.name))
          .slice(0, 6);
        setSlides(results);
      } catch (error) {
        console.error("Banner fetch error", error);
      }
    }
    fetchSlides();
  }, []);

  useEffect(() => {
    if (movie?.id) {
      setInList(isInWatchlist(movie.id));
    }
  }, [movie?.id]);

  const goToSlide = useCallback(
    (index) => {
      if (slides.length === 0) return;
      setActiveIndex((index + slides.length) % slides.length);
    },
    [slides.length]
  );

  // Auto-advance spotlight every 8s when not paused
  useEffect(() => {
    if (slides.length <= 1 || isPaused) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, 8000);
    return () => clearInterval(timer);
  }, [slides.length, isPaused]);

  const handleWatchlist = () => {
    if (!movie) return;
    if (inList) {
      removeFromWatchlist(movie.id);
      setInList(false);
      showToast("Removed from My List", "info");
    } else {
      addToWatchlist(movie);
      setInList(true);
      showToast("Added to My List", "success");
    }
  };

  const ratingScore = movie?.vote_average ? movie.vote_average.toFixed(1) : "8.2";
  const quality = getMediaQuality(movie);
  const genreLabels = (movie?.genre_ids || [])
    .map((gid) => TMDB_GENRE_MAP[gid])
    .filter(Boolean)
    .slice(0, 3);
  const slideNumber = String(activeIndex + 1).padStart(2, "0");
  const slideTotal = String(slides.length).padStart(2, "0");

  return (
    <header
      className="stream_hero_banner"
      style={{
        backgroundImage: movie?.backdrop_path
          ? `url(https://image.tmdb.org/t/p/original${movie.backdrop_path})`
          : "",
      }}
    >
      {/* Multi-stop cinematic gradient vignette */}
      <div className="stream_banner_vignette" />

      {/* Foreground Content */}
      <div className="stream_banner_content">
        <div className="banner_premiere_tag">
          <Sparkles size={14} className="sparkle_tag_icon" />
          <span>SPOTLIGHT #{activeIndex + 1}</span>
          <span className="media_type_indicator">
            {mediaType === "tv" ? "TV SERIES" : "FILM"}
          </span>
        </div>

        <h1 className="banner_title">{movie?.title || movie?.name || "Featured Cinema"}</h1>

        <div className="banner_meta_row">
          <span className="match_score banner_imdb_pill">
            <span className="imdb_tag">TMDB</span> {ratingScore}
          </span>
          <span className="meta_pill meta_pill_age">16+</span>
          <span className={`meta_pill ${quality.isCam ? "meta_pill_cam" : ""}`}>
            {quality.label}
          </span>
          <span className="release_year">
            {(movie?.release_date || movie?.first_air_date || "").slice(0, 4)}
          </span>
        </div>

        {genreLabels.length > 0 && (
          <div className="banner_genre_row">
            {genreLabels.map((label) => (
              <span key={label} className="banner_genre_pill">
                {label}
              </span>
            ))}
          </div>
        )}

        <p className="banner_description">
          {movie?.overview?.length > 220
            ? movie.overview.substring(0, 220) + "..."
            : movie?.overview}
        </p>

        <div className="banner_btn_group">
          <button
            className="banner_btn_play_primary"
            onClick={() => movie?.id && navigate(`/watch/${movie.id}/${mediaType}`)}
          >
            <Play size={19} fill="currentColor" /> Watch Now
          </button>

          <button
            className="banner_btn_glass_info"
            onClick={() => movie?.id && navigate(`/movie/${movie.id}/${mediaType}`)}
          >
            <Info size={19} /> {mediaType === "tv" ? "Overview & Episodes" : "Overview & Cast"}
          </button>

          <button
            className={`banner_btn_icon_action ${inList ? "active" : ""}`}
            onClick={handleWatchlist}
            title={inList ? "Remove from My List" : "Add to My List"}
          >
            {inList ? <Check size={19} /> : <Plus size={19} />}
          </button>
        </div>
      </div>

      {/* Right side certification tag */}
      <div className="banner_right_badges">
        <span className="banner_cert_tag">U/A 16+</span>
      </div>

      {/* Interactive Spotlight Thumbnail Switcher + Counter */}
      {slides.length > 1 && (
        <div className="banner_spotlight_dock">
          <div className="banner_thumb_strip">
            {slides.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                className={`banner_thumb_card ${idx === activeIndex ? "active" : ""}`}
                onClick={() => goToSlide(idx)}
                title={s.title || s.name}
                aria-label={`Spotlight ${idx + 1}: ${s.title || s.name}`}
              >
                <img
                  src={`https://image.tmdb.org/t/p/w300${s.backdrop_path}`}
                  alt={s.title || s.name}
                />
                <span className="banner_thumb_idx">
                  {String(idx + 1).padStart(2, "0")}
                </span>
              </button>
            ))}
          </div>

          <div className="banner_carousel_controls">
            <span className="banner_slide_counter">
              {slideNumber} <span className="counter_sep">/</span> {slideTotal}
            </span>

            <button
              type="button"
              className="banner_slide_btn"
              onClick={() => goToSlide(activeIndex - 1)}
              aria-label="Previous spotlight"
            >
              <ChevronLeft size={16} />
            </button>

            <div className="banner_slide_dots">
              {slides.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  className={`banner_dot ${idx === activeIndex ? "active" : ""}`}
                  onClick={() => goToSlide(idx)}
                  aria-label={`Spotlight ${idx + 1}`}
                />
              ))}
            </div>

            <button
              type="button"
              className="banner_slide_btn"
              onClick={() => goToSlide(activeIndex + 1)}
              aria-label="Next spotlight"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}
    </header>
  );
}

export default Banner;
