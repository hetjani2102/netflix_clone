import React, { useState, useRef, useEffect } from "react";
import Hls from "hls.js";
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  Settings,
  Captions,
  ChevronRight,
  ChevronLeft,
  X,
  Upload,
  Check,
  Lock,
  Unlock,
  PictureInPicture2,
  Maximize2,
  Mic,
  ListVideo,
} from "lucide-react";
import { showToast } from "./Toast";

function srtToVtt(srtText) {
  const normalized = srtText.replace(/\r+/g, "");
  const converted = normalized.replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g, "$1.$2");
  return `WEBVTT\n\n${converted}`;
}

function formatTime(sec) {
  if (!Number.isFinite(sec)) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s < 10 ? "0" : ""}${s}`;
}

function CustomCinemaPlayer({
  src,
  onApplyUrl,
  preferredAudioLang = "auto",
  onToggleFullscreen,
  isParentFullscreen,
  onOpenEpisodes,
  showEpisodesButton = false,
}) {
  const videoRef = useRef(null);
  const hlsRef = useRef(null);
  const containerRef = useRef(null);
  const fileInputRef = useRef(null);

  const [inputUrl, setInputUrl] = useState("");
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [fitMode, setFitMode] = useState("contain"); // contain | cover | fill

  // Settings, Audio & Captions Popups
  const [openMenu, setOpenMenu] = useState(null); // null | "settings" | "captions" | "audio"
  const [settingsSubmenu, setSettingsSubmenu] = useState("main"); // main | quality | speed | picture | audio
  const [captionsTab, setCaptionsTab] = useState("subtitles"); // subtitles | style

  const [quality, setQuality] = useState("Auto");
  const [hlsLevels, setHlsLevels] = useState([]); // [{ index, label }]
  const [audioTracks, setAudioTracks] = useState([]); // [{ id, label, lang }]
  const [activeAudioIndex, setActiveAudioIndex] = useState(-1);
  const [speed, setSpeed] = useState(1);
  const [pictureMode, setPictureMode] = useState("Original");
  const [audioBoost, setAudioBoost] = useState(false);

  const [subtitleTrackUrl, setSubtitleTrackUrl] = useState(null);
  const [subtitleLabel, setSubtitleLabel] = useState("Off");
  const [captionsEnabled, setCaptionsEnabled] = useState(false);
  const [captionSize, setCaptionSize] = useState("Medium");

  useEffect(() => {
    const syncFs = () => {
      const active = Boolean(
        document.fullscreenElement || document.webkitFullscreenElement
      );
      setIsFullscreen(active);
      if (!active) {
        try {
          window.screen?.orientation?.unlock?.();
        } catch {
          // Ignore browsers without orientation unlock
        }
      }
    };
    document.addEventListener("fullscreenchange", syncFs);
    document.addEventListener("webkitfullscreenchange", syncFs);
    return () => {
      document.removeEventListener("fullscreenchange", syncFs);
      document.removeEventListener("webkitfullscreenchange", syncFs);
    };
  }, []);

  const syncHlsAudioTracks = (hls) => {
    const tracks = (hls?.audioTracks || []).map((t, idx) => ({
      id: typeof t.id === "number" ? t.id : idx,
      label: t.name || t.lang || `Audio ${idx + 1}`,
      lang: (t.lang || "").toLowerCase(),
    }));
    setAudioTracks(tracks);
    if (tracks.length > 0) {
      let chosen = typeof hls.audioTrack === "number" && hls.audioTrack >= 0 ? hls.audioTrack : 0;
      if (preferredAudioLang && preferredAudioLang !== "auto") {
        const pref = preferredAudioLang.toLowerCase();
        const matchIdx = tracks.findIndex(
          (t) =>
            t.lang === pref ||
            t.lang.startsWith(pref) ||
            (pref === "hi" && /hin|hindi/i.test(`${t.lang} ${t.label}`)) ||
            (pref === "en" && /eng|english/i.test(`${t.lang} ${t.label}`)) ||
            (pref === "ta" && /tam|tamil/i.test(`${t.lang} ${t.label}`)) ||
            (pref === "te" && /tel|telugu/i.test(`${t.lang} ${t.label}`))
        );
        if (matchIdx >= 0) {
          hls.audioTrack = matchIdx;
          chosen = matchIdx;
        }
      }
      setActiveAudioIndex(chosen);
    } else {
      setActiveAudioIndex(-1);
    }
  };

  // Attach HLS.js for .m3u8 streams or native src for .mp4 / Safari HLS
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !src) return;

    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }
    setHlsLevels([]);
    setAudioTracks([]);
    setActiveAudioIndex(-1);
    setQuality("Auto");

    const isHls = /\.m3u8(\?|$)/i.test(src);

    if (isHls && Hls.isSupported()) {
      const hls = new Hls({ enableWorker: true });
      hlsRef.current = hls;
      hls.loadSource(src);
      hls.attachMedia(video);

      hls.on(Hls.Events.MANIFEST_PARSED, (_, data) => {
        const levels = (data?.levels || [])
          .map((lvl, idx) => ({
            index: idx,
            label: lvl.height ? `${lvl.height}p` : `Level ${idx + 1}`,
          }))
          .filter((item, idx, arr) => arr.findIndex((x) => x.label === item.label) === idx);
        setHlsLevels(levels);
        syncHlsAudioTracks(hls);
        video.play().catch(() => {});
      });

      hls.on(Hls.Events.AUDIO_TRACKS_UPDATED, () => {
        syncHlsAudioTracks(hls);
      });

      hls.on(Hls.Events.AUDIO_TRACK_SWITCHED, (_, data) => {
        if (typeof data?.id === "number") setActiveAudioIndex(data.id);
      });

      hls.on(Hls.Events.ERROR, (_, data) => {
        if (data?.fatal) {
          showToast("Stream error — verify the .m3u8 URL allows playback", "error");
        }
      });

      return () => {
        hls.destroy();
        if (hlsRef.current === hls) hlsRef.current = null;
      };
    }

    video.src = src;
    video.load();
    video.play().catch(() => {});
    return undefined;
  }, [src]);

  useEffect(() => {
    if (hlsRef.current && hlsRef.current.audioTracks?.length > 0) {
      syncHlsAudioTracks(hlsRef.current);
    }
  }, [preferredAudioLang]);

  useEffect(() => {
    return () => {
      if (subtitleTrackUrl) URL.revokeObjectURL(subtitleTrackUrl);
    };
  }, [subtitleTrackUrl]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = speed;
    }
  }, [speed]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !video.textTracks || video.textTracks.length === 0) return;
    for (let i = 0; i < video.textTracks.length; i++) {
      video.textTracks[i].mode = captionsEnabled ? "showing" : "hidden";
    }
  }, [captionsEnabled, subtitleTrackUrl]);

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      v.play().catch(() => {});
    } else {
      v.pause();
    }
  };

  const toggleMute = () => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = !v.muted;
    setIsMuted(v.muted);
  };

  const handleVolume = (e) => {
    const val = Number(e.target.value);
    setVolume(val);
    if (videoRef.current) {
      videoRef.current.volume = val;
      videoRef.current.muted = val === 0;
      setIsMuted(val === 0);
    }
  };

  const handleSeek = (e) => {
    const val = Number(e.target.value);
    if (videoRef.current) {
      videoRef.current.currentTime = val;
      setCurrentTime(val);
    }
  };

  const toggleFullscreen = async () => {
    if (onToggleFullscreen) {
      onToggleFullscreen();
      return;
    }
    const el = containerRef.current;
    if (!el) return;
    if (!document.fullscreenElement && !document.webkitFullscreenElement) {
      try {
        if (el.requestFullscreen) await el.requestFullscreen();
        else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
        await window.screen?.orientation?.lock?.("landscape").catch(() => {});
      } catch {
        // Ignore fullscreen errors on restricted browsers
      }
    } else {
      try {
        if (document.exitFullscreen) await document.exitFullscreen();
        else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
      } catch {
        // Ignore
      }
    }
  };

  const handleSubtitleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const isVtt = file.name.toLowerCase().endsWith(".vtt") || text.trim().startsWith("WEBVTT");
    const vttContent = isVtt ? text : srtToVtt(text);
    const blob = new Blob([vttContent], { type: "text/vtt" });
    const url = URL.createObjectURL(blob);

    if (subtitleTrackUrl) URL.revokeObjectURL(subtitleTrackUrl);
    setSubtitleTrackUrl(url);
    setSubtitleLabel(file.name.replace(/\.(srt|vtt)$/i, ""));
    setCaptionsEnabled(true);
    showToast(`Loaded subtitles: ${file.name}`, "success");
  };

  const pictureFilter =
    pictureMode === "Cinema"
      ? "contrast(1.08) saturate(1.12)"
      : pictureMode === "Vivid"
      ? "contrast(1.12) saturate(1.25) brightness(1.04)"
      : "none";

  const cycleFitMode = () => {
    setFitMode((prev) => {
      const next = prev === "contain" ? "cover" : prev === "cover" ? "fill" : "contain";
      const label = next === "contain" ? "Fit" : next === "cover" ? "Zoom" : "Stretch";
      showToast(`Screen Fit: ${label}`, "info");
      return next;
    });
  };

  const togglePiP = async () => {
    const v = videoRef.current;
    if (!v) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else if (document.pictureInPictureEnabled && v.requestPictureInPicture) {
        await v.requestPictureInPicture();
      } else {
        showToast("Picture-in-Picture is not supported in this browser", "info");
      }
    } catch {
      showToast("Play video first to use Picture-in-Picture", "info");
    }
  };

  const activeAudioObj = audioTracks.find((t) => t.id === activeAudioIndex);
  const activeAudioShort = (
    activeAudioObj?.lang ||
    activeAudioObj?.label ||
    "AUD"
  )
    .slice(0, 3)
    .toUpperCase();

  const handleUrlSubmit = (e) => {
    e.preventDefault();
    if (inputUrl.trim() && onApplyUrl) {
      onApplyUrl(inputUrl.trim());
    }
  };

  return (
    <div className="cinema_custom_player" ref={containerRef}>
      <div className={`cinema_video_stage caption_size_${captionSize.toLowerCase()}`}>
        <video
          ref={videoRef}
          playsInline
          onClick={() => {
            if (!isLocked) togglePlay();
          }}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onTimeUpdate={() => setCurrentTime(videoRef.current?.currentTime || 0)}
          onLoadedMetadata={() => setDuration(videoRef.current?.duration || 0)}
          className="cinema_html5_video"
          style={{ filter: pictureFilter, objectFit: fitMode }}
        >
          {subtitleTrackUrl && (
            <track
              kind="subtitles"
              label={subtitleLabel}
              srcLang="en"
              src={subtitleTrackUrl}
              default
            />
          )}
        </video>

        {/* Settings Popup */}
        {openMenu === "settings" && (
          <div className="cinema_popup_card" onClick={(e) => e.stopPropagation()}>
            <div className="cinema_popup_header">
              {settingsSubmenu === "main" ? (
                <h4>Player Settings</h4>
              ) : (
                <button
                  type="button"
                  className="cinema_popup_back"
                  onClick={() => setSettingsSubmenu("main")}
                >
                  <ChevronLeft size={16} />
                  <span style={{ textTransform: "capitalize" }}>{settingsSubmenu}</span>
                </button>
              )}
              <button
                type="button"
                className="cinema_popup_close"
                onClick={() => setOpenMenu(null)}
              >
                <X size={16} />
              </button>
            </div>

            {settingsSubmenu === "main" && (
              <div className="cinema_popup_list">
                <button
                  type="button"
                  className="cinema_popup_row"
                  onClick={() => setSettingsSubmenu("quality")}
                >
                  <span>Quality</span>
                  <span className="cinema_popup_val">
                    {quality} <ChevronRight size={15} />
                  </span>
                </button>
                <button
                  type="button"
                  className="cinema_popup_row"
                  onClick={() => setSettingsSubmenu("speed")}
                >
                  <span>Playback Speed</span>
                  <span className="cinema_popup_val">
                    {speed}× <ChevronRight size={15} />
                  </span>
                </button>
                <button
                  type="button"
                  className="cinema_popup_row"
                  onClick={() => setSettingsSubmenu("picture")}
                >
                  <span>Picture Mode</span>
                  <span className="cinema_popup_val">
                    {pictureMode} <ChevronRight size={15} />
                  </span>
                </button>
                <button
                  type="button"
                  className="cinema_popup_row"
                  onClick={() => setSettingsSubmenu("audio")}
                >
                  <span>Audio Language</span>
                  <span className="cinema_popup_val">
                    {audioTracks.find((t) => t.id === activeAudioIndex)?.label || "Default"}{" "}
                    <ChevronRight size={15} />
                  </span>
                </button>
                <button
                  type="button"
                  className="cinema_popup_row"
                  onClick={() => setAudioBoost((b) => !b)}
                >
                  <span>Audio+ Clarity</span>
                  <span className={`cinema_popup_pill ${audioBoost ? "on" : ""}`}>
                    {audioBoost ? "On" : "Off"}
                  </span>
                </button>
              </div>
            )}

            {settingsSubmenu === "audio" && (
              <div className="cinema_popup_list">
                {audioTracks.length > 0 ? (
                  audioTracks.map((track, idx) => (
                    <button
                      key={track.id}
                      type="button"
                      className={`cinema_popup_option ${activeAudioIndex === idx ? "active" : ""}`}
                      onClick={() => {
                        if (hlsRef.current) hlsRef.current.audioTrack = idx;
                        setActiveAudioIndex(idx);
                        setSettingsSubmenu("main");
                      }}
                    >
                      <span>{track.label}</span>
                      {activeAudioIndex === idx && <Check size={15} />}
                    </button>
                  ))
                ) : (
                  <p style={{ fontSize: "12px", color: "var(--text-secondary)", padding: "8px 4px", margin: 0 }}>
                    This video stream only contains a single built-in audio track. Load a multi-audio .m3u8 playlist to switch between Hindi, English, and other languages.
                  </p>
                )}
              </div>
            )}

            {settingsSubmenu === "quality" && (
              <div className="cinema_popup_list">
                {hlsLevels.length > 0 ? (
                  <>
                    <button
                      type="button"
                      className={`cinema_popup_option ${quality === "Auto" ? "active" : ""}`}
                      onClick={() => {
                        if (hlsRef.current) hlsRef.current.currentLevel = -1;
                        setQuality("Auto");
                        setSettingsSubmenu("main");
                      }}
                    >
                      <span>Auto (Adaptive)</span>
                      {quality === "Auto" && <Check size={15} />}
                    </button>
                    {hlsLevels.map((lvl) => (
                      <button
                        key={lvl.index}
                        type="button"
                        className={`cinema_popup_option ${quality === lvl.label ? "active" : ""}`}
                        onClick={() => {
                          if (hlsRef.current) hlsRef.current.currentLevel = lvl.index;
                          setQuality(lvl.label);
                          setSettingsSubmenu("main");
                        }}
                      >
                        <span>{lvl.label}</span>
                        {quality === lvl.label && <Check size={15} />}
                      </button>
                    ))}
                  </>
                ) : (
                  ["Auto (1080p)", "1080p", "720p", "480p"].map((q) => (
                    <button
                      key={q}
                      type="button"
                      className={`cinema_popup_option ${quality === q ? "active" : ""}`}
                      onClick={() => {
                        setQuality(q);
                        setSettingsSubmenu("main");
                      }}
                    >
                      <span>{q}</span>
                      {quality === q && <Check size={15} />}
                    </button>
                  ))
                )}
              </div>
            )}

            {settingsSubmenu === "speed" && (
              <div className="cinema_popup_list">
                {[0.5, 0.75, 1, 1.25, 1.5, 2].map((s) => (
                  <button
                    key={s}
                    type="button"
                    className={`cinema_popup_option ${speed === s ? "active" : ""}`}
                    onClick={() => {
                      setSpeed(s);
                      setSettingsSubmenu("main");
                    }}
                  >
                    <span>{s === 1 ? "1× (Normal)" : `${s}×`}</span>
                    {speed === s && <Check size={15} />}
                  </button>
                ))}
              </div>
            )}

            {settingsSubmenu === "picture" && (
              <div className="cinema_popup_list">
                {["Original", "Cinema", "Vivid"].map((m) => (
                  <button
                    key={m}
                    type="button"
                    className={`cinema_popup_option ${pictureMode === m ? "active" : ""}`}
                    onClick={() => {
                      setPictureMode(m);
                      setSettingsSubmenu("main");
                    }}
                  >
                    <span>{m}</span>
                    {pictureMode === m && <Check size={15} />}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Captions Popup */}
        {openMenu === "captions" && (
          <div className="cinema_popup_card" onClick={(e) => e.stopPropagation()}>
            <div className="cinema_popup_header">
              <h4>Subtitles &amp; Captions</h4>
              <button
                type="button"
                className="cinema_popup_close"
                onClick={() => setOpenMenu(null)}
              >
                <X size={16} />
              </button>
            </div>

            <div className="cinema_popup_tabs">
              <button
                type="button"
                className={`cinema_popup_tab ${captionsTab === "subtitles" ? "active" : ""}`}
                onClick={() => setCaptionsTab("subtitles")}
              >
                Tracks
              </button>
              <button
                type="button"
                className={`cinema_popup_tab ${captionsTab === "style" ? "active" : ""}`}
                onClick={() => setCaptionsTab("style")}
              >
                Style
              </button>
            </div>

            {captionsTab === "subtitles" ? (
              <div className="cinema_popup_body">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".srt,.vtt"
                  onChange={handleSubtitleUpload}
                  style={{ display: "none" }}
                />
                <button
                  type="button"
                  className="cinema_upload_sub_btn"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload size={15} /> Upload .SRT / .VTT Subtitle File
                </button>

                <div className="cinema_popup_section_label">AVAILABLE TRACKS</div>
                <button
                  type="button"
                  className={`cinema_popup_option ${!captionsEnabled ? "active" : ""}`}
                  onClick={() => setCaptionsEnabled(false)}
                >
                  <span>Off</span>
                  {!captionsEnabled && <Check size={15} />}
                </button>

                {subtitleTrackUrl && (
                  <button
                    type="button"
                    className={`cinema_popup_option ${captionsEnabled ? "active" : ""}`}
                    onClick={() => setCaptionsEnabled(true)}
                  >
                    <span>{subtitleLabel}</span>
                    {captionsEnabled && <Check size={15} />}
                  </button>
                )}
              </div>
            ) : (
              <div className="cinema_popup_body">
                <div className="cinema_popup_section_label">CAPTION SIZE</div>
                <div className="cinema_size_pills">
                  {["Small", "Medium", "Large"].map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      className={`cinema_size_pill ${captionSize === sz ? "active" : ""}`}
                      onClick={() => setCaptionSize(sz)}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Screen Lock Toggle (Left Edge) */}
        <button
          type="button"
          className={`cinema_lock_btn ${isLocked ? "locked" : ""}`}
          onClick={() => {
            setIsLocked((l) => !l);
            setOpenMenu(null);
          }}
          title={isLocked ? "Unlock player controls" : "Lock screen controls"}
          aria-label={isLocked ? "Unlock player controls" : "Lock screen controls"}
        >
          {isLocked ? <Unlock size={16} /> : <Lock size={16} />}
          {isLocked && <span>Unlock</span>}
        </button>

        {/* Dedicated Audio Popover */}
        {!isLocked && openMenu === "audio" && (
          <div className="cinema_popup_card" onClick={(e) => e.stopPropagation()}>
            <div className="cinema_popup_header">
              <h4>AUDIO</h4>
              <button
                type="button"
                className="cinema_popup_close"
                onClick={() => setOpenMenu(null)}
              >
                <X size={16} />
              </button>
            </div>
            <div className="cinema_popup_list">
              <button
                type="button"
                className="cinema_popup_row"
                onClick={() => setAudioBoost((b) => !b)}
              >
                <span>Dialogue Boost</span>
                <span className={`cinema_popup_pill ${audioBoost ? "on" : ""}`}>
                  {audioBoost ? "ON" : "OFF"}
                </span>
              </button>
              <div className="cinema_popup_section_label">TRACKS</div>
              {audioTracks.length > 0 ? (
                audioTracks.map((track, idx) => (
                  <button
                    key={track.id}
                    type="button"
                    className={`cinema_popup_option ${activeAudioIndex === idx ? "active" : ""}`}
                    onClick={() => {
                      if (hlsRef.current) hlsRef.current.audioTrack = idx;
                      setActiveAudioIndex(idx);
                      setOpenMenu(null);
                    }}
                  >
                    <span>{track.label}</span>
                    {activeAudioIndex === idx && <Check size={15} />}
                  </button>
                ))
              ) : (
                <p style={{ fontSize: "12px", color: "var(--text-secondary)", padding: "8px 10px", margin: 0 }}>
                  Default single audio track. Load a multi-audio .m3u8 playlist to switch tracks.
                </p>
              )}
            </div>
          </div>
        )}

        {/* Bottom Custom Control Bar */}
        {!isLocked && (
          <div className="cinema_controls_overlay">
            <input
              type="range"
              min="0"
              max={duration || 100}
              value={currentTime}
              onChange={handleSeek}
              className="cinema_seek_bar"
            />

            <div className="cinema_controls_row">
              <div className="cinema_controls_left">
                <button type="button" className="cinema_ctrl_btn" onClick={togglePlay}>
                  {isPlaying ? <Pause size={18} /> : <Play size={18} fill="currentColor" />}
                </button>

                <button type="button" className="cinema_ctrl_btn" onClick={toggleMute}>
                  {isMuted || volume === 0 ? <VolumeX size={18} /> : <Volume2 size={18} />}
                </button>

                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={isMuted ? 0 : volume}
                  onChange={handleVolume}
                  className="cinema_vol_slider"
                />

                <span className="cinema_time_display">
                  {formatTime(currentTime)} / {formatTime(duration)}
                </span>
              </div>

              <div className="cinema_controls_right">
                <button
                  type="button"
                  className="cinema_ctrl_btn cinema_desktop_ctrl"
                  onClick={togglePiP}
                  title="Picture in Picture"
                >
                  <PictureInPicture2 size={17} />
                </button>

                <button
                  type="button"
                  className="cinema_ctrl_btn cinema_desktop_ctrl"
                  onClick={cycleFitMode}
                  title={`Screen Fit (${fitMode})`}
                >
                  <Maximize2 size={16} />
                </button>

                {showEpisodesButton && onOpenEpisodes && (
                  <button
                    type="button"
                    className="cinema_ctrl_pill cinema_episodes_pill"
                    onClick={onOpenEpisodes}
                    title="Open Episodes Drawer"
                  >
                    <ListVideo size={14} />
                    <span>Episodes</span>
                  </button>
                )}

                <button
                  type="button"
                  className={`cinema_ctrl_pill ${openMenu === "audio" ? "active" : ""}`}
                  onClick={() => setOpenMenu(openMenu === "audio" ? null : "audio")}
                  title="Audio Tracks"
                >
                  <Mic size={13} />
                  <span>{activeAudioShort}</span>
                </button>

                <button
                  type="button"
                  className={`cinema_ctrl_btn ${openMenu === "captions" ? "active" : ""}`}
                  onClick={() => setOpenMenu(openMenu === "captions" ? null : "captions")}
                  title="Captions"
                >
                  <Captions size={18} />
                </button>

                <button
                  type="button"
                  className={`cinema_ctrl_btn ${openMenu === "settings" ? "active" : ""}`}
                  onClick={() => {
                    setSettingsSubmenu("main");
                    setOpenMenu(openMenu === "settings" ? null : "settings");
                  }}
                  title="Settings"
                >
                  <Settings size={18} />
                </button>

                <button
                  type="button"
                  className="cinema_ctrl_btn"
                  onClick={toggleFullscreen}
                  title="Fullscreen (Landscape)"
                >
                  {isParentFullscreen || isFullscreen ? <Minimize size={18} /> : <Maximize size={18} />}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      <form className="custom_url_bar" onSubmit={handleUrlSubmit}>
        <input
          type="url"
          placeholder="Paste direct .m3u8 (HLS) or .mp4 stream URL (ad-free)..."
          value={inputUrl}
          onChange={(e) => setInputUrl(e.target.value)}
        />
        <button type="submit">Load Stream</button>
      </form>
    </div>
  );
}

export default CustomCinemaPlayer;
