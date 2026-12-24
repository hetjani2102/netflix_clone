import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Play, Plus, Check, Star, X, Info } from "lucide-react";
import {
  addToWatchlist,
  removeFromWatchlist,
  isInWatchlist,
  removeFromContinueWatching,
} from "../services/storage";
import { getMediaQuality } from "../utils/quality";
import { showToast } from "./Toast";

function MovieCard({
  movie,
  rank,
  isLarge = false,
  isBackdrop = false,
  isContinueWatching = false,
  onRemoveContinueWatching,
  onOpenModal,
}) {
  const navigate = useNavigate();
  const [inList, setInList] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  const mediaType =
    movie.media_type === "tv" || movie.first_air_date || movie.number_of_seasons
      ? "tv"
      : "movie";

  useEffect(() => {
    setInList(isInWatchlist(movie.id));
  }, [movie.id]);

  const handleWatchlist = (e) => {
    e.stopPropagation();
    if (inList) {
      removeFromWatchlist(movie.id);
      setInList(false);
      showToast("Removed from Watchlist", "info");
    } else {
      addToWatchlist(movie);
      setInList(true);
      showToast("Added to Watchlist", "success");
    }
  };

  const handlePlay = (e) => {
    e.stopPropagation();
    if (mediaType === "tv" && movie.currentSeason) {
      navigate(
        `/watch/${movie.id}/tv?season=${movie.currentSeason}&episode=${movie.currentEpisode || 1}`
      );
    } else {
      navigate(`/watch/${movie.id}/${mediaType}`);
    }
  };

  const handleOpenDetails = (e) => {
    e.stopPropagation();
    navigate(`/movie/${movie.id}/${mediaType}`);
  };

  const handleRemoveFromContinue = (e) => {
    e.stopPropagation();
    removeFromContinueWatching(movie.id);
    showToast("Removed from Continue Watching", "info");
    if (onRemoveContinueWatching) {
      onRemoveContinueWatching(movie.id);
    }
  };

  const imagePath = isBackdrop && movie.backdrop_path
    ? `https://image.tmdb.org/t/p/w500${movie.backdrop_path}`
    : movie.poster_path
    ? `https://image.tmdb.org/t/p/w500${movie.poster_path}`
    : movie.backdrop_path
    ? `https://image.tmdb.org/t/p/w500${movie.backdrop_path}`
    : "https://via.placeholder.com/300x450?text=No+Poster";

  const ratingScore = movie.vote_average ? movie.vote_average.toFixed(1) : "7.9";
  const releaseYear = (movie.release_date || movie.first_air_date || "2024").slice(0, 4);

  const hasDismiss = Boolean(isContinueWatching || movie.progress !== undefined);
  const quality = getMediaQuality(movie, mediaType);

  const cardNode = (
    <div
      className={`cinema_card ${isLarge ? "card_large" : ""} ${isBackdrop ? "card_landscape" : ""}`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={handleOpenDetails}
    >
      {/* Visual Poster Container */}
      <div className="card_visual_box">
        <img
          src={imagePath}
          alt={movie.title || movie.name}
          className="card_visual_img"
          loading="lazy"
        />

        {/* Quality Tag (HD vs CAM vs Soon) */}
        <span
          className={`card_quality_pill ${quality.isCam ? "cam" : quality.isUpcoming ? "soon" : ""} ${hasDismiss ? "with_dismiss" : ""}`}
        >
          {quality.badgeText}
        </span>

        {mediaType === "tv" && movie.currentSeason && (
          <span className="card_episode_tag">
            S{movie.currentSeason} • E{movie.currentEpisode || 1}
          </span>
        )}

        {/* Continue Watching: Always-accessible Remove button (always visible on mobile/tablet) */}
        {hasDismiss && (
          <button
            type="button"
            className="card_dismiss_btn"
            onClick={handleRemoveFromContinue}
            title="Remove from Continue Watching"
            aria-label="Remove from Continue Watching"
          >
            <X size={14} />
          </button>
        )}

        {/* Compact Corner Hover Action Controls (no bulky popup covering artwork) */}
        <div className={`card_action_overlay ${isHovered ? "active" : ""}`}>
          <button
            type="button"
            className="overlay_play_circle"
            onClick={handlePlay}
            title="Play Now"
            aria-label={`Play ${movie.title || movie.name}`}
          >
            <Play size={16} fill="currentColor" style={{ marginLeft: 2 }} />
          </button>

          <div className="overlay_secondary_actions">
            <button
              type="button"
              className={`overlay_icon_btn ${inList ? "active" : ""}`}
              onClick={handleWatchlist}
              title={inList ? "In My List" : "Add to My List"}
            >
              {inList ? <Check size={14} /> : <Plus size={14} />}
            </button>

            <button
              type="button"
              className="overlay_icon_btn"
              onClick={handleOpenDetails}
              title="More Details"
            >
              <Info size={14} />
            </button>
          </div>
        </div>

        {/* Continue Watching Progress Bar */}
        {movie.progress !== undefined && (
          <div className="card_playback_progress_bar">
            <div
              className="card_progress_fill"
              style={{ width: `${movie.progress}%` }}
            />
          </div>
        )}
      </div>

      {/* Card Info Box - Cleanly Positioned Below Card */}
      <div className="card_info_box">
        <h4 className="card_movie_title" title={movie.title || movie.name}>
          {movie.title || movie.name}
        </h4>

        <div className="card_meta_row">
          <span className="card_rating_pill">
            <Star size={11} className="star_icon" fill="currentColor" />
            {ratingScore}
          </span>
          <span className="card_meta_divider">•</span>
          <span className="card_meta_year">{releaseYear}</span>
          <span className="card_meta_divider">•</span>
          <span className="card_meta_genre">
            {mediaType === "tv" ? "TV Series" : "Movie"}
          </span>

          {movie.progress !== undefined && (
            <span className="card_remaining_tag">
              {movie.progress <= 3
                ? "Just started"
                : `${Math.max(
                    1,
                    Math.round(
                      ((100 - movie.progress) / 100) *
                        (Number(movie.runtime) || (mediaType === "tv" ? 45 : 110))
                    )
                  )}m left`}
            </span>
          )}
        </div>

        {hasDismiss && (
          <button
            type="button"
            className="card_mobile_remove_btn"
            onClick={handleRemoveFromContinue}
          >
            <X size={12} /> Remove from Continue
          </button>
        )}
      </div>
    </div>
  );

  if (rank) {
    return (
      <div className="ranked_card_slot">
        <span className="side_rank_number" aria-label={`Rank ${rank}`}>
          {rank}
        </span>
        {cardNode}
      </div>
    );
  }

  return cardNode;
}

export default MovieCard;