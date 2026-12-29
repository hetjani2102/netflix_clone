import React, { useEffect, useState, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronLeft, ChevronRight } from "lucide-react";
import api from "../services/api";
import MovieCard from "./MovieCard";

function Row({
  title,
  fetchUrl,
  customItems = null,
  explorePath = null,
  isLarge = false,
  isBackdrop = false,
  isTop10 = false,
  isContinueWatching = false,
  onOpenModal,
}) {
  const navigate = useNavigate();
  const [movies, setMovies] = useState([]);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);
  const rowRef = useRef(null);

  useEffect(() => {
    if (customItems) {
      setMovies(customItems);
      return;
    }

    if (!fetchUrl) return;

    async function fetchMovies() {
      try {
        const res = await api.get(fetchUrl);
        const valid = (res.data?.results || []).filter(
          (item) => item && (item.poster_path || item.backdrop_path)
        );
        setMovies(valid);
      } catch (err) {
        console.error("Row fetch failed", err);
      }
    }

    fetchMovies();
  }, [fetchUrl, customItems]);

  const checkScroll = useCallback(() => {
    if (!rowRef.current) return;
    const { scrollLeft, scrollWidth, clientWidth } = rowRef.current;
    setCanScrollLeft(scrollLeft > 12);
    setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 12);
  }, []);

  useEffect(() => {
    const timer = setTimeout(checkScroll, 100);
    window.addEventListener("resize", checkScroll);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("resize", checkScroll);
    };
  }, [movies, checkScroll]);

  const handleScroll = (direction) => {
    if (!rowRef.current) return;
    const { clientWidth } = rowRef.current;
    const scrollDistance = Math.max(300, clientWidth * 0.8);
    rowRef.current.scrollBy({
      left: direction === "left" ? -scrollDistance : scrollDistance,
      behavior: "smooth",
    });
  };

  const handleRemoveItem = (id) => {
    setMovies((prev) => prev.filter((m) => m.id !== id));
  };

  const visibleMovies = isTop10 ? movies.slice(0, 10) : movies;

  if (!visibleMovies || visibleMovies.length === 0) return null;

  return (
    <div className={`stream_row ${isTop10 ? "row_ranked" : ""}`}>
      <div className="row_header">
        <div className="row_title_group">
          {isTop10 && <span className="row_category_pill">TOP 10</span>}
          <h2 className="row_title">{title}</h2>
        </div>
        {explorePath && (
          <button
            type="button"
            className="row_explore_link"
            onClick={() => navigate(explorePath)}
          >
            See All ›
          </button>
        )}
      </div>

      <div className="row_slider_wrapper">
        {canScrollLeft && (
          <button
            type="button"
            className="row_arrow arrow_left"
            onClick={() => handleScroll("left")}
            aria-label="Scroll Left"
          >
            <ChevronLeft size={26} />
          </button>
        )}

        <div
          className="row_slider"
          ref={rowRef}
          onScroll={checkScroll}
        >
          {visibleMovies.map((movie, index) => (
            <MovieCard
              key={`${movie.id}-${index}`}
              movie={movie}
              rank={isTop10 ? index + 1 : undefined}
              isLarge={isLarge}
              isBackdrop={isBackdrop}
              isContinueWatching={isContinueWatching}
              onRemoveContinueWatching={handleRemoveItem}
              onOpenModal={onOpenModal}
            />
          ))}
        </div>

        {canScrollRight && (
          <button
            type="button"
            className="row_arrow arrow_right"
            onClick={() => handleScroll("right")}
            aria-label="Scroll Right"
          >
            <ChevronRight size={26} />
          </button>
        )}
      </div>
    </div>
  );
}

export default Row;
