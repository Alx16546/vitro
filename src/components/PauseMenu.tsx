import { AnimatePresence, motion } from "framer-motion";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { windowControls } from "../api/backend";
import { setSfxSettings, sfx } from "../audio/sfx";
import vitroLogo from "../assets/vitro-logo.svg";
import { focusFirstInScope } from "../nav/spatial";
import { useConfigStore } from "../stores/configStore";
import { useLibraryStore } from "../stores/libraryStore";
import { usePlayerStore } from "../stores/playerStore";
import { useUiStore } from "../stores/uiStore";

export function PauseMenu() {
  const { t } = useTranslation();
  const pauseOpen = useUiStore((s) => s.pauseOpen);
  const setPauseOpen = useUiStore((s) => s.setPauseOpen);
  const setSection = useUiStore((s) => s.setSection);
  const setQuickSearchOpen = useUiStore((s) => s.setQuickSearchOpen);
  const setShortcutsOpen = useUiStore((s) => s.setShortcutsOpen);
  const setLaunchingGame = useUiStore((s) => s.setLaunchingGame);
  const setFocusedDetails = useUiStore((s) => s.setFocusedDetails);
  const setConfirmExitOpen = useUiStore((s) => s.setConfirmExitOpen);
  const audioMuted = useUiStore((s) => s.audioMuted);
  const setAudioMuted = useUiStore((s) => s.setAudioMuted);
  const pushToast = useUiStore((s) => s.pushToast);

  const config = useConfigStore((s) => s.config);
  const setUiStyle = useConfigStore((s) => s.setUiStyle);
  const setLanguage = useConfigStore((s) => s.setLanguage);
  const updateConfig = useConfigStore((s) => s.updateConfig);
  const setPlayerVolume = usePlayerStore((s) => s.setVolume);
  const games = useLibraryStore((s) => s.games);
  const rescan = useLibraryStore((s) => s.rescan);

  useEffect(() => {
    if (pauseOpen) {
      setTimeout(() => focusFirstInScope(), 30);
    }
  }, [pauseOpen]);

  return (
    <AnimatePresence>
      {pauseOpen && (
        <motion.div
          data-nav-scope
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 70,
            background: "rgba(4, 18, 38, 0.55)",
            backdropFilter: config.uiStyle === "glass" ? "blur(12px)" : undefined,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 24,
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              sfx.back();
              setPauseOpen(false);
            }
          }}
        >
          <motion.div
            initial={{ scale: 0.88, opacity: 0, y: 14 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.92, opacity: 0, y: 10 }}
            transition={{ type: "spring", stiffness: 360, damping: 26 }}
            className="vitro-surface vitro-panel-solid"
            style={{
              width: "100%",
              maxWidth: 500,
              padding: 24,
              display: "flex",
              flexDirection: "column",
              gap: 14,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <img
                  src={vitroLogo}
                  alt="Vitro"
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: 8,
                    boxShadow: "0 2px 10px var(--accent-glow)",
                  }}
                />
                <h2 style={{ margin: 0, fontSize: 21, whiteSpace: "nowrap" }}>{t("pause.title")}</h2>
              </div>
              <span className="soft-badge" style={{ whiteSpace: "nowrap" }}>{t("app.freeBadge")}</span>
            </div>

        <button
          type="button"
          data-nav
          tabIndex={0}
          className="aero-btn primary"
          onClick={() => {
            sfx.select();
            setPauseOpen(false);
          }}
        >
          {t("pause.resume")}
        </button>

        {/* Quick toggles */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 10,
          }}
        >
          <button
            type="button"
            data-nav
            tabIndex={0}
            className="aero-btn"
            onClick={() => {
              sfx.select();
              setUiStyle(config.uiStyle === "glass" ? "flat" : "glass");
            }}
          >
            {t("pause.uiStyle")}:{" "}
            {config.uiStyle === "glass" ? t("pause.glass") : t("pause.flat")}
          </button>

          <button
            type="button"
            data-nav
            tabIndex={0}
            className="aero-btn"
            onClick={() => {
              sfx.select();
              setLanguage(config.language === "es" ? "en" : "es");
            }}
          >
            {t("pause.language")}: {config.language.toUpperCase()}
          </button>
        </div>

        <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 13 }}>
          <span>
            {t("pause.musicVolume")}: {Math.round(config.musicVolume * 100)}%
          </span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={config.musicVolume}
            onChange={(e) => {
              const v = parseFloat(e.target.value);
              updateConfig((c) => ({ ...c, musicVolume: v }));
              setPlayerVolume(v);
            }}
          />
        </label>

        <button
          type="button"
          data-nav
          tabIndex={0}
          className="aero-btn"
          onClick={() => {
            sfx.select();
            updateConfig((c) => ({ ...c, sfx: !c.sfx }));
          }}
        >
          {t("pause.sfx")}: {config.sfx ? "ON" : "OFF"}
        </button>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          <button
            type="button"
            data-nav
            tabIndex={0}
            className="aero-btn"
            onClick={() => {
              sfx.select();
              setPauseOpen(false);
              setQuickSearchOpen(true);
            }}
          >
            🔍 {t("pause.quickSearch")}
          </button>

          <button
            type="button"
            data-nav
            tabIndex={0}
            className="aero-btn"
            disabled={games.length === 0}
            onClick={() => {
              if (games.length === 0) return;
              const pick = games[Math.floor(Math.random() * games.length)];
              sfx.select();
              setPauseOpen(false);
              setFocusedDetails({ kind: "game", gameId: pick.id });
              setLaunchingGame(pick);
            }}
          >
            🎲 {t("pause.randomGame")}
          </button>

          <button
            type="button"
            data-nav
            tabIndex={0}
            className="aero-btn"
            onClick={() => {
              sfx.select();
              void windowControls.toggleFullscreen();
            }}
          >
            ⛶ {t("pause.fullscreen")}
          </button>

          <button
            type="button"
            data-nav
            tabIndex={0}
            className={audioMuted ? "aero-btn primary" : "aero-btn"}
            onClick={() => {
              const next = !audioMuted;
              setAudioMuted(next);
              setSfxSettings(!next && config.sfx, config.sfxVolume);
              usePlayerStore.getState().setMuted(next);
              if (!next) sfx.toggle();
            }}
          >
            {audioMuted ? `🔇 ${t("pause.unmute")}` : `🔊 ${t("pause.mute")}`}
          </button>

          <button
            type="button"
            data-nav
            tabIndex={0}
            className="aero-btn"
            onClick={() => {
              sfx.select();
              setPauseOpen(false);
              setShortcutsOpen(true);
            }}
          >
            ⌨ {t("pause.shortcuts")}
          </button>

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
            {t("pause.goSettings")}
          </button>

          <button
            type="button"
            data-nav
            tabIndex={0}
            className="aero-btn"
            style={{ gridColumn: "1 / -1" }}
            onClick={async () => {
              sfx.select();
              setPauseOpen(false);
              const count = await rescan(config);
              pushToast({ title: t("settings.scanDone", { count }), kind: "success" });
            }}
          >
            ↻ {t("pause.rescan")}
          </button>
        </div>

          <button
            type="button"
            data-nav
            tabIndex={0}
            className="aero-btn"
            style={{ background: "rgba(255, 72, 102, 0.35)" }}
            onClick={() => {
              if (config.confirmOnExit) {
                sfx.select();
                setPauseOpen(false);
                setConfirmExitOpen(true);
              } else {
                void windowControls.close();
              }
            }}
          >
            {t("pause.exit")}
          </button>
        </motion.div>
      </motion.div>
      )}
    </AnimatePresence>
  );
}
