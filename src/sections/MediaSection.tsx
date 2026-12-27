import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { listMedia, resolveMediaSrc } from "../api/backend";
import { sfx } from "../audio/sfx";
import { LiquidIcon } from "../components/LiquidIcon";
import { useConfigStore } from "../stores/configStore";
import { usePlayerStore } from "../stores/playerStore";
import { useUiStore } from "../stores/uiStore";
import type { MediaFile } from "../types";

export function MediaSection() {
  const { t } = useTranslation();
  const mediaDirs = useConfigStore((s) => s.config.mediaDirs);
  const updateConfig = useConfigStore((s) => s.updateConfig);
  const setSection = useUiStore((s) => s.setSection);

  const tracks = usePlayerStore((s) => s.tracks);
  const currentIndex = usePlayerStore((s) => s.currentIndex);
  const playing = usePlayerStore((s) => s.playing);
  const shuffle = usePlayerStore((s) => s.shuffle);
  const volume = usePlayerStore((s) => s.volume);
  const setTracks = usePlayerStore((s) => s.setTracks);
  const playTrack = usePlayerStore((s) => s.playTrack);
  const togglePlay = usePlayerStore((s) => s.togglePlay);
  const nextTrack = usePlayerStore((s) => s.next);
  const prevTrack = usePlayerStore((s) => s.prev);
  const toggleShuffle = usePlayerStore((s) => s.toggleShuffle);
  const setVolume = usePlayerStore((s) => s.setVolume);

  const [tab, setTab] = useState<"music" | "photos" | "videos">("music");
  const [photos, setPhotos] = useState<MediaFile[]>([]);
  const [videos, setVideos] = useState<MediaFile[]>([]);
  const [lightboxPhoto, setLightboxPhoto] = useState<MediaFile | null>(null);
  const [activeVideo, setActiveVideo] = useState<MediaFile | null>(null);

  useEffect(() => {
    const order: ("music" | "photos" | "videos")[] = ["music", "photos", "videos"];
    const onSubTab = (ev: Event) => {
      const delta = (ev as CustomEvent<-1 | 1>).detail;
      setTab((prev) => {
        const idx = order.indexOf(prev);
        return order[(idx + delta + order.length) % order.length];
      });
    };
    window.addEventListener("vitro-subtab", onSubTab);
    return () => window.removeEventListener("vitro-subtab", onSubTab);
  }, []);

  useEffect(() => {
    let cancelled = false;
    if (mediaDirs.music.length > 0) {
      void listMedia(mediaDirs.music, "audio")
        .then((files) => {
          if (!cancelled) setTracks(files);
        })
        .catch(() => {
          if (!cancelled) setTracks([]);
        });
    } else {
      setTracks([]);
    }
    if (mediaDirs.photos.length > 0) {
      void listMedia(mediaDirs.photos, "image")
        .then((files) => {
          if (!cancelled) setPhotos(files);
        })
        .catch(() => {
          if (!cancelled) setPhotos([]);
        });
    } else {
      setPhotos([]);
    }
    if (mediaDirs.videos.length > 0) {
      void listMedia(mediaDirs.videos, "video")
        .then((files) => {
          if (!cancelled) setVideos(files);
        })
        .catch(() => {
          if (!cancelled) setVideos([]);
        });
    } else {
      setVideos([]);
    }
    return () => {
      cancelled = true;
    };
  }, [mediaDirs.music, mediaDirs.photos, mediaDirs.videos, setTracks]);

  useEffect(() => {
    if (!lightboxPhoto && !activeVideo) return;
    const closeActive = () => {
      if (activeVideo) {
        setActiveVideo(null);
      } else if (lightboxPhoto) {
        setLightboxPhoto(null);
      }
    };
    const onBack = () => closeActive();
    const onEscape = (ev: Event) => {
      ev.preventDefault();
      sfx.back();
      closeActive();
    };
    window.addEventListener("vitro-back", onBack);
    window.addEventListener("vitro-escape", onEscape);
    return () => {
      window.removeEventListener("vitro-back", onBack);
      window.removeEventListener("vitro-escape", onEscape);
    };
  }, [lightboxPhoto, activeVideo]);

  useEffect(() => {
    if (!activeVideo) return;
    usePlayerStore.getState().pauseForGame();
    return () => {
      usePlayerStore.getState().resumeAfterGame();
    };
  }, [activeVideo]);

  const dirsForTab =
    tab === "music"
      ? mediaDirs.music
      : tab === "photos"
        ? mediaDirs.photos
        : mediaDirs.videos;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ display: "flex", gap: 8, alignItems: "center", justifyContent: "space-between", flexWrap: "wrap" }}>
        <div style={{ display: "flex", gap: 8 }}>
          {(["music", "photos", "videos"] as const).map((k) => (
            <button
              key={k}
              type="button"
              data-nav
              tabIndex={0}
              className={tab === k ? "aero-btn primary" : "aero-btn"}
              onClick={() => {
                sfx.select();
                setTab(k);
              }}
            >
              <LiquidIcon
                name={k === "music" ? "media" : k === "photos" ? "photos" : "videos"}
                size={18}
                active={tab === k}
              />
              <span>{t(`media.${k}`)}</span>
            </button>
          ))}
        </div>

        <button
          type="button"
          data-nav
          tabIndex={0}
          className="aero-btn"
          onClick={() => {
            sfx.select();
            setSection("settings");
          }}
        >
          {t("media.openSettings")}
        </button>
      </div>

      {dirsForTab.length === 0 && (
        <div className="vitro-surface" style={{ padding: 28, textAlign: "center" }}>
          <p style={{ margin: "0 0 12px" }}>{t("media.noDirs")}</p>
          <button
            type="button"
            data-nav
            tabIndex={0}
            className="aero-btn primary"
            onClick={() => setSection("settings")}
          >
            {t("media.openSettings")}
          </button>
        </div>
      )}

      {/* Music Tab */}
      {tab === "music" && dirsForTab.length > 0 && (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div
            className="vitro-surface"
            style={{
              padding: 16,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: 12,
            }}
          >
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <button
                type="button"
                data-nav
                tabIndex={0}
                className="aero-btn"
                disabled={tracks.length === 0}
                style={{ opacity: tracks.length === 0 ? 0.5 : 1 }}
                onClick={prevTrack}
              >
                ⏮ {t("media.prev")}
              </button>
              <button
                type="button"
                data-nav
                tabIndex={0}
                className="aero-btn primary"
                disabled={tracks.length === 0}
                style={{ opacity: tracks.length === 0 ? 0.5 : 1 }}
                onClick={togglePlay}
              >
                {playing ? `⏸ ${t("media.pause")}` : `▶ ${t("media.play")}`}
              </button>
              <button
                type="button"
                data-nav
                tabIndex={0}
                className="aero-btn"
                disabled={tracks.length === 0}
                style={{ opacity: tracks.length === 0 ? 0.5 : 1 }}
                onClick={nextTrack}
              >
                ⏭ {t("media.next")}
              </button>
              <button
                type="button"
                data-nav
                tabIndex={0}
                className={shuffle ? "aero-btn primary" : "aero-btn"}
                onClick={toggleShuffle}
              >
                🔀 {t("media.shuffle")}
              </button>
            </div>

            <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12 }}>
              🔊
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={volume}
                onChange={(e) => {
                  const v = parseFloat(e.target.value);
                  setVolume(v);
                  updateConfig((c) => ({ ...c, musicVolume: v }));
                }}
              />
            </label>
          </div>

          {tracks.length === 0 ? (
            <div className="vitro-surface" style={{ padding: 20, textAlign: "center" }}>
              {t("media.noFiles")}
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {tracks.map((tr, i) => {
                const active = i === currentIndex;
                return (
                  <button
                    key={tr.path}
                    type="button"
                    data-nav
                    tabIndex={0}
                    className="vitro-surface"
                    onClick={() => {
                      sfx.select();
                      playTrack(i);
                    }}
                    style={{
                      padding: "10px 14px",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      color: "inherit",
                      cursor: "pointer",
                      borderColor: active ? "var(--accent)" : undefined,
                    }}
                  >
                    <span>
                      {active && playing ? "🔊 " : "🎵 "}
                      {tr.name}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Photos Tab */}
      {tab === "photos" && dirsForTab.length > 0 && (
        photos.length === 0 ? (
          <div className="vitro-surface" style={{ padding: 20, textAlign: "center" }}>
            {t("media.noFiles")}
          </div>
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(170px, 1fr))",
              gap: 12,
            }}
          >
            {photos.map((ph) => (
              <button
                key={ph.path}
                type="button"
                data-nav
                tabIndex={0}
                className="vitro-surface"
                onClick={() => {
                  sfx.select();
                  setLightboxPhoto(ph);
                }}
                style={{
                  padding: 0,
                  overflow: "hidden",
                  aspectRatio: "4 / 3",
                  cursor: "pointer",
                }}
              >
                <img
                  src={resolveMediaSrc(ph.path)}
                  alt={ph.name}
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                />
              </button>
            ))}
          </div>
        )
      )}

      {/* Videos Tab */}
      {tab === "videos" && dirsForTab.length > 0 && (
        videos.length === 0 ? (
          <div className="vitro-surface" style={{ padding: 20, textAlign: "center" }}>
            {t("media.noFiles")}
          </div>
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
              gap: 12,
            }}
          >
            {videos.map((v) => (
              <button
                key={v.path}
                type="button"
                data-nav
                tabIndex={0}
                className="vitro-surface"
                onClick={() => {
                  sfx.select();
                  setActiveVideo(v);
                }}
                style={{
                  padding: 14,
                  textAlign: "left",
                  color: "inherit",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                }}
              >
                <span style={{ fontSize: 22 }}>🎬</span>
                <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {v.name}
                </span>
              </button>
            ))}
          </div>
        )
      )}

      {/* Lightbox Modal */}
      {lightboxPhoto && (
        <div
          data-nav-scope
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 80,
            background: "rgba(4,14,30,0.86)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: 24,
            gap: 12,
          }}
          onClick={() => setLightboxPhoto(null)}
        >
          <img
            src={resolveMediaSrc(lightboxPhoto.path)}
            alt={lightboxPhoto.name}
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: "90vw", maxHeight: "78vh", borderRadius: 14 }}
          />
          <button
            type="button"
            data-nav
            tabIndex={0}
            className="aero-btn"
            onClick={(e) => {
              e.stopPropagation();
              setLightboxPhoto(null);
            }}
          >
            {t("details.close")}
          </button>
        </div>
      )}

      {/* Video Player Modal */}
      {activeVideo && (
        <div
          data-nav-scope
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 80,
            background: "rgba(4,14,30,0.88)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: 24,
            gap: 12,
          }}
          onClick={() => setActiveVideo(null)}
        >
          <video
            src={resolveMediaSrc(activeVideo.path)}
            controls
            autoPlay
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: "88vw", maxHeight: "75vh", borderRadius: 14 }}
          />
          <button
            type="button"
            data-nav
            tabIndex={0}
            className="aero-btn"
            onClick={(e) => {
              e.stopPropagation();
              setActiveVideo(null);
            }}
          >
            {t("details.close")}
          </button>
        </div>
      )}
    </div>
  );
}
