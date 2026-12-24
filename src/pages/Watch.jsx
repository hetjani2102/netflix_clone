import React, { useEffect, useState, useRef } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  Play,
  RotateCw,
  Server,
  ChevronLeft,
  ChevronRight,
  Lightbulb,
  Maximize,
  Minimize,
  Languages,
  Plus,
  Check,
  ThumbsUp,
  Info,
  Star,
  Film,
  Tv,
  Captions,
  ShieldCheck,
  ShieldOff,
  ListVideo,
  X,
  RotateCw as RotateIcon,
} from "lucide-react";
import YouTube from "react-youtube";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import CustomCinemaPlayer from "../components/CustomCinemaPlayer";
import ToastContainer, { showToast } from "../components/Toast";
import api from "../services/api";
import { API_KEY } from "../services/requests";
import { pickOfficialTrailer } from "../utils/trailers";
import { getMediaQuality } from "../utils/quality";
import {
  getContinueWatching,
  saveProgress,
  addToWatchlist,
  removeFromWatchlist,
  isInWatchlist,
  toggleLike,
  isLiked,
} from "../services/storage";
import { fetchHealthyStreams } from "../services/backend";

const FALLBACK_EMBED_SERVERS = [
  {
    id: "cinemaos",
    shortName: "Server 1: CinemaOS",
    isEmbed: true,
    sandboxSupported: false,
    getUrl: (id, type, s, e) =>
      type === "tv"
        ? `https://cinemaos.tech/player/${id}/${s}/${e}`
        : `https://cinemaos.tech/player/${id}`,
  },
  {
    id: "vidnest",
    shortName: "Server 2: VidNest",
    isEmbed: true,
    sandboxSupported: false,
    getUrl: (id, type, s, e) =>
      type === "tv"
        ? `https://vidnest.fun/tv/${id}/${s}/${e}`
        : `https://vidnest.fun/movie/${id}`,
  },
  {
    id: "anyembed",
    shortName: "Server 3: AnyEmbed",
    isEmbed: true,
    sandboxSupported: false,
    getUrl: (id, type, s, e) =>
      type === "tv"
        ? `https://anyembed.xyz/embed/tmdb-tv-${id}/${s}/${e}`
        : `https://anyembed.xyz/embed/tmdb-movie-${id}`,
  },
  {
    id: "vidrock",
    shortName: "Server 4: VidRock",
    isEmbed: true,
    sandboxSupported: false,
    getUrl: (id, type, s, e) =>
      type === "tv"
        ? `https://vidrock.net/tv/${id}/${s}/${e}`
        : `https://vidrock.net/movie/${id}`,
  },
  {
    id: "mapple",
    shortName: "Server 5: Mapple",
    isEmbed: true,
    sandboxSupported: false,
    getUrl: (id, type, s, e) =>
      type === "tv"
        ? `https://mapple.fun/watch/tv/${id}-${s}-${e}`
        : `https://mapple.fun/watch/movie/${id}`,
  },
  {
    id: "vidsrc-su",
    shortName: "Server 6: VidSrc",
    tvOnly: true,
    isEmbed: true,
    sandboxSupported: false,
    getUrl: (id, type, s, e) => `https://vidsrc.su/embed/tv/${id}/${s}/${e}`,
  },
];

function getDefaultServersForType(mediaType) {
  return FALLBACK_EMBED_SERVERS.filter((srv) => !srv.tvOnly || mediaType === "tv");
}

const STATIC_PLAYER_MODES = [
  {
    id: "official",
    shortName: "Official Trailer",
    isEmbed: false,
  },
  {
    id: "custom",
    shortName: "Custom URL",
    isCustom: true,
  },
];

function Watch() {
  const { id, type: rawType } = useParams();
  const type = rawType === "tv" ? "tv" : "movie";
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const seasonParam = Number(searchParams.get("season")) || 1;
  const episodeParam = Number(searchParams.get("episode")) || 1;

  const [dynamicServers, setDynamicServers] = useState(() => getDefaultServersForType(type));
  const [checkingServers, setCheckingServers] = useState(false);
  const [selectedServer, setSelectedServer] = useState("cinemaos");
  const [reloadNonce, setReloadNonce] = useState(0);
  const [popupShield, setPopupShield] = useState(false);
  const [lightsOff, setLightsOff] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isExpandedView, setIsExpandedView] = useState(false);
  const [isLandscapeRotated, setIsLandscapeRotated] = useState(false);
  const [showFsControls, setShowFsControls] = useState(false);
  const [isMobileOrTablet, setIsMobileOrTablet] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(max-width: 1024px), (pointer: coarse)").matches
      : false
  );
  const [dismissedNotice, setDismissedNotice] = useState(false);
  const playerFrameRef = useRef(null);
  const fallingBackRef = useRef(false);
  const fsHideTimerRef = useRef(null);

  const [media, setMedia] = useState(null);
  const [imdbId, setImdbId] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [videoKey, setVideoKey] = useState(null);
  const [trailerLoaded, setTrailerLoaded] = useState(false);
  const [selectedSeasonView, setSelectedSeasonView] = useState(seasonParam);
  const [episodesList, setEpisodesList] = useState([]);
  const [episodesDrawerOpen, setEpisodesDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState("episodes"); // episodes | seasons
  const [inList, setInList] = useState(false);
  const [liked, setLiked] = useState(false);

  const [customVideoUrl, setCustomVideoUrl] = useState(
    "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4"
  );
  const [inputUrl, setInputUrl] = useState("");

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 1024px), (pointer: coarse)");
    const updateDevice = () => setIsMobileOrTablet(mq.matches);
    updateDevice();
    mq.addEventListener?.("change", updateDevice);
    return () => mq.removeEventListener?.("change", updateDevice);
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      const fsActive = Boolean(
        document.fullscreenElement || document.webkitFullscreenElement
      );
      setIsFullscreen(fsActive);
      if (!fsActive) {
        if (fallingBackRef.current) {
          fallingBackRef.current = false;
          return;
        }
        setIsLandscapeRotated(false);
        try {
          window.screen?.orientation?.unlock?.();
        } catch {
          // Ignore browsers without orientation unlock
        }
      }
    };
    document.addEventListener("fullscreenchange", onFsChange);
    document.addEventListener("webkitfullscreenchange", onFsChange);
    return () => {
      document.removeEventListener("fullscreenchange", onFsChange);
      document.removeEventListener("webkitfullscreenchange", onFsChange);
    };
  }, []);

  useEffect(() => {
    if (isExpandedView) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isExpandedView]);

  const revealFsControls = () => {
    setShowFsControls(true);
    if (fsHideTimerRef.current) clearTimeout(fsHideTimerRef.current);
    fsHideTimerRef.current = setTimeout(() => {
      setShowFsControls(false);
    }, 2500);
  };

  useEffect(() => {
    if (isFullscreen || isExpandedView) {
      revealFsControls();
    } else {
      if (fsHideTimerRef.current) clearTimeout(fsHideTimerRef.current);
      setShowFsControls(false);
    }
    return () => {
      if (fsHideTimerRef.current) clearTimeout(fsHideTimerRef.current);
    };
  }, [isFullscreen, isExpandedView]);

  const withTimeout = (promise, ms = 220) =>
    Promise.race([
      Promise.resolve(promise).catch(() => null),
      new Promise((resolve) => setTimeout(() => resolve(null), ms)),
    ]);

  const handleToggleFullscreen = async () => {
    const el = playerFrameRef.current;
    if (!el) return;

    const fsActive = Boolean(
      document.fullscreenElement || document.webkitFullscreenElement
    );

    if (fsActive) {
      fallingBackRef.current = false;
      try {
        if (document.exitFullscreen) await withTimeout(document.exitFullscreen(), 200);
        else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
      } catch {
        // Ignore exit error
      }
      setIsExpandedView(false);
      setIsLandscapeRotated(false);
      return;
    }

    if (isExpandedView) {
      setIsExpandedView(false);
      setIsLandscapeRotated(false);
      try {
        window.screen?.orientation?.unlock?.();
      } catch {
        // Ignore
      }
      return;
    }

    const isSmallOrTouch =
      window.matchMedia("(max-width: 960px), (pointer: coarse)").matches;

    if (isSmallOrTouch && window.innerHeight > window.innerWidth) {
      // Mobile/tablet in portrait: attempt native fullscreen + hardware landscape lock first (bounded so it never hangs)
      try {
        if (el.requestFullscreen) await withTimeout(el.requestFullscreen(), 220);
        else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
        if (window.screen?.orientation?.lock) {
          await withTimeout(window.screen.orientation.lock("landscape"), 220);
        }
      } catch {
        // Native fullscreen blocked (e.g. iOS Safari)
      }

      await new Promise((resolve) => setTimeout(resolve, 100));
      if (window.innerWidth > window.innerHeight) {
        return; // Real OS horizontal landscape fullscreen succeeded
      }

      // Still portrait (iOS Safari, rotation-locked device, or viewport emulator):
      // Exit native portrait fullscreen if open and apply rotated horizontal Theater Expand
      if (document.fullscreenElement || document.webkitFullscreenElement) {
        fallingBackRef.current = true;
        try {
          if (document.exitFullscreen) await withTimeout(document.exitFullscreen(), 200);
          else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
        } catch {
          // Ignore exit error
        }
      }
      setIsExpandedView(true);
      setIsLandscapeRotated(true);
      return;
    }

    // Desktop or already-landscape mobile/tablet
    try {
      if (el.requestFullscreen) {
        await withTimeout(el.requestFullscreen(), 250);
        if (document.fullscreenElement) {
          if (isSmallOrTouch && window.screen?.orientation?.lock) {
            await withTimeout(window.screen.orientation.lock("landscape"), 200);
          }
          return;
        }
      } else if (el.webkitRequestFullscreen) {
        el.webkitRequestFullscreen();
        return;
      }
    } catch {
      // Fallback to full-viewport CSS expansion
    }

    setIsExpandedView(true);
  };

  useEffect(() => {
    setSelectedSeasonView(seasonParam);
  }, [seasonParam]);

  useEffect(() => {
    setDismissedNotice(false);
    setDynamicServers(getDefaultServersForType(type));
    setSelectedServer("cinemaos");
    setInList(isInWatchlist(id));
    setLiked(isLiked(id));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [id, type]);

  useEffect(() => {
    let cancelled = false;
    let progressTimer = null;

    async function loadMedia() {
      setTrailerLoaded(false);
      setVideoKey(null);
      try {
        const detailEndpoint =
          type === "movie"
            ? `/movie/${id}?api_key=${API_KEY}&append_to_response=release_dates`
            : `/tv/${id}?api_key=${API_KEY}`;
        const [mediaRes, videosRes, recRes, extRes] = await Promise.all([
          api.get(detailEndpoint),
          api.get(`/${type}/${id}/videos?api_key=${API_KEY}`).catch(() => ({ data: { results: [] } })),
          api.get(`/${type}/${id}/recommendations?api_key=${API_KEY}`).catch(() => ({ data: { results: [] } })),
          api.get(`/${type}/${id}/external_ids?api_key=${API_KEY}`).catch(() => ({ data: {} })),
        ]);

        if (cancelled) return;
        const data = mediaRes.data;
        setMedia(data);
        setImdbId(extRes?.data?.imdb_id || null);
        setRecommendations((recRes.data?.results || []).filter((r) => r.poster_path || r.backdrop_path).slice(0, 10));

        const trailer = pickOfficialTrailer(videosRes.data?.results || []);
        if (trailer?.key) {
          setVideoKey(trailer.key);
        }
        setTrailerLoaded(true);

        // Preserve real tracked progress on same title/episode; otherwise start fresh at 2%
        const existing = getContinueWatching().find((m) => String(m.id) === String(id));
        const sameEpisode =
          type !== "tv" ||
          (existing?.currentSeason === seasonParam && existing?.currentEpisode === episodeParam);
        const startPercent =
          existing?.progressSource === "actual" && sameEpisode && existing?.progress
            ? Math.min(98, Math.max(2, Number(existing.progress)))
            : 2;

        const totalRuntimeMins =
          type === "movie"
            ? Number(data.runtime) || 110
            : Number(data.episode_run_time?.[0]) || 45;
        const sessionStartMs = Date.now();
        const baseWatchedMins = (startPercent / 100) * totalRuntimeMins;

        const payload = {
          ...data,
          media_type: type,
          currentSeason: seasonParam,
          currentEpisode: episodeParam,
          progressSource: "actual",
        };

        saveProgress(payload, startPercent);

        progressTimer = setInterval(() => {
          if (document.visibilityState !== "visible") return;
          const elapsedMins = (Date.now() - sessionStartMs) / 60000;
          const pct = Math.min(
            98,
            Math.max(2, Math.round(((baseWatchedMins + elapsedMins) / totalRuntimeMins) * 100))
          );
          if (pct > startPercent) {
            saveProgress(payload, pct);
          }
        }, 15000);
      } catch (err) {
        console.error("Failed to load media", err);
        setTrailerLoaded(true);
        showToast("Could not load title metadata", "error");
      }
    }

    loadMedia();
    return () => {
      cancelled = true;
      if (progressTimer) clearInterval(progressTimer);
    };
  }, [id, type, seasonParam, episodeParam]);

  // Probe backend stream health resolver for live responsive servers
  useEffect(() => {
    let cancelled = false;

    async function checkServers() {
      setCheckingServers(true);
      try {
        const res = await fetchHealthyStreams({
          id,
          type,
          season: seasonParam,
          episode: episodeParam,
          mobile: isMobileOrTablet,
        });
        if (cancelled) return;
        if (Array.isArray(res?.servers) && res.servers.length > 0) {
          const baseDefaults = getDefaultServersForType(type);
          const directStreams = res.servers
            .filter((srv) => srv.isDirect)
            .map((srv) => ({ ...srv, sandboxSupported: false }));

          const resolvedById = new Map(
            res.servers.filter((srv) => !srv.isDirect).map((srv) => [srv.id, srv])
          );

          // Always preserve all curated browser-verified embed servers so datacenter WAF blocks
          // on /api/streams never cause server buttons to disappear after initial render.
          const mergedEmbeds = baseDefaults.map((base, idx) => {
            const match = resolvedById.get(base.id);
            const displayName = match?.name || base.shortName.replace(/^Server \d+:\s*/, "");
            return {
              ...base,
              url: match?.url || base.getUrl(id, type, seasonParam, episodeParam),
              shortName: `Server ${directStreams.length + idx + 1}: ${displayName}`,
              sandboxSupported: false,
            };
          });

          const combined = [...directStreams, ...mergedEmbeds];
          setDynamicServers(combined);
          setSelectedServer((prev) => {
            if (prev === "official" || prev === "custom") return prev;
            return combined.some((s) => s.id === prev) ? prev : combined[0].id;
          });
        } else {
          setDynamicServers(getDefaultServersForType(type));
        }
      } catch {
        // Static deployment without /api/streams keeps verified fallback list
        if (!cancelled) setDynamicServers(getDefaultServersForType(type));
      } finally {
        if (!cancelled) setCheckingServers(false);
      }
    }

    checkServers();
    return () => {
      cancelled = true;
    };
  }, [id, type, seasonParam, episodeParam, isMobileOrTablet]);

  // Load episodes for selected season tab
  useEffect(() => {
    if (type !== "tv") return;
    let cancelled = false;

    async function loadSeason() {
      const sRes = await api
        .get(`/tv/${id}/season/${selectedSeasonView}?api_key=${API_KEY}`)
        .catch(() => null);
      if (!cancelled) {
        setEpisodesList(sRes?.data?.episodes || []);
      }
    }

    loadSeason();
    return () => {
      cancelled = true;
    };
  }, [id, type, selectedSeasonView]);

  const serversList = [...dynamicServers, ...STATIC_PLAYER_MODES];
  const activeServerObj =
    serversList.find((s) => s.id === selectedServer) || serversList[0];
  const titleText = media?.title || media?.name || "Now Playing";
  const releaseDate = media?.first_air_date || media?.release_date;
  const quality = getMediaQuality(media, type);
  const isUpcoming = quality.isUpcoming;

  const embedServers = serversList.filter((s) => s.isEmbed || s.isDirect);
  const tryNextServer = () => {
    const idx = embedServers.findIndex((s) => s.id === selectedServer);
    const next = embedServers[(idx + 1) % embedServers.length];
    if (next) {
      setSelectedServer(next.id);
      showToast(`Switched to ${next.shortName}`, "info");
    }
  };

  const seasons = (media?.seasons || []).filter((s) => s.season_number > 0);
  const currentEpData =
    selectedSeasonView === seasonParam
      ? episodesList.find((e) => e.episode_number === episodeParam)
      : null;

  const hasPrevEpisode = episodeParam > 1;
  const maxEpInSeason = episodesList.length > 0 ? episodesList[episodesList.length - 1].episode_number : 1;
  const hasNextEpisode = type === "tv" && selectedSeasonView === seasonParam && episodeParam < maxEpInSeason;

  const goToEpisode = (seasonNum, epNum) => {
    setSearchParams({ season: seasonNum, episode: epNum });
    showToast(`Playing S${seasonNum}:E${epNum}`, "success");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const togglePopupShield = (nextValue) => {
    const next = typeof nextValue === "boolean" ? nextValue : !popupShield;
    setPopupShield(next);
    showToast(
      next
        ? "Strict Sandbox ON — disable if player shows a sandbox error"
        : "Strict Sandbox OFF",
      "info"
    );
  };

  const handleServerChange = (serverId) => {
    setSelectedServer(serverId);
    const srv = serversList.find((s) => s.id === serverId);
    if (srv) showToast(`Switched to ${srv.shortName}`, "info");
  };

  const handleWatchlistToggle = () => {
    if (!media) return;
    if (inList) {
      removeFromWatchlist(media.id);
      setInList(false);
      showToast("Removed from My List", "info");
    } else {
      addToWatchlist({ ...media, media_type: type });
      setInList(true);
      showToast("Added to My List", "success");
    }
  };

  const handleLikeToggle = () => {
    const nowLiked = toggleLike(id);
    setLiked(nowLiked);
    showToast(nowLiked ? "Added to Liked titles" : "Removed like", "success");
  };

  const handleApplyCustomUrl = (e) => {
    e.preventDefault();
    if (inputUrl.trim()) {
      setCustomVideoUrl(inputUrl.trim());
      showToast("Loaded custom stream URL", "success");
    }
  };

  return (
    <div className={`watch_theater_page ${lightsOff ? "lights_off" : ""}`}>
      {!lightsOff && <Navbar />}
      <ToastContainer />

      {/* Top Theater Bar (Sits cleanly above the player, never blocking video controls) */}
      <div className="watch_topbar">
        <div className="watch_topbar_left">
          <button
            type="button"
            className="watch_back_btn"
            onClick={() => navigate(-1)}
          >
            <ArrowLeft size={16} /> Back
          </button>

          <div className="watch_title_meta">
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <h1>{titleText}</h1>
              {media && (
                <span className={`watch_quality_pill ${quality.isCam ? "cam" : quality.isUpcoming ? "soon" : "hd"}`}>
                  {quality.label}
                </span>
              )}
            </div>
            {type === "tv" ? (
              <span className="watch_ep_badge">
                Season {seasonParam} • Episode {episodeParam}
                {currentEpData?.name ? ` — ${currentEpData.name}` : ""}
              </span>
            ) : (
              <span className="watch_ep_badge">
                {(media?.release_date || "").slice(0, 4) || "Cinema Feature"}
                {media?.runtime ? ` • ${media.runtime} min` : ""}
              </span>
            )}
          </div>
        </div>

        <div className="watch_topbar_actions">
          {type === "tv" && (
            <button
              type="button"
              className={`watch_action_chip ${episodesDrawerOpen ? "active" : ""}`}
              onClick={() => {
                setDrawerTab("episodes");
                setEpisodesDrawerOpen(true);
              }}
              title="Open Episodes & Seasons drawer"
            >
              <ListVideo size={15} /> Episodes
            </button>
          )}

          {activeServerObj.isEmbed && activeServerObj.sandboxSupported !== false && (
            <button
              type="button"
              className={`watch_action_chip ${popupShield ? "active" : ""}`}
              onClick={() => togglePopupShield()}
              title="Optional strict iframe sandbox (keep OFF if embed host blocks sandbox)"
            >
              {popupShield ? <ShieldCheck size={15} /> : <ShieldOff size={15} />}
              {popupShield ? "Strict Sandbox: ON" : "Strict Sandbox: OFF"}
            </button>
          )}

          {isMobileOrTablet && (
            <button
              type="button"
              className={`watch_action_chip watch_mobile_tablet_only ${isFullscreen || isExpandedView ? "active" : ""}`}
              onClick={handleToggleFullscreen}
              title="Expand video player to horizontal fullscreen"
            >
              {isFullscreen || isExpandedView ? <Minimize size={15} /> : <Maximize size={15} />}
              {isFullscreen || isExpandedView ? "Exit Fullscreen" : "Fullscreen"}
            </button>
          )}

          <button
            type="button"
            className={`watch_action_chip ${lightsOff ? "active" : ""}`}
            onClick={() => setLightsOff(!lightsOff)}
          >
            <Lightbulb size={15} /> {lightsOff ? "Lights On" : "Lights Off"}
          </button>

          <button
            type="button"
            className="watch_action_chip"
            onClick={() => navigate(`/movie/${id}/${type}`)}
          >
            <Info size={15} /> Details
          </button>
        </div>
      </div>

      {/* Main Video Stage */}
      <div className="watch_stage_shell">
        {quality.isCam && !dismissedNotice && (
          <div className="watch_upcoming_notice">
            <span>
              <strong>CAM Print Notice:</strong> {titleText} is currently in theaters only, so
              streams are available in <strong>CAM Print</strong> quality until the Digital HD release.
            </span>
            <button
              type="button"
              className="watch_notice_dismiss"
              onClick={() => setDismissedNotice(true)}
            >
              Dismiss
            </button>
          </div>
        )}

        {isUpcoming && !dismissedNotice && selectedServer !== "official" && (
          <div className="watch_upcoming_notice">
            <span>
              <strong>Pre-release notice:</strong> {titleText} is scheduled for{" "}
              {releaseDate || "upcoming release"}. If full stream servers are not yet indexed,
              you can switch servers below or play the official trailer.
            </span>
            <div className="watch_upcoming_actions">
              <button
                type="button"
                className="watch_notice_btn"
                onClick={() => setSelectedServer("official")}
              >
                <Play size={13} fill="currentColor" /> Play Official Trailer
              </button>
              <button
                type="button"
                className="watch_notice_dismiss"
                onClick={() => setDismissedNotice(true)}
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        <div
          ref={playerFrameRef}
          className={`watch_player_frame ${isExpandedView ? "expanded_fullscreen" : ""} ${
            isLandscapeRotated ? "force_landscape" : ""
          }`}
          onMouseMove={() => {
            if (isFullscreen || isExpandedView) revealFsControls();
          }}
          onTouchStart={() => {
            if (isFullscreen || isExpandedView) revealFsControls();
          }}
        >
          {(isFullscreen || isExpandedView) && !showFsControls && (
            <div
              className="watch_fs_reveal_zone"
              onMouseEnter={revealFsControls}
              onClick={revealFsControls}
              onTouchStart={revealFsControls}
              aria-hidden="true"
            />
          )}

          {(isFullscreen || isExpandedView) && (
            <div
              className={`watch_exit_fs_bar ${showFsControls ? "visible" : ""}`}
              onMouseEnter={revealFsControls}
            >
              {isExpandedView && (
                <button
                  type="button"
                  className="watch_exit_fs_float secondary"
                  onClick={() => {
                    setIsLandscapeRotated((r) => !r);
                    revealFsControls();
                  }}
                  title="Switch Horizontal / Vertical screen orientation"
                >
                  <RotateIcon size={15} /> {isLandscapeRotated ? "Vertical" : "Horizontal"}
                </button>
              )}
              <button
                type="button"
                className="watch_exit_fs_float"
                onClick={handleToggleFullscreen}
                aria-label="Exit Fullscreen"
              >
                <Minimize size={16} /> Exit Fullscreen
              </button>
            </div>
          )}

          {activeServerObj.isEmbed && (
            <iframe
              key={`${selectedServer}-${id}-${type}-${seasonParam}-${episodeParam}-${reloadNonce}-${popupShield}`}
              src={
                activeServerObj.url ||
                activeServerObj.getUrl?.(id, type, seasonParam, episodeParam)
              }
              title={titleText}
              className="watch_iframe_player"
              allowFullScreen
              webkitallowfullscreen="true"
              mozallowfullscreen="true"
              referrerPolicy="strict-origin-when-cross-origin"
              sandbox={
                popupShield && activeServerObj.sandboxSupported !== false
                  ? "allow-scripts allow-same-origin allow-forms allow-presentation allow-orientation-lock"
                  : undefined
              }
              allow="accelerometer; autoplay; fullscreen *; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            />
          )}

          {selectedServer === "official" && (
            <div className="watch_youtube_box">
              {videoKey ? (
                <YouTube
                  videoId={videoKey}
                  opts={{
                    width: "100%",
                    height: "100%",
                    playerVars: {
                      autoplay: 1,
                      controls: 1,
                      cc_load_policy: 1,
                      cc_lang_pref: "en",
                      modestbranding: 1,
                      rel: 0,
                      origin: window.location.origin,
                    },
                  }}
                  className="watch_youtube_box"
                />
              ) : (
                <div className="video_loading_box">
                  {trailerLoaded ? (
                    <>
                      <p>No official trailer found for this title.</p>
                      <button
                        type="button"
                        className="watch_notice_btn"
                        onClick={() => setSelectedServer(embedServers[0]?.id || "cinemaos")}
                      >
                        Try Stream Server 1
                      </button>
                    </>
                  ) : (
                    <>
                      <div className="ott_spinner" />
                      <p>Loading official trailer...</p>
                    </>
                  )}
                </div>
              )}
            </div>
          )}

          {(activeServerObj.isCustom || activeServerObj.isDirect) && (
            <CustomCinemaPlayer
              src={activeServerObj.isDirect ? activeServerObj.url : customVideoUrl}
              onToggleFullscreen={handleToggleFullscreen}
              isParentFullscreen={isFullscreen || isExpandedView}
              showEpisodesButton={type === "tv"}
              onOpenEpisodes={() => {
                setDrawerTab("episodes");
                setEpisodesDrawerOpen(true);
              }}
              onApplyUrl={(url) => {
                setCustomVideoUrl(url);
                showToast("Loaded custom stream URL", "success");
              }}
            />
          )}
        </div>

        {activeServerObj.isEmbed && popupShield && activeServerObj.sandboxSupported !== false && (
          <div className="watch_shield_bar protected">
            <div className="watch_shield_text">
              <ShieldCheck size={15} />
              <span>
                <strong>Strict Sandbox Active:</strong> If this server shows &ldquo;can&apos;t be embedded in a sandboxed frame&rdquo;, turn Sandbox off.
              </span>
            </div>

            <div className="watch_shield_actions">
              <button
                type="button"
                className="watch_shield_btn"
                onClick={() => togglePopupShield(false)}
              >
                Disable Sandbox
              </button>
              <button
                type="button"
                className="watch_shield_btn secondary"
                onClick={tryNextServer}
              >
                Next Server →
              </button>
            </div>
          </div>
        )}

        {/* Server Grid & Player Controls Bar */}
        <div className="watch_server_bar">
          <div className="watch_server_section">
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px" }}>
              <span className="watch_server_label">
                <Server size={14} /> Streaming Servers
              </span>
              {checkingServers && (
                <span style={{ fontSize: "11px", color: "var(--text-secondary)" }}>
                  Checking live servers...
                </span>
              )}
            </div>
            <div className="watch_servers_grid">
              {serversList.map((srv) => (
                <button
                  key={srv.id}
                  type="button"
                  className={`watch_server_tile ${selectedServer === srv.id ? "active" : ""}`}
                  onClick={() => handleServerChange(srv.id)}
                >
                  {srv.shortName}
                </button>
              ))}
            </div>
          </div>

          <div className="watch_controls_footer">
            <div className="watch_quick_actions">
              {(activeServerObj.isEmbed || activeServerObj.isDirect) && (
                <>
                  {activeServerObj.isEmbed && (
                    <button
                      type="button"
                      className="watch_ctrl_chip"
                      onClick={() => setReloadNonce((n) => n + 1)}
                      title="Reload current server"
                    >
                      <RotateCw size={13} /> Reload
                    </button>
                  )}
                  <button
                    type="button"
                    className="watch_ctrl_chip"
                    onClick={tryNextServer}
                    title="Switch to next streaming server"
                  >
                    Next Server →
                  </button>
                  {isMobileOrTablet && (
                    <button
                      type="button"
                      className="watch_ctrl_chip watch_mobile_tablet_only"
                      onClick={handleToggleFullscreen}
                      title="Open player in horizontal fullscreen"
                    >
                      {isFullscreen || isExpandedView ? (
                        <Minimize size={13} />
                      ) : (
                        <Maximize size={13} />
                      )}
                      {isFullscreen || isExpandedView ? "Exit Fullscreen" : "Fullscreen"}
                    </button>
                  )}
                </>
              )}
              <a
                href={
                  imdbId
                    ? `https://www.opensubtitles.org/en/search2/sublanguageid-all/imdbid-${imdbId.replace(/^tt/, "")}`
                    : `https://www.opensubtitles.org/en/search2/sublanguageid-all/moviename-${encodeURIComponent(titleText)}`
                }
                target="_blank"
                rel="noopener noreferrer"
                className="watch_ctrl_chip"
                title="Download .srt subtitles"
              >
                <Captions size={14} /> Subtitles (.srt)
              </a>
            </div>

            {type === "tv" && (
              <div className="watch_ep_nav_group">
                <button
                  type="button"
                  className="watch_ep_nav_btn"
                  disabled={!hasPrevEpisode}
                  onClick={() => goToEpisode(seasonParam, episodeParam - 1)}
                >
                  <ChevronLeft size={15} /> Prev Ep
                </button>
                <button
                  type="button"
                  className="watch_ep_nav_btn"
                  disabled={!hasNextEpisode}
                  onClick={() => goToEpisode(seasonParam, episodeParam + 1)}
                >
                  Next Ep <ChevronRight size={15} />
                </button>
              </div>
            )}
          </div>
        </div>

        <p className="watch_subtitle_hint">
          If a server does not load right away, choose another server above or tap <strong>Reload</strong>.
        </p>
      </div>

      {/* Below Player: TV Episodes Picker + Title Overview + Recommendations */}
      <div className="watch_below_stage">
        {type === "tv" && (
          <section className="watch_episodes_panel">
            <div className="watch_panel_header">
              <h2>Episodes</h2>
              {seasons.length > 0 && (
                <div className="watch_seasons_tabs">
                  {seasons.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      className={`watch_season_tab ${selectedSeasonView === s.season_number ? "active" : ""}`}
                      onClick={() => setSelectedSeasonView(s.season_number)}
                    >
                      Season {s.season_number}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {episodesList.length > 0 ? (
              <div className="watch_episodes_grid">
                {episodesList.map((ep) => {
                  const isCurrent =
                    selectedSeasonView === seasonParam && ep.episode_number === episodeParam;
                  return (
                    <div
                      key={ep.id}
                      className={`watch_ep_card ${isCurrent ? "current" : ""}`}
                      onClick={() => goToEpisode(selectedSeasonView, ep.episode_number)}
                    >
                      <div className="watch_ep_thumb_wrap">
                        <img
                          src={
                            ep.still_path
                              ? `https://image.tmdb.org/t/p/w300${ep.still_path}`
                              : media?.backdrop_path
                              ? `https://image.tmdb.org/t/p/w300${media.backdrop_path}`
                              : "https://via.placeholder.com/300x169?text=Episode"
                          }
                          alt={ep.name}
                          loading="lazy"
                        />
                        <span className="watch_ep_num_pill">
                          E{ep.episode_number} {isCurrent ? "• Playing" : ""}
                        </span>
                      </div>
                      <div className="watch_ep_card_body">
                        <h4>{ep.name}</h4>
                        <p>{ep.overview || "Stream this episode in HD."}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p style={{ color: "var(--text-secondary)", fontSize: "14px" }}>
                Loading episodes for Season {selectedSeasonView}...
              </p>
            )}
          </section>
        )}

        {/* Title Overview Card */}
        {media && (
          <section className="watch_info_card">
            {media.poster_path && (
              <img
                src={`https://image.tmdb.org/t/p/w300${media.poster_path}`}
                alt={titleText}
                className="watch_info_poster"
              />
            )}
            <div className="watch_info_text">
              <h2>{titleText}</h2>
              <div className="watch_info_meta">
                <span className="match_score">
                  <Star size={14} fill="currentColor" /> {(media.vote_average || 7.8).toFixed(1)}
                </span>
                <span>•</span>
                <span>
                  {type === "tv" ? <Tv size={14} style={{ verticalAlign: "-2px" }} /> : <Film size={14} style={{ verticalAlign: "-2px" }} />}{" "}
                  {type === "tv" ? "TV Series" : "Movie"}
                </span>
                <span>•</span>
                <span className={`watch_quality_pill ${quality.isCam ? "cam" : quality.isUpcoming ? "soon" : "hd"}`}>
                  {quality.label}
                </span>
                <span>•</span>
                <span>{(media.release_date || media.first_air_date || "").slice(0, 4)}</span>
                {media.genres?.slice(0, 4).map((g) => (
                  <span key={g.id} className="genre_pill">
                    {g.name}
                  </span>
                ))}
              </div>
              <p className="watch_info_overview">
                {media.overview || "No synopsis available for this title."}
              </p>
              <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                <button
                  type="button"
                  className={`watch_action_chip ${inList ? "active" : ""}`}
                  onClick={handleWatchlistToggle}
                >
                  {inList ? <Check size={15} /> : <Plus size={15} />}
                  {inList ? "In My List" : "Add to My List"}
                </button>
                <button
                  type="button"
                  className={`watch_action_chip ${liked ? "active" : ""}`}
                  onClick={handleLikeToggle}
                >
                  <ThumbsUp size={15} /> {liked ? "Liked" : "Like"}
                </button>
              </div>
            </div>
          </section>
        )}

        {/* More Like This Recommendations */}
        {recommendations.length > 0 && (
          <section className="watch_episodes_panel">
            <div className="watch_panel_header">
              <h2>More Like This</h2>
            </div>
            <div className="category_media_grid">
              {recommendations.map((item) => {
                const recType = item.media_type === "tv" || item.first_air_date ? "tv" : "movie";
                return (
                  <div
                    key={item.id}
                    className="cinema_card"
                    onClick={() => navigate(`/watch/${item.id}/${recType}`)}
                  >
                    <div className="card_visual_box">
                      <img
                        src={`https://image.tmdb.org/t/p/w400${item.poster_path || item.backdrop_path}`}
                        alt={item.title || item.name}
                        className="card_visual_img"
                        loading="lazy"
                      />
                    </div>
                    <div className="card_info_box">
                      <h4 className="card_movie_title">{item.title || item.name}</h4>
                      <div className="card_meta_row">
                        <span className="card_rating_pill">
                          <Star size={11} className="star_icon" fill="currentColor" />{" "}
                          {(item.vote_average || 7.5).toFixed(1)}
                        </span>
                        <span className="card_meta_divider">•</span>
                        <span className="card_meta_genre">
                          {recType === "tv" ? "TV Series" : "Movie"}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>

      {/* Slide-Over Episodes & Seasons Drawer (Series) */}
      {type === "tv" && episodesDrawerOpen && (
        <div
          className="watch_ep_drawer_backdrop"
          onClick={() => setEpisodesDrawerOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Episodes and Seasons"
        >
          <aside
            className="watch_ep_drawer"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="watch_ep_drawer_header">
              <div className="watch_ep_drawer_tabs">
                <button
                  type="button"
                  className={`watch_ep_drawer_tab ${drawerTab === "episodes" ? "active" : ""}`}
                  onClick={() => setDrawerTab("episodes")}
                >
                  EPISODES
                </button>
                <button
                  type="button"
                  className={`watch_ep_drawer_tab ${drawerTab === "seasons" ? "active" : ""}`}
                  onClick={() => setDrawerTab("seasons")}
                >
                  SEASONS
                </button>
              </div>
              <button
                type="button"
                className="watch_ep_drawer_close"
                onClick={() => setEpisodesDrawerOpen(false)}
                aria-label="Close episodes drawer"
              >
                <X size={18} />
              </button>
            </div>

            {drawerTab === "episodes" ? (
              <div className="watch_ep_drawer_body">
                {seasons.length > 0 && (
                  <div className="watch_drawer_season_chips">
                    {seasons.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        className={`watch_drawer_season_chip ${
                          selectedSeasonView === s.season_number ? "active" : ""
                        }`}
                        onClick={() => setSelectedSeasonView(s.season_number)}
                      >
                        S{String(s.season_number).padStart(2, "0")}
                      </button>
                    ))}
                  </div>
                )}

                <p className="watch_drawer_summary">
                  Season {selectedSeasonView} • {episodesList.length} episodes
                </p>

                <div className="watch_drawer_ep_list">
                  {episodesList.map((ep) => {
                    const isCurrent =
                      selectedSeasonView === seasonParam && ep.episode_number === episodeParam;
                    return (
                      <button
                        key={ep.id}
                        type="button"
                        className={`watch_drawer_ep_row ${isCurrent ? "active" : ""}`}
                        onClick={() => {
                          goToEpisode(selectedSeasonView, ep.episode_number);
                          setEpisodesDrawerOpen(false);
                        }}
                      >
                        <img
                          src={
                            ep.still_path
                              ? `https://image.tmdb.org/t/p/w300${ep.still_path}`
                              : media?.backdrop_path
                              ? `https://image.tmdb.org/t/p/w300${media.backdrop_path}`
                              : "https://via.placeholder.com/160x90?text=EP"
                          }
                          alt={ep.name}
                          loading="lazy"
                        />
                        <div className="watch_drawer_ep_info">
                          <div className="watch_drawer_ep_head">
                            <strong>
                              {String(ep.episode_number).padStart(2, "0")} {ep.name}
                            </strong>
                            <span>{ep.runtime ? `${ep.runtime}m` : ""}</span>
                          </div>
                          <p>{ep.overview || "Stream this episode."}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="watch_ep_drawer_body">
                <div className="watch_drawer_ep_list">
                  {seasons.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      className={`watch_drawer_ep_row ${
                        selectedSeasonView === s.season_number ? "active" : ""
                      }`}
                      onClick={() => {
                        setSelectedSeasonView(s.season_number);
                        setDrawerTab("episodes");
                      }}
                    >
                      <img
                        src={
                          s.poster_path
                            ? `https://image.tmdb.org/t/p/w200${s.poster_path}`
                            : media?.poster_path
                            ? `https://image.tmdb.org/t/p/w200${media.poster_path}`
                            : "https://via.placeholder.com/120x160?text=Season"
                        }
                        alt={s.name}
                        loading="lazy"
                      />
                      <div className="watch_drawer_ep_info">
                        <div className="watch_drawer_ep_head">
                          <strong>{s.name || `Season ${s.season_number}`}</strong>
                          <span>{s.episode_count} eps</span>
                        </div>
                        <p>{s.overview || `Browse all episodes in Season ${s.season_number}.`}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </aside>
        </div>
      )}

      {!lightsOff && <Footer />}
    </div>
  );
}

export default Watch;
