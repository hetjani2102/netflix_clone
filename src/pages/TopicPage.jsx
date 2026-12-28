import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Play, Info, Plus, Check, Globe, ArrowLeft, Film, Tv } from "lucide-react";
import Navbar from "../components/Navbar";
import Row from "../components/Row";
import MovieCard from "../components/MovieCard";
import CinemaLoader from "../components/Loader";
import Footer from "../components/Footer";
import ToastContainer, { showToast } from "../components/Toast";
import api from "../services/api";
import { API_KEY } from "../services/requests";
import { STREAM_TOPICS, getTopicBySlug } from "../data/topics";
import { STREAM_LANGUAGES } from "../utils/languages";
import { getMediaQuality } from "../utils/quality";
import { addToWatchlist, removeFromWatchlist, isInWatchlist } from "../services/storage";

const SORT_OPTIONS = [
  { id: "popularity.desc", label: "Most Popular" },
  { id: "vote_average.desc", label: "Top Rated" },
  { id: "primary_release_date.desc", label: "Newest" },
];

export default function TopicPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const topic = getTopicBySlug(slug);
  const TopicIcon = topic.Icon;

  const [mediaFilter, setMediaFilter] = useState(topic.defaultMediaType);
  const [selectedLang, setSelectedLang] = useState("all");
  const [sortBy, setSortBy] = useState("popularity.desc");

  const [heroItem, setHeroItem] = useState(null);
  const [inList, setInList] = useState(false);

  const [catalogItems, setCatalogItems] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  // Reset per-topic defaults cleanly when switching topics
  useEffect(() => {
    setMediaFilter(topic.defaultMediaType);
    setSelectedLang("all");
    setSortBy("popularity.desc");
    setPage(1);
    setHeroItem(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [topic.slug, topic.defaultMediaType]);

  // Fetch topic hero spotlight from that topic's primary genre
  useEffect(() => {
    let cancelled = false;

    async function loadTopicHero() {
      const mType = topic.defaultMediaType;
      const gId = mType === "tv" ? topic.tvGenreId : topic.movieGenreId;
      try {
        const res = await api.get(
          `/discover/${mType}?api_key=${API_KEY}&with_genres=${gId}&sort_by=popularity.desc&page=1`
        );
        if (cancelled) return;
        const pick = (res.data?.results || []).find(
          (item) => item.backdrop_path && (item.title || item.name)
        );
        if (pick) {
          setHeroItem({ ...pick, media_type: mType });
          setInList(isInWatchlist(pick.id));
        }
      } catch (err) {
        console.error("Topic hero load error", err);
      }
    }

    loadTopicHero();
    return () => {
      cancelled = true;
    };
  }, [topic]);

  // Fetch topic catalog grid (responds to Movies/TV toggle, Language, Sort, Pagination)
  useEffect(() => {
    let cancelled = false;

    async function loadCatalog() {
      if (page === 1) setLoading(true);
      else setLoadingMore(true);

      const gId = mediaFilter === "tv" ? topic.tvGenreId : topic.movieGenreId;
      const effectiveSort =
        mediaFilter === "tv" && sortBy === "primary_release_date.desc"
          ? "first_air_date.desc"
          : sortBy;
      const voteFloor = sortBy === "vote_average.desc" ? "&vote_count.gte=150" : "";
      const langQ = selectedLang !== "all" ? `&with_original_language=${selectedLang}` : "";

      try {
        const res = await api.get(
          `/discover/${mediaFilter}?api_key=${API_KEY}&with_genres=${gId}${langQ}&sort_by=${effectiveSort}${voteFloor}&page=${page}`
        );
        if (cancelled) return;

        const results = (res.data?.results || [])
          .filter((item) => item.poster_path || item.backdrop_path)
          .map((item) => ({ ...item, media_type: mediaFilter }));

        setCatalogItems((prev) => {
          if (page === 1) return results;
          const seen = new Set(prev.map((x) => x.id));
          return [...prev, ...results.filter((x) => !seen.has(x.id))];
        });
        setHasMore(page < (res.data?.total_pages || 1) && results.length > 0);
      } catch (err) {
        console.error("Topic catalog load error", err);
      } finally {
        if (!cancelled) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    }

    loadCatalog();
    return () => {
      cancelled = true;
    };
  }, [topic, mediaFilter, selectedLang, sortBy, page]);

  const handleToggleHeroList = () => {
    if (!heroItem) return;
    if (inList) {
      removeFromWatchlist(heroItem.id);
      setInList(false);
      showToast("Removed from My List", "info");
    } else {
      addToWatchlist(heroItem);
      setInList(true);
      showToast("Added to My List", "success");
    }
  };

  const heroType = heroItem?.media_type || topic.defaultMediaType;
  const heroTitle = heroItem?.title || heroItem?.name || topic.title;
  const heroQuality = getMediaQuality(heroItem, heroType);
  const heroYear = (heroItem?.release_date || heroItem?.first_air_date || "").slice(0, 4);

  return (
    <div
      className="topic_page"
      style={{
        "--topic-accent": topic.accent,
        "--topic-glow": topic.accentGlow,
      }}
    >
      <Navbar />
      <ToastContainer />

      {/* Dedicated Topic Hero Header */}
      <header
        className="topic_hero_banner"
        style={{
          backgroundImage: heroItem?.backdrop_path
            ? `url(https://image.tmdb.org/t/p/original${heroItem.backdrop_path})`
            : "",
        }}
      >
        <div className="topic_hero_vignette" />
        <div className="topic_hero_inner">
          <div className="topic_hero_top_bar">
            <button
              type="button"
              className="watch_back_btn"
              onClick={() => navigate("/home")}
            >
              <ArrowLeft size={16} /> Back to Home
            </button>

            <span className={`topic_hub_badge tone_${topic.tone}`}>
              <TopicIcon size={15} /> {topic.title} Hub
            </span>
          </div>

          <h1 className="topic_hero_heading">{topic.title}</h1>
          <p className="topic_hero_tagline">{topic.tagline}</p>

          {heroItem && (
            <div className="topic_featured_callout">
              <div className="topic_featured_meta">
                <span className="topic_featured_tag">FEATURED SPOTLIGHT</span>
                <strong>{heroTitle}</strong>
                <span className="banner_imdb_pill">
                  <span className="imdb_tag">TMDB</span>{" "}
                  {(heroItem.vote_average || 7.8).toFixed(1)}
                </span>
                <span className="meta_pill">{heroQuality.label}</span>
                {heroYear && <span className="release_year">{heroYear}</span>}
              </div>

              <div className="banner_btn_group">
                <button
                  type="button"
                  className="banner_btn_play_primary"
                  onClick={() => navigate(`/watch/${heroItem.id}/${heroType}`)}
                >
                  <Play size={18} fill="currentColor" /> Watch Now
                </button>
                <button
                  type="button"
                  className="banner_btn_glass_info"
                  onClick={() => navigate(`/movie/${heroItem.id}/${heroType}`)}
                >
                  <Info size={18} /> Details
                </button>
                <button
                  type="button"
                  className={`banner_btn_icon_action ${inList ? "active" : ""}`}
                  onClick={handleToggleHeroList}
                  title={inList ? "Remove from My List" : "Add to My List"}
                >
                  {inList ? <Check size={18} /> : <Plus size={18} />}
                </button>
              </div>
            </div>
          )}

          {/* Switch between the 6 dedicated topic pages */}
          <nav className="topic_switcher_strip" aria-label="Switch topic page">
            {STREAM_TOPICS.map(({ slug: tSlug, title, tone, Icon }) => (
              <button
                key={tSlug}
                type="button"
                className={`topic_switch_pill tone_${tone} ${
                  tSlug === topic.slug ? "active" : ""
                }`}
                onClick={() => navigate(`/topic/${tSlug}`)}
              >
                <Icon size={14} /> {title}
              </button>
            ))}
          </nav>
        </div>
      </header>

      {/* Topic-Specific Curated Carousels */}
      <div className="topic_rows_stack">
        {topic.curatedRows.map((rowCfg) => (
          <Row
            key={`${topic.slug}-${rowCfg.title}`}
            title={rowCfg.title}
            fetchUrl={rowCfg.fetchUrl}
            explorePath={rowCfg.explorePath}
            isTop10={Boolean(rowCfg.isTop10)}
            isBackdrop={Boolean(rowCfg.isBackdrop)}
          />
        ))}
      </div>

      {/* Topic Interactive Filterable Catalog */}
      <section className="topic_catalog_section" aria-label={`${topic.title} Catalog`}>
        <div className="topic_catalog_header">
          <div className="topic_catalog_title_row">
            <h2>Browse All {topic.title}</h2>
            <div className="topic_media_toggle" role="tablist" aria-label="Media type">
              <button
                type="button"
                className={`home_filter_chip ${mediaFilter === "movie" ? "active" : ""}`}
                onClick={() => {
                  setMediaFilter("movie");
                  setPage(1);
                }}
              >
                <Film size={14} /> Movies
              </button>
              <button
                type="button"
                className={`home_filter_chip ${mediaFilter === "tv" ? "active" : ""}`}
                onClick={() => {
                  setMediaFilter("tv");
                  setPage(1);
                }}
              >
                <Tv size={14} /> TV Series
              </button>
            </div>
          </div>

          <div className="topic_filters_row">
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
                    onClick={() => {
                      setSelectedLang(lang.code);
                      setPage(1);
                    }}
                  >
                    {lang.label}
                  </button>
                ))}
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
        </div>

        {loading ? (
          <CinemaLoader message={`Loading ${topic.title}...`} />
        ) : (
          <>
            <div className="category_media_grid">
              {catalogItems.map((item, idx) => (
                <MovieCard key={`${item.id}-${idx}`} movie={item} />
              ))}
            </div>

            {hasMore && catalogItems.length > 0 && (
              <div className="load_more_container">
                <button
                  type="button"
                  className="load_more_btn"
                  disabled={loadingMore}
                  onClick={() => setPage((p) => p + 1)}
                >
                  {loadingMore
                    ? "Loading more..."
                    : `Load More ${mediaFilter === "tv" ? "Series" : "Movies"}`}
                </button>
              </div>
            )}
          </>
        )}
      </section>

      <Footer />
    </div>
  );
}
