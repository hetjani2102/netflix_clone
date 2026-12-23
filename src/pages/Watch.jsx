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

const AUDIO_PREFS = [
  { code: "auto", label: "Auto / Original", subLang: "all" },
  { code: "hi", label: "Hindi", subLang: "hin" },
  { code: "en", label: "English", subLang: "eng" },
  { code: "ta", label: "Tamil", subLang: "tam" },
  { code: "te", label: "Telugu", subLang: "tel" },
];

const SERVERS = [
  {
    id: "vidlink",
    shortName: "Server 1: VidLink HD",
    badge: "Multi-Audio",
    isEmbed: true,
    sandboxSupported: false,
    getUrl: (id, type, s, e) =>
      type === "tv"
        ? `https://vidlink.pro/tv/${id}/${s}/${e}?primaryColor=f59e0b`
        : `https://vidlink.pro/movie/${id}?primaryColor=f59e0b`,
  },
  {
    id: "vidfast",
    shortName: "Server 2: VidFast Pro",
    badge: "Multi-Audio",
    isEmbed: true,
    sandboxSupported: false,
    getUrl: (id, type, s, e) =>
      type === "tv"
        ? `https://vidfast.pro/tv/${id}/${s}/${e}?theme=f59e0b`
        : `https://vidfast.pro/movie/${id}?theme=f59e0b`,
  },
  {
    id: "vidsrc-su",
    shortName: "Server 3: VidSrc SU",
    badge: "Multi-Audio",
    isEmbed: true,
    sandboxSupported: false,
    getUrl: (id, type, s, e) =>
      type === "tv"
        ? `https://vidsrc.su/embed/tv/${id}/${s}/${e}`
        : `https://vidsrc.su/embed/movie/${id}`,
  },
  {
    id: "vidsrc-me",
    shortName: "Server 4: VidSrc ME",
    badge: "HD • CC",
    isEmbed: true,
    sandboxSupported: false,
    getUrl: (id, type, s, e, lang = "en") => {
      const dsLang = lang === "auto" ? "en" : lang;
      return type === "tv"
        ? `https://vidsrc.me/embed/tv?tmdb=${id}&season=${s}&episode=${e}&ds_lang=${dsLang}`
        : `https://vidsrc.me/embed/movie?tmdb=${id}&ds_lang=${dsLang}`;
    },
  },
  {
    id: "2embed",
    shortName: "Server 5: 2Embed",
    badge: "Multi-Host",
    isEmbed: true,
    sandboxSupported: false,
    getUrl: (id, type, s, e) =>
      type === "tv"
        ? `https://www.2embed.cc/embedtv/${id}&s=${s}&e=${e}`
        : `https://www.2embed.cc/embed/${id}`,
  },
  {
    id: "official",
    shortName: "Official Trailer",
    badge: "No Ads",
    isAdFree: true,
    isEmbed: false,
  },
  {
    id: "custom",
    shortName: "Custom URL",
    badge: "No Ads • Multi-Audio",
    isAdFree: true,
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

  const [selectedServer, setSelectedServer] = useState("vidlink");
  const [reloadNonce, setReloadNonce] = useState(0);
  const [popupShield, setPopupShield] = useState(false);
  const [lightsOff, setLightsOff] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isExpandedView, setIsExpandedView] = useState(false);
  const [isLandscapeRotated, setIsLandscapeRotated] = useState(false);
  const [audioPref, setAudioPref] = useState(
    () => localStorage.getItem("movieshub_audio_pref") || "auto"
  );
  const [dismissedNotice, setDismissedNotice] = useState(false);
  const playerFrameRef = useRef(null);
  const fallingBackRef = useRef(false);

  const [media, setMedia] = useState(null);
  const [imdbId, setImdbId] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [videoKey, setVideoKey] = useState(null);
  const [trailerLoaded, setTrailerLoaded] = useState(false);
  const [selectedSeasonView, setSelectedSeasonView] = useState(seasonParam);
  const [episodesList, setEpisodesList] = useState([]);
  const [inList, setInList] = useState(false);
  const [liked, setLiked] = useState(false);

  const [customVideoUrl, setCustomVideoUrl] = useState(
    "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4"
  );
  const [inputUrl, setInputUrl] = useState("");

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

  const handleAudioPrefChange = (code) => {
    setAudioPref(code);
    localStorage.setItem("movieshub_audio_pref", code);
    const chosen = AUDIO_PREFS.find((a) => a.code === code);
    if (chosen) {
      showToast(
        code === "auto"
          ? "Audio preference set to Original / Auto"
          : `Audio preference: ${chosen.label} (use player gear on Server 1–5 if available)`,
        "info"
      );
    }
  };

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

  const activeServerObj = SERVERS.find((s) => s.id === selectedServer) || SERVERS[0];
  const titleText = media?.title || media?.name || "Now Playing";
  const releaseDate = media?.first_air_date || media?.release_date;
  const quality = getMediaQuality(media, type);
  const isUpcoming = quality.isUpcoming;

  const embedServers = SERVERS.filter((s) => s.isEmbed);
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
    const srv = SERVERS.find((s) => s.id === serverId);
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

          <button
            type="button"
            className={`watch_action_chip ${isFullscreen || isExpandedView ? "active" : ""}`}
            onClick={handleToggleFullscreen}
            title="Expand video player to fullscreen (works on Mobile & Tablet)"
          >
            {isFullscreen || isExpandedView ? <Minimize size={15} /> : <Maximize size={15} />}
            {isFullscreen || isExpandedView ? "Exit Fullscreen" : "Fullscreen"}
          </button>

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
        >
          {(isFullscreen || isExpandedView) && (
            <div className="watch_exit_fs_bar">
              {isExpandedView && (
                <button
                  type="button"
                  className="watch_exit_fs_float secondary"
                  onClick={() => setIsLandscapeRotated((r) => !r)}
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
              key={`${selectedServer}-${id}-${type}-${seasonParam}-${episodeParam}-${reloadNonce}-${popupShield}-${audioPref}`}
              src={activeServerObj.getUrl(id, type, seasonParam, episodeParam, audioPref)}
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
                      cc_lang_pref: audioPref === "auto" ? "en" : audioPref,
                      hl: audioPref === "auto" ? "en" : audioPref,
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
                        onClick={() => setSelectedServer("vidlink")}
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

          {activeServerObj.isCustom && (
            <CustomCinemaPlayer
              src={customVideoUrl}
              preferredAudioLang={audioPref}
              onToggleFullscreen={handleToggleFullscreen}
              isParentFullscreen={isFullscreen || isExpandedView}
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

        {/* Server Switcher & Episode Controls Bar */}
        <div className="watch_server_bar">
          <div className="watch_server_group">
            <span className="watch_server_label">
              <Server size={14} /> Streaming Servers:
            </span>
            {SERVERS.map((srv) => (
              <button
                key={srv.id}
                type="button"
                className={`watch_server_pill ${selectedServer === srv.id ? "active" : ""}`}
                onClick={() => handleServerChange(srv.id)}
              >
                <span>{srv.shortName}</span>
                {srv.badge && (
                  <span className={`watch_server_pill_tag ${srv.isAdFree ? "adfree" : ""}`}>
                    {srv.badge}
                  </span>
                )}
              </button>
            ))}
            {activeServerObj.isEmbed && (
              <>
                <button
                  type="button"
                  className="watch_server_pill"
                  onClick={() => setReloadNonce((n) => n + 1)}
                  title="Reload current server"
                >
                  <RotateCw size={12} style={{ marginRight: 4, verticalAlign: "-1px" }} />
                  Reload
                </button>
                <button
                  type="button"
                  className="watch_server_pill"
                  onClick={tryNextServer}
                  title="Switch to next streaming server if this one doesn't play"
                >
                  Next Server →
                </button>
                <button
                  type="button"
                  className="watch_server_pill"
                  onClick={handleToggleFullscreen}
                  title="Open player in horizontal landscape fullscreen"
                >
                  {isFullscreen || isExpandedView ? (
                    <Minimize size={12} style={{ marginRight: 4, verticalAlign: "-1px" }} />
                  ) : (
                    <Maximize size={12} style={{ marginRight: 4, verticalAlign: "-1px" }} />
                  )}
                  {isFullscreen || isExpandedView ? "Exit Fullscreen" : "Fullscreen"}
                </button>
              </>
            )}
            <a
              href={
                imdbId
                  ? `https://www.opensubtitles.org/en/search2/sublanguageid-${
                      AUDIO_PREFS.find((a) => a.code === audioPref)?.subLang || "all"
                    }/imdbid-${imdbId.replace(/^tt/, "")}`
                  : `https://www.opensubtitles.org/en/search2/sublanguageid-${
                      AUDIO_PREFS.find((a) => a.code === audioPref)?.subLang || "all"
                    }/moviename-${encodeURIComponent(titleText)}`
              }
              target="_blank"
              rel="noopener noreferrer"
              className="watch_server_pill"
              title="Download .srt subtitles if needed"
            >
              <Captions size={13} style={{ marginRight: 5, verticalAlign: "-2px" }} />
              Download .srt Subtitles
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

        {/* Preferred Audio / Language Bar */}
        <div className="watch_audio_bar">
          <div className="watch_server_group">
            <span className="watch_server_label">
              <Languages size={14} /> Audio Language:
            </span>
            {AUDIO_PREFS.map((lang) => (
              <button
                key={lang.code}
                type="button"
                className={`watch_audio_pill ${audioPref === lang.code ? "active" : ""}`}
                onClick={() => handleAudioPrefChange(lang.code)}
              >
                {lang.label}
              </button>
            ))}
            {media?.original_language && (
              <span className="watch_orig_lang_badge">
                Original: {media.original_language.toUpperCase()}
              </span>
            )}
          </div>
        </div>

        <p className="watch_subtitle_hint">
          <Languages size={14} style={{ verticalAlign: "-2px", marginRight: 6 }} />
          <strong>Hindi &amp; Multi-Audio:</strong> On <code>Server 1–3</code>, tap the{" "}
          <strong>Audio / Gear icon</strong> inside the player to pick Hindi or other dubbed tracks (when hosted for that title).{" "}
          <strong>Ad-Free Playback:</strong> External servers (<code>Server 1–5</code>) manage their own popups; use{" "}
          <code>Official Trailer</code> or <code>Custom URL</code> for guaranteed zero-popup playback with built-in audio track switching.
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

      {!lightsOff && <Footer />}
    </div>
  );
}

export default Watch;
