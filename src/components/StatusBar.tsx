import { memo, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { windowControls } from "../api/backend";
import { sfx } from "../audio/sfx";
import vitroLogo from "../assets/vitro-logo.svg";
import { useConfigStore } from "../stores/configStore";
import { LiquidIcon } from "./LiquidIcon";
import { usePlayerStore } from "../stores/playerStore";
import { useUiStore } from "../stores/uiStore";

export const StatusBar = memo(function StatusBar() {
  const { t } = useTranslation();
  const clockFormat = useConfigStore((s) => s.config.clockFormat);
  const showClock = useConfigStore((s) => s.config.showClock);
  const playerName = useConfigStore((s) => s.config.playerName);
  const confirmOnExit = useConfigStore((s) => s.config.confirmOnExit);

  const [clock, setClock] = useState(() =>
    new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      hour12: clockFormat === "12h",
    }),
  );
  const notifications = useUiStore((s) => s.notifications);
  const notificationsOpen = useUiStore((s) => s.notificationsOpen);
  const setNotificationsOpen = useUiStore((s) => s.setNotificationsOpen);
  const markAllRead = useUiStore((s) => s.markAllNotificationsRead);
  const clearNotifications = useUiStore((s) => s.clearNotifications);
  const setSection = useUiStore((s) => s.setSection);
  const setQuickSearchOpen = useUiStore((s) => s.setQuickSearchOpen);
  const setShortcutsOpen = useUiStore((s) => s.setShortcutsOpen);
  const setConfirmExitOpen = useUiStore((s) => s.setConfirmExitOpen);
  const gamepadConnected = useUiStore((s) => s.gamepadConnected);
  const audioMuted = useUiStore((s) => s.audioMuted);
  const toggleAudioMute = useUiStore((s) => s.toggleAudioMute);

  const tracks = usePlayerStore((s) => s.tracks);
  const currentIndex = usePlayerStore((s) => s.currentIndex);
  const playing = usePlayerStore((s) => s.playing);
  const togglePlay = usePlayerStore((s) => s.togglePlay);
  const nextTrack = usePlayerStore((s) => s.next);
  const notifContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!notificationsOpen) return;
    const onDocMouseDown = (e: MouseEvent) => {
      if (
        notifContainerRef.current &&
        !notifContainerRef.current.contains(e.target as Node)
      ) {
        setNotificationsOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocMouseDown);
    return () => document.removeEventListener("mousedown", onDocMouseDown);
  }, [notificationsOpen, setNotificationsOpen]);

  useEffect(() => {
    const updateClock = () =>
      setClock(
        new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
          hour12: clockFormat === "12h",
        }),
      );
    updateClock();
    const id = setInterval(updateClock, 15_000);
    return () => clearInterval(id);
  }, [clockFormat]);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const currentTrack = currentIndex >= 0 ? tracks[currentIndex] : undefined;

  return (
    <header
      style={{
        height: 50,
        padding: "8px 18px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
        position: "relative",
        zIndex: 30,
        WebkitAppRegion: "drag",
      } as React.CSSProperties}
      onMouseDown={(e) => {
        if ((e.target as HTMLElement).closest("button, [data-nav-scope]")) return;
        void windowControls.startDragging();
      }}
    >
      {/* Left: Brand + Free badge */}
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <div
          className="vitro-surface"
          style={{
            padding: "5px 14px",
            borderRadius: 999,
            display: "flex",
            alignItems: "center",
            gap: 8,
            fontWeight: 800,
            fontSize: 14,
            letterSpacing: "0.02em",
          }}
        >
          <img
            src={vitroLogo}
            alt="Vitro"
            style={{
              width: 22,
              height: 22,
              borderRadius: 6,
              boxShadow: "0 2px 8px var(--accent-glow)",
            }}
          />
          <span className="liquid-text">Vitro</span>
        </div>

        {playerName.trim() && (
          <span className="soft-badge" style={{ fontSize: 11 }}>
            👤 {playerName.trim()}
          </span>
        )}

        {gamepadConnected && (
          <span className="soft-badge" title="Gamepad" style={{ fontSize: 11 }}>
            🎮
          </span>
        )}

        {currentTrack && (
          <div
            className="vitro-surface"
            style={{
              padding: "4px 12px",
              borderRadius: 999,
              display: "flex",
              alignItems: "center",
              gap: 8,
              fontSize: 12,
              maxWidth: 260,
              WebkitAppRegion: "no-drag",
            } as React.CSSProperties}
          >
            <button
              type="button"
              data-nav
              tabIndex={0}
              onClick={() => {
                sfx.select();
                togglePlay();
              }}
              style={{
                background: "none",
                border: "none",
                color: "inherit",
                cursor: "pointer",
                fontWeight: 700,
                padding: 0,
              }}
              title={playing ? t("media.pause") : t("media.play")}
            >
              {playing ? "⏸" : "▶"}
            </button>
            <span
              style={{
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
                opacity: 0.92,
              }}
            >
              {currentTrack.name}
            </span>
            <button
              type="button"
              data-nav
              tabIndex={0}
              onClick={() => {
                sfx.move();
                nextTrack();
              }}
              style={{
                background: "none",
                border: "none",
                color: "inherit",
                cursor: "pointer",
                padding: 0,
              }}
              title={t("media.next")}
            >
              ⏭
            </button>
          </div>
        )}
      </div>

      {/* Right: Online friends, notifications bell, clock, window controls */}
      <div
        ref={notifContainerRef}
        style={{ display: "flex", alignItems: "center", gap: 8, position: "relative" }}
      >
        <button
          type="button"
          data-nav
          tabIndex={0}
          className="aero-btn"
          style={{ padding: "4px 9px", fontSize: 12 }}
          title={t("search.title")}
          onClick={() => {
            sfx.select();
            setQuickSearchOpen(true);
          }}
        >
          🔍
        </button>

        <button
          type="button"
          data-nav
          tabIndex={0}
          className={audioMuted ? "aero-btn primary" : "aero-btn"}
          style={{ padding: "4px 9px", fontSize: 12 }}
          title={audioMuted ? t("pause.unmute") : t("pause.mute")}
          onClick={() => toggleAudioMute()}
        >
          {audioMuted ? "🔇" : "🔊"}
        </button>

        <button
          type="button"
          data-nav
          tabIndex={0}
          className="aero-btn"
          style={{ padding: "4px 9px", fontSize: 12, fontWeight: 800 }}
          title={t("shortcuts.title")}
          onClick={() => {
            sfx.select();
            setShortcutsOpen(true);
          }}
        >
          ?
        </button>

        <button
          type="button"
          data-nav
          tabIndex={0}
          className="aero-btn"
          style={{ padding: "4px 11px", fontSize: 12 }}
          onClick={() => {
            sfx.select();
            setSection("network");
          }}
        >
          <LiquidIcon name="network" size={18} />
          <span>Network · {t("app.comingSoon")}</span>
        </button>

        <button
          type="button"
          data-nav
          tabIndex={0}
          className="aero-btn"
          aria-label={t("status.notifications")}
          style={{ padding: "4px 9px", fontSize: 13, position: "relative" }}
          onClick={() => {
            sfx.select();
            setNotificationsOpen(!notificationsOpen);
          }}
        >
          <LiquidIcon name="bell" size={18} />
          {unreadCount > 0 && (
            <span
              style={{
                position: "absolute",
                top: -4,
                right: -4,
                minWidth: 17,
                height: 17,
                padding: "0 4px",
                borderRadius: 999,
                background: "#ff4769",
                color: "#fff",
                fontSize: 10,
                fontWeight: 800,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                border: "1.5px solid #fff",
              }}
            >
              {unreadCount}
            </span>
          )}
        </button>

        {showClock && (
          <div
            className="vitro-surface"
            style={{
              padding: "5px 12px",
              borderRadius: 999,
              fontSize: 12,
              fontWeight: 700,
            }}
          >
            {clock}
          </div>
        )}

        <button
          type="button"
          data-nav
          tabIndex={0}
          className="aero-btn"
          style={{ padding: "5px 10px", fontSize: 12 }}
          title={t("status.fullscreen")}
          onClick={() => void windowControls.toggleFullscreen()}
        >
          ⛶
        </button>
        <button
          type="button"
          data-nav
          tabIndex={0}
          className="aero-btn"
          style={{ padding: "5px 10px", fontSize: 12 }}
          title={t("status.minimize")}
          onClick={() => void windowControls.minimize()}
        >
          —
        </button>
        <button
          type="button"
          data-nav
          tabIndex={0}
          className="aero-btn"
          style={{ padding: "5px 10px", fontSize: 12 }}
          title={t("status.maximize")}
          onClick={() => void windowControls.toggleMaximize()}
        >
          □
        </button>
        <button
          type="button"
          data-nav
          tabIndex={0}
          className="aero-btn"
          style={{
            padding: "5px 10px",
            fontSize: 12,
            background: "rgba(255, 72, 102, 0.45)",
          }}
          title={t("status.close")}
          onClick={() => {
            if (confirmOnExit) {
              sfx.select();
              setConfirmExitOpen(true);
            } else {
              void windowControls.close();
            }
          }}
        >
          ✕
        </button>

        {/* Notifications dropdown */}
        {notificationsOpen && (
          <div
            data-nav-scope
            className="vitro-surface vitro-panel-solid"
            style={{
              position: "absolute",
              top: 44,
              right: 0,
              width: 340,
              maxHeight: 380,
              padding: 14,
              display: "flex",
              flexDirection: "column",
              gap: 10,
              zIndex: 60,
              WebkitAppRegion: "no-drag",
            } as React.CSSProperties}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <strong>{t("status.notifications")}</strong>
              <div style={{ display: "flex", gap: 6 }}>
                <button
                  type="button"
                  data-nav
                  tabIndex={0}
                  className="aero-btn"
                  style={{ padding: "3px 9px", fontSize: 11 }}
                  onClick={() => {
                    sfx.select();
                    markAllRead();
                  }}
                >
                  {t("status.markRead")}
                </button>
                <button
                  type="button"
                  data-nav
                  tabIndex={0}
                  className="aero-btn"
                  style={{ padding: "3px 9px", fontSize: 11 }}
                  onClick={() => {
                    sfx.back();
                    clearNotifications();
                  }}
                >
                  {t("status.clearAll")}
                </button>
              </div>
            </div>

            <div
              style={{
                overflowY: "auto",
                display: "flex",
                flexDirection: "column",
                gap: 8,
              }}
            >
              {notifications.length === 0 ? (
                <div style={{ opacity: 0.75, fontSize: 13, padding: "16px 0", textAlign: "center" }}>
                  {t("status.noNotifications")}
                </div>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    style={{
                      padding: 10,
                      borderRadius: 12,
                      background: n.read
                        ? "rgba(255,255,255,0.06)"
                        : "rgba(40, 215, 255, 0.18)",
                      border: "1px solid rgba(255,255,255,0.22)",
                      display: "flex",
                      gap: 10,
                      alignItems: "center",
                    }}
                  >
                    {n.iconUrl && (
                      <img
                        src={n.iconUrl}
                        alt=""
                        style={{ width: 34, height: 34, borderRadius: 8 }}
                      />
                    )}
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 700 }}>{n.title}</div>
                      <div style={{ fontSize: 12, opacity: 0.86 }}>{n.body}</div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
});
