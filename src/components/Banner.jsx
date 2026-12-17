import React, { useEffect, useState, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Play,
  Info,
  Volume2,
  VolumeX,
  Plus,
  Check,
  RotateCcw,
  Sparkles,
  Star,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import YouTube from "react-youtube";
import api from "../services/api";
import requests, { API_KEY } from "../services/requests";
import { pickOfficialTrailer } from "../utils/trailers";
import { addToWatchlist, removeFromWatchlist, isInWatchlist } from "../services/storage";
import { showToast } from "./Toast";

function Banner({ onOpenModal, isPaused = false }) {
  const [slides, setSlides] = useState([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [videoKey, setVideoKey] = useState(null);
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [inList, setInList] = useState(false);
  const [videoEnded, setVideoEnded] = useState(false);
  const [isInView, setIsInView] = useState(true);

  const navigate = useNavigate();
  const bannerRef = useRef(null);
  const playerRef = useRef(null);
  const fadeTimerRef = useRef(null);

  const movie = slides[activeIndex] || null;
  const mediaType =
    movie?.media_type === "tv" || movie?.first_air_date ? "tv" : "movie";

  useEffect(() => {
    return () => {
      if (fadeTimerRef.current) clearTimeout(fadeTimerRef.current);
    };
  }, []);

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

  // Fetch official trailer whenever active spotlight slide changes
  useEffect(() => {
    if (!movie?.id) return;
    let cancelled = false;

    if (fadeTimerRef.current) clearTimeout(fadeTimerRef.current);
    setVideoKey(null);
    setIsVideoPlaying(false);
    setVideoEnded(false);
    setIsMuted(true);
    setInList(isInWatchlist(movie.id));
    playerRef.current = null;

    async function loadSlideTrailer() {
      const vRes = await api
        .get(`/${mediaType}/${movie.id}/videos?api_key=${API_KEY}`)
        .catch(() => null);
      if (cancelled) return;
      const trailer = pickOfficialTrailer(vRes?.data?.results || []);
      if (trailer?.key) {
        setVideoKey(trailer.key);
      }
    }

    loadSlideTrailer();
    return () => {
      cancelled = true;
    };
  }, [movie?.id, mediaType]);

  // Pause hero video when scrolled past the banner
  useEffect(() => {
    const el = bannerRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsInView(entry.isIntersecting);
      },
      { threshold: 0.35 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Control playback based on scroll visibility and open modal state
  useEffect(() => {
    const player = playerRef.current;
    if (!player || videoEnded) return;

    if (!isInView || isPaused) {
      if (fadeTimerRef.current) clearTimeout(fadeTimerRef.current);
      setIsVideoPlaying(false);
      try {
        player.pauseVideo();
      } catch {
        // Ignore if player not yet ready
      }
    } else {
      try {
        player.playVideo();
      } catch {
        // Ignore if player not yet ready
      }
    }
  }, [isInView, isPaused, videoEnded]);

  const goToSlide = useCallback(
    (index) => {
      if (slides.length === 0) return;
      setActiveIndex((index + slides.length) % slides.length);
    },
    [slides.length]
  );

  // Auto-advance spotlight every 10s when muted & user hasn't opened a modal
  useEffect(() => {
    if (slides.length <= 1 || !isInView || isPaused || !isMuted) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, 10000);
    return () => clearInterval(timer);
  }, [slides.length, isInView, isPaused, isMuted]);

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

  const handlePlayerReady = (event) => {
    playerRef.current = event.target;
    playerRef.current.mute();
    if (isInView && !isPaused) {
      playerRef.current.playVideo();
    } else {
      playerRef.current.pauseVideo();
    }
  };

  const handleStateChange = (event) => {
    // 1 = PLAYING, 2 = PAUSED, 0 = ENDED
    if (event.data === 1) {
      if (!isInView || isPaused) {
        event.target.pauseVideo();
        setIsVideoPlaying(false);
        return;
      }
      if (fadeTimerRef.current) clearTimeout(fadeTimerRef.current);
      fadeTimerRef.current = setTimeout(() => {
        setIsVideoPlaying(true);
      }, 3100);
    } else if (event.data === 2) {
      if (fadeTimerRef.current) clearTimeout(fadeTimerRef.current);
      setIsVideoPlaying(false);
    } else if (event.data === 0) {
      if (fadeTimerRef.current) clearTimeout(fadeTimerRef.current);
      setVideoEnded(true);
      setIsVideoPlaying(false);
    }
  };

  const toggleSound = () => {
    if (!playerRef.current) return;
    if (isMuted) {
      playerRef.current.unMute();
      playerRef.current.setVolume(70);
      setIsMuted(false);
      showToast("Audio unmuted", "info");
    } else {
      playerRef.current.mute();
      setIsMuted(true);
      showToast("Audio muted", "info");
    }
  };

  const restartVideo = () => {
    if (!playerRef.current) return;
    playerRef.current.seekTo(0);
    playerRef.current.playVideo();
    setVideoEnded(false);
  };

  const ratingScore = movie?.vote_average ? movie.vote_average.toFixed(1) : "8.2";

  return (
    <header
      ref={bannerRef}
      className="stream_hero_banner"
      style={{
        backgroundImage: movie?.backdrop_path
          ? `url(https://image.tmdb.org/t/p/original${movie.backdrop_path})`
          : "",
      }}
    >
      {/* Ambient Video Trailer Background */}
      {videoKey && !videoEnded && (
        <div className={`banner_video_bg ${isVideoPlaying ? "playing" : ""}`}>
          <YouTube
            key={videoKey}
            videoId={videoKey}
            onReady={handlePlayerReady}
            onStateChange={handleStateChange}
            onEnd={() => {
              setVideoEnded(true);
              setIsVideoPlaying(false);
            }}
            opts={{
              width: "100%",
              height: "100%",
              playerVars: {
                autoplay: 1,
                controls: 0,
                mute: 1,
                playsinline: 1,
                fs: 0,
                iv_load_policy: 3,
                cc_load_policy: 0,
                modestbranding: 1,
                showinfo: 0,
                rel: 0,
                disablekb: 1,
                origin: window.location.origin,
              },
            }}
            className="banner_yt_frame"
          />
        </div>
      )}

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
          <span className="match_score">
            <Star size={14} fill="currentColor" /> {ratingScore} TMDB
          </span>
          <span className="meta_pill">16+</span>
          <span className="meta_pill">HD / 4K</span>
          <span className="release_year">
            {(movie?.release_date || movie?.first_air_date || "").slice(0, 4)}
          </span>
        </div>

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

      {/* Right side live sound toggle & rating tag */}
      <div className="banner_right_badges">
        {videoKey && !videoEnded && isVideoPlaying && (
          <button
            className="banner_sound_btn"
            onClick={toggleSound}
            aria-label="Toggle Sound"
            title={isMuted ? "Unmute Preview" : "Mute Preview"}
          >
            {isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
          </button>
        )}

        {videoEnded && (
          <button
            className="banner_sound_btn"
            onClick={restartVideo}
            title="Replay Video Preview"
          >
            <RotateCcw size={18} />
          </button>
        )}

        <span className="banner_cert_tag">U/A 16+</span>
      </div>

      {/* Spotlight Carousel Controls */}
      {slides.length > 1 && (
        <div className="banner_carousel_controls">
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
      )}
    </header>
  );
}

export default Banner;
