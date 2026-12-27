import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { httpGet, isElectron, pickFile, pickFolder, setAutoLaunch } from "../api/backend";
import vitroLogo from "../assets/vitro-logo.svg";
import { sfx } from "../audio/sfx";
import { EMULATOR_PRESETS, ROM_PLATFORMS } from "../data/platforms";
import { THEMES } from "../data/themes";
import { useConfigStore } from "../stores/configStore";
import { useLibraryStore } from "../stores/libraryStore";
import { usePlayerStore } from "../stores/playerStore";
import { useUiStore } from "../stores/uiStore";
import { APP_VERSION } from "../version";
import type { AppConfig } from "../types";

type SettingsTab = "general" | "qol" | "library" | "ra" | "media" | "news" | "about";
const SETTINGS_TABS: SettingsTab[] = [
  "general",
  "qol",
  "library",
  "ra",
  "media",
  "news",
  "about",
];

export function SettingsSection() {
  const { t } = useTranslation();
  const config = useConfigStore((s) => s.config);
  const updateConfig = useConfigStore((s) => s.updateConfig);
  const setLanguage = useConfigStore((s) => s.setLanguage);
  const setUiStyle = useConfigStore((s) => s.setUiStyle);
  const setTheme = useConfigStore((s) => s.setTheme);
  const addRomDir = useConfigStore((s) => s.addRomDir);
  const removeRomDir = useConfigStore((s) => s.removeRomDir);
  const setEmulator = useConfigStore((s) => s.setEmulator);
  const resetConfig = useConfigStore((s) => s.resetConfig);
  const importConfig = useConfigStore((s) => s.importConfig);

  const rescan = useLibraryStore((s) => s.rescan);
  const scanning = useLibraryStore((s) => s.scanning);
  const setPlayerVolume = usePlayerStore((s) => s.setVolume);
  const pushToast = useUiStore((s) => s.pushToast);
  const setStartupWizardOpen = useUiStore((s) => s.setStartupWizardOpen);
  const setShortcutsOpen = useUiStore((s) => s.setShortcutsOpen);

  const [tab, setTab] = useState<SettingsTab>("general");
  const [newRomPlatform, setNewRomPlatform] = useState(ROM_PLATFORMS[0].id);
  const [emuPlatform, setEmuPlatform] = useState(ROM_PLATFORMS[0].id);
  const [raStatus, setRaStatus] = useState<string | null>(null);
  const [feedName, setFeedName] = useState("");
  const [feedUrl, setFeedUrl] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setConfirmReset(false);
  }, [tab]);

  useEffect(() => {
    const onSubTab = (ev: Event) => {
      const delta = (ev as CustomEvent<-1 | 1>).detail || 1;
      setTab((prev) => {
        const idx = SETTINGS_TABS.indexOf(prev);
        return SETTINGS_TABS[(idx + delta + SETTINGS_TABS.length) % SETTINGS_TABS.length];
      });
    };
    window.addEventListener("vitro-subtab", onSubTab);
    return () => window.removeEventListener("vitro-subtab", onSubTab);
  }, []);

  const installedThemes = THEMES.filter((th) =>
    config.installedThemes.includes(th.id),
  );

  const currentEmu = config.emulators[emuPlatform] ?? { exePath: "", args: "" };

  const testRaConnection = async () => {
    if (!config.ra.username.trim() || !config.ra.apiKey.trim()) {
      setRaStatus(t("settings.raFail"));
      return;
    }
    try {
      const url = `https://retroachievements.org/API/API_GetUserProfile.php?y=${encodeURIComponent(
        config.ra.apiKey.trim(),
      )}&u=${encodeURIComponent(config.ra.username.trim())}`;
      const text = await httpGet(url);
      const data = JSON.parse(text) as { User?: string; TotalPoints?: number };
      if (!data.User) throw new Error("Missing user");
      setRaStatus(
        t("settings.raOk", { user: data.User, points: data.TotalPoints ?? 0 }),
      );
      sfx.notify();
    } catch {
      setRaStatus(t("settings.raFail"));
    }
  };

  const handleAddFeed = () => {
    const url = feedUrl.trim();
    if (!url) return;
    let parsed: URL;
    try {
      parsed = new URL(url);
    } catch {
      pushToast({ title: t("settings.invalidFeedUrl"), kind: "error" });
      return;
    }
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      pushToast({ title: t("settings.invalidFeedUrl"), kind: "error" });
      return;
    }
    const name = feedName.trim() || parsed.hostname.replace(/^www\./i, "") || url;
    updateConfig((c) => ({
      ...c,
      feeds: [
        ...c.feeds,
        { id: `feed-${Date.now()}`, name, url, enabled: true },
      ],
    }));
    setFeedName("");
    setFeedUrl("");
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* Sub-tabs */}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {SETTINGS_TABS.map((k) => (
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
            {t(`settings.tabs.${k}`)}
          </button>
        ))}
      </div>

      {/* General */}
      {tab === "general" && (
        <div className="vitro-surface" style={{ padding: 20, display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14 }}>
            <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 13 }}>
              <strong>{t("settings.language")}</strong>
              <select
                className="aero-select"
                value={config.language}
                onChange={(e) => setLanguage(e.target.value as "es" | "en")}
              >
                <option value="es">Español</option>
                <option value="en">English</option>
              </select>
            </label>

            <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 13 }}>
              <strong>{t("settings.uiStyle")}</strong>
              <select
                className="aero-select"
                value={config.uiStyle}
                onChange={(e) => setUiStyle(e.target.value as "glass" | "flat")}
              >
                <option value="glass">{t("pause.glass")}</option>
                <option value="flat">{t("pause.flat")}</option>
              </select>
            </label>

            <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 13 }}>
              <strong>{t("settings.theme")}</strong>
              <select
                className="aero-select"
                value={config.themeId}
                onChange={(e) => setTheme(e.target.value)}
              >
                {installedThemes.map((th) => (
                  <option key={th.id} value={th.id}>
                    {th.name}
                  </option>
                ))}
              </select>
            </label>

            <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 13 }}>
              <strong>{t("settings.playerName")}</strong>
              <input
                className="aero-input"
                value={config.playerName}
                onChange={(e) =>
                  updateConfig((c) => ({ ...c, playerName: e.target.value }))
                }
                placeholder={t("settings.playerNamePlaceholder")}
              />
            </label>
          </div>

          <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
            <button
              type="button"
              data-nav
              tabIndex={0}
              className="aero-btn primary"
              onClick={() => {
                sfx.select();
                setStartupWizardOpen(true);
              }}
            >
              ✨ {t("settings.runWizard")}
            </button>
          </div>

          <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
            <strong style={{ fontSize: 13 }}>{t("settings.wallpaper")}:</strong>
            <button
              type="button"
              data-nav
              tabIndex={0}
              className="aero-btn"
              onClick={async () => {
                const f = await pickFile([
                  { name: "Images", extensions: ["png", "jpg", "jpeg", "webp"] },
                ]);
                if (f) updateConfig((c) => ({ ...c, wallpaper: f }));
              }}
            >
              {t("settings.pickWallpaper")}
            </button>
            {config.wallpaper && (
              <button
                type="button"
                data-nav
                tabIndex={0}
                className="aero-btn"
                onClick={() => updateConfig((c) => ({ ...c, wallpaper: undefined }))}
              >
                {t("settings.clearWallpaper")}
              </button>
            )}
          </div>

          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            <button
              type="button"
              data-nav
              tabIndex={0}
              className={config.bgAnimation ? "aero-btn primary" : "aero-btn"}
              onClick={() =>
                updateConfig((c) => ({ ...c, bgAnimation: !c.bgAnimation }))
              }
            >
              {t("settings.bgAnimation")}: {config.bgAnimation ? "ON" : "OFF"}
            </button>
            <button
              type="button"
              data-nav
              tabIndex={0}
              className={config.sfx ? "aero-btn primary" : "aero-btn"}
              onClick={() => updateConfig((c) => ({ ...c, sfx: !c.sfx }))}
            >
              {t("settings.sfx")}: {config.sfx ? "ON" : "OFF"}
            </button>
            <button
              type="button"
              data-nav
              tabIndex={0}
              className={config.minimizeOnLaunch ? "aero-btn primary" : "aero-btn"}
              onClick={() =>
                updateConfig((c) => ({ ...c, minimizeOnLaunch: !c.minimizeOnLaunch }))
              }
            >
              {t("settings.minimizeOnLaunch")}: {config.minimizeOnLaunch ? "ON" : "OFF"}
            </button>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
            <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 13 }}>
              <span>
                {t("settings.sfxVolume")}: {Math.round(config.sfxVolume * 100)}%
              </span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={config.sfxVolume}
                onChange={(e) =>
                  updateConfig((c) => ({ ...c, sfxVolume: parseFloat(e.target.value) }))
                }
              />
            </label>

            <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 13 }}>
              <span>
                {t("settings.musicVolume")}: {Math.round(config.musicVolume * 100)}%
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
          </div>
        </div>
      )}

      {/* Quality of Life */}
      {tab === "qol" && (
        <div className="vitro-surface" style={{ padding: 20, display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <strong style={{ fontSize: 14 }}>{t("settings.qolStartupTitle")}</strong>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <button
                type="button"
                data-nav
                tabIndex={0}
                className={config.skipStartupIntro ? "aero-btn primary" : "aero-btn"}
                onClick={() => {
                  sfx.toggle();
                  updateConfig((c) => ({ ...c, skipStartupIntro: !c.skipStartupIntro }));
                }}
              >
                {t("settings.skipStartupIntro")}: {config.skipStartupIntro ? "ON" : "OFF"}
              </button>
              <button
                type="button"
                data-nav
                tabIndex={0}
                className={config.startFullscreen ? "aero-btn primary" : "aero-btn"}
                onClick={() => {
                  sfx.toggle();
                  updateConfig((c) => ({ ...c, startFullscreen: !c.startFullscreen }));
                }}
              >
                {t("settings.startFullscreen")}: {config.startFullscreen ? "ON" : "OFF"}
              </button>
              {isElectron() && (
                <button
                  type="button"
                  data-nav
                  tabIndex={0}
                  className={config.launchOnOsStartup ? "aero-btn primary" : "aero-btn"}
                  onClick={async () => {
                    const next = !config.launchOnOsStartup;
                    sfx.toggle();
                    const ok = await setAutoLaunch(next);
                    if (!ok) {
                      pushToast({ title: t("settings.autoLaunchFail"), kind: "warning" });
                      return;
                    }
                    updateConfig((c) => ({ ...c, launchOnOsStartup: next }));
                  }}
                >
                  {t("settings.launchOnOsStartup")}: {config.launchOnOsStartup ? "ON" : "OFF"}
                </button>
              )}
              <button
                type="button"
                data-nav
                tabIndex={0}
                className={config.autoScanOnStartup ? "aero-btn primary" : "aero-btn"}
                onClick={() => {
                  sfx.toggle();
                  updateConfig((c) => ({ ...c, autoScanOnStartup: !c.autoScanOnStartup }));
                }}
              >
                {t("settings.autoScanOnStartup")}: {config.autoScanOnStartup ? "ON" : "OFF"}
              </button>
              <button
                type="button"
                data-nav
                tabIndex={0}
                className={config.confirmOnExit ? "aero-btn primary" : "aero-btn"}
                onClick={() => {
                  sfx.toggle();
                  updateConfig((c) => ({ ...c, confirmOnExit: !c.confirmOnExit }));
                }}
              >
                {t("settings.confirmOnExit")}: {config.confirmOnExit ? "ON" : "OFF"}
              </button>
            </div>

            <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 13, maxWidth: 280 }}>
              <strong>{t("settings.startupSection")}</strong>
              <select
                className="aero-select"
                value={config.startupSection}
                onChange={(e) =>
                  updateConfig((c) => ({
                    ...c,
                    startupSection: e.target.value as
                      | "home"
                      | "library"
                      | "achievements"
                      | "media",
                  }))
                }
              >
                <option value="home">{t("sections.home")}</option>
                <option value="library">{t("sections.library")}</option>
                <option value="achievements">{t("sections.achievements")}</option>
                <option value="media">{t("sections.media")}</option>
              </select>
            </label>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 10, borderTop: "1px solid rgba(255,255,255,0.18)", paddingTop: 12 }}>
            <strong style={{ fontSize: 14 }}>{t("settings.qolGameplayTitle")}</strong>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <button
                type="button"
                data-nav
                tabIndex={0}
                className={config.minimizeOnLaunch ? "aero-btn primary" : "aero-btn"}
                onClick={() => {
                  sfx.toggle();
                  updateConfig((c) => ({ ...c, minimizeOnLaunch: !c.minimizeOnLaunch }));
                }}
              >
                {t("settings.minimizeOnLaunch")}: {config.minimizeOnLaunch ? "ON" : "OFF"}
              </button>
              <button
                type="button"
                data-nav
                tabIndex={0}
                className={config.pauseMusicOnLaunch ? "aero-btn primary" : "aero-btn"}
                onClick={() => {
                  sfx.toggle();
                  updateConfig((c) => ({ ...c, pauseMusicOnLaunch: !c.pauseMusicOnLaunch }));
                }}
              >
                {t("settings.pauseMusicOnLaunch")}: {config.pauseMusicOnLaunch ? "ON" : "OFF"}
              </button>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 10, borderTop: "1px solid rgba(255,255,255,0.18)", paddingTop: 12 }}>
            <strong style={{ fontSize: 14 }}>{t("settings.qolUiTitle")}</strong>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12 }}>
              <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 13 }}>
                <strong>{t("settings.uiScale")}</strong>
                <select
                  className="aero-select"
                  value={config.uiScale}
                  onChange={(e) =>
                    updateConfig((c) => ({
                      ...c,
                      uiScale: e.target.value as "compact" | "normal" | "large",
                    }))
                  }
                >
                  <option value="compact">{t("settings.scaleCompact")}</option>
                  <option value="normal">{t("settings.scaleNormal")}</option>
                  <option value="large">{t("settings.scaleLarge")}</option>
                </select>
              </label>

              <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 13 }}>
                <strong>{t("settings.coverSize")}</strong>
                <select
                  className="aero-select"
                  value={config.coverSize}
                  onChange={(e) =>
                    updateConfig((c) => ({
                      ...c,
                      coverSize: e.target.value as "compact" | "normal" | "large",
                    }))
                  }
                >
                  <option value="compact">{t("settings.coverCompact")}</option>
                  <option value="normal">{t("settings.coverNormal")}</option>
                  <option value="large">{t("settings.coverLarge")}</option>
                </select>
              </label>

              <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 13 }}>
                <strong>{t("settings.clockFormat")}</strong>
                <select
                  className="aero-select"
                  value={config.clockFormat}
                  onChange={(e) =>
                    updateConfig((c) => ({
                      ...c,
                      clockFormat: e.target.value as "24h" | "12h",
                    }))
                  }
                >
                  <option value="24h">24h</option>
                  <option value="12h">12h (AM/PM)</option>
                </select>
              </label>
            </div>

            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <button
                type="button"
                data-nav
                tabIndex={0}
                className={config.showGameTitles ? "aero-btn primary" : "aero-btn"}
                onClick={() => {
                  sfx.toggle();
                  updateConfig((c) => ({ ...c, showGameTitles: !c.showGameTitles }));
                }}
              >
                {t("settings.showGameTitles")}: {config.showGameTitles ? "ON" : "OFF"}
              </button>
              <button
                type="button"
                data-nav
                tabIndex={0}
                className={config.showControlHints ? "aero-btn primary" : "aero-btn"}
                onClick={() => {
                  sfx.toggle();
                  updateConfig((c) => ({ ...c, showControlHints: !c.showControlHints }));
                }}
              >
                {t("settings.showControlHints")}: {config.showControlHints ? "ON" : "OFF"}
              </button>
              <button
                type="button"
                data-nav
                tabIndex={0}
                className={config.showClock ? "aero-btn primary" : "aero-btn"}
                onClick={() => {
                  sfx.toggle();
                  updateConfig((c) => ({ ...c, showClock: !c.showClock }));
                }}
              >
                {t("settings.showClock")}: {config.showClock ? "ON" : "OFF"}
              </button>
              <button
                type="button"
                data-nav
                tabIndex={0}
                className={config.reducedMotion ? "aero-btn primary" : "aero-btn"}
                onClick={() => {
                  sfx.toggle();
                  updateConfig((c) => ({ ...c, reducedMotion: !c.reducedMotion }));
                }}
              >
                {t("settings.reducedMotion")}: {config.reducedMotion ? "ON" : "OFF"}
              </button>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 10, borderTop: "1px solid rgba(255,255,255,0.18)", paddingTop: 12 }}>
            <strong style={{ fontSize: 14 }}>{t("settings.qolBackupTitle")}</strong>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <button
                type="button"
                data-nav
                tabIndex={0}
                className="aero-btn"
                onClick={() => {
                  sfx.select();
                  const blob = new Blob([JSON.stringify(config, null, 2)], {
                    type: "application/json",
                  });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = `vitro-settings-${new Date().toISOString().slice(0, 10)}.json`;
                  a.click();
                  setTimeout(() => URL.revokeObjectURL(url), 1000);
                }}
              >
                ⬇ {t("settings.exportConfig")}
              </button>

              <input
                ref={importInputRef}
                type="file"
                accept=".json,application/json"
                style={{ display: "none" }}
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (!file) return;
                  try {
                    const txt = await file.text();
                    const parsed = JSON.parse(txt) as Partial<AppConfig>;
                    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
                      throw new Error("Invalid");
                    }
                    importConfig(parsed);
                    sfx.notify();
                    pushToast({ title: t("settings.importSuccess"), kind: "success" });
                  } catch {
                    pushToast({ title: t("settings.importError"), kind: "error" });
                  }
                }}
              />
              <button
                type="button"
                data-nav
                tabIndex={0}
                className="aero-btn"
                onClick={() => importInputRef.current?.click()}
              >
                ⬆ {t("settings.importConfig")}
              </button>

              <button
                type="button"
                data-nav
                tabIndex={0}
                className="aero-btn"
                onClick={() => {
                  sfx.select();
                  setShortcutsOpen(true);
                }}
              >
                ⌨ {t("settings.openShortcuts")}
              </button>

              <button
                type="button"
                data-nav
                tabIndex={0}
                className="aero-btn"
                style={{
                  background: confirmReset ? "rgba(255, 72, 102, 0.5)" : undefined,
                }}
                onClick={() => {
                  if (!confirmReset) {
                    sfx.select();
                    setConfirmReset(true);
                    return;
                  }
                  sfx.back();
                  resetConfig();
                  setConfirmReset(false);
                  pushToast({ title: t("settings.resetSuccess"), kind: "info" });
                }}
              >
                {confirmReset ? t("settings.confirmResetConfig") : t("settings.resetConfig")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Library */}
      {tab === "library" && (
        <div className="vitro-surface" style={{ padding: 20, display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
            <button
              type="button"
              data-nav
              tabIndex={0}
              className={config.steam.enabled ? "aero-btn primary" : "aero-btn"}
              onClick={() =>
                updateConfig((c) => ({
                  ...c,
                  steam: { ...c.steam, enabled: !c.steam.enabled },
                }))
              }
            >
              {t("settings.steamEnabled")}: {config.steam.enabled ? "ON" : "OFF"}
            </button>
            <input
              className="aero-input"
              style={{ maxWidth: 340 }}
              value={config.steam.pathOverride ?? ""}
              onChange={(e) =>
                updateConfig((c) => ({
                  ...c,
                  steam: { ...c.steam, pathOverride: e.target.value },
                }))
              }
              placeholder={t("settings.steamPath")}
            />
          </div>

          {/* ROM dirs */}
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <strong>{t("settings.romDirs")}</strong>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <select
                className="aero-select"
                style={{ width: "auto" }}
                value={newRomPlatform}
                onChange={(e) => setNewRomPlatform(e.target.value)}
              >
                {ROM_PLATFORMS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                data-nav
                tabIndex={0}
                className="aero-btn"
                onClick={async () => {
                  const dir = await pickFolder();
                  if (dir) {
                    const nextDir = { path: dir, platformId: newRomPlatform };
                    addRomDir(nextDir);
                    const count = await rescan(useConfigStore.getState().config);
                    pushToast({ title: t("settings.scanDone", { count }), kind: "success" });
                  }
                }}
              >
                + {t("settings.addRomDir")}
              </button>
            </div>

            {config.romDirs.map((rd, idx) => (
              <div
                key={`${rd.path}-${idx}`}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "8px 12px",
                  borderRadius: 10,
                  background: "rgba(255,255,255,0.1)",
                  fontSize: 13,
                }}
              >
                <span>
                  <strong>[{rd.platformId.toUpperCase()}]</strong> {rd.path}
                </span>
                <button
                  type="button"
                  className="aero-btn"
                  style={{ padding: "4px 10px", fontSize: 11 }}
                  onClick={() => removeRomDir(idx)}
                >
                  {t("common.remove")}
                </button>
              </div>
            ))}
          </div>

          {/* Emulator per platform */}
          <div style={{ display: "flex", flexDirection: "column", gap: 8, borderTop: "1px solid rgba(255,255,255,0.2)", paddingTop: 12 }}>
            <strong>{t("settings.emulators")}</strong>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <select
                className="aero-select"
                style={{ width: "auto" }}
                value={emuPlatform}
                onChange={(e) => setEmuPlatform(e.target.value)}
              >
                {ROM_PLATFORMS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>

              <select
                className="aero-select"
                style={{ width: "auto" }}
                value=""
                onChange={(e) => {
                  const preset = EMULATOR_PRESETS.find((x) => x.id === e.target.value);
                  if (preset) {
                    setEmulator(emuPlatform, {
                      ...currentEmu,
                      args: preset.argsFor(emuPlatform),
                    });
                  }
                }}
              >
                <option value="">{t("settings.preset")}...</option>
                {EMULATOR_PRESETS.map((pr) => (
                  <option key={pr.id} value={pr.id}>
                    {pr.name}
                  </option>
                ))}
              </select>

              <button
                type="button"
                data-nav
                tabIndex={0}
                className="aero-btn"
                onClick={async () => {
                  const exe = await pickFile([
                    { name: "Executable", extensions: ["exe"] },
                  ]);
                  if (exe) {
                    const cur =
                      useConfigStore.getState().config.emulators[emuPlatform] ?? {
                        exePath: "",
                        args: "",
                      };
                    setEmulator(emuPlatform, {
                      exePath: exe,
                      args: cur.args || '"{rom}"',
                    });
                  }
                }}
              >
                {t("settings.pickExe")}
              </button>
            </div>

            <input
              className="aero-input"
              value={currentEmu.exePath}
              onChange={(e) =>
                setEmulator(emuPlatform, { ...currentEmu, exePath: e.target.value })
              }
              placeholder="C:\Emulators\retroarch.exe"
            />
            <input
              className="aero-input"
              value={currentEmu.args}
              onChange={(e) =>
                setEmulator(emuPlatform, { ...currentEmu, args: e.target.value })
              }
              placeholder={t("settings.args")}
            />

            {Object.entries(config.emulators).filter(([, emu]) => emu.exePath.trim()).length > 0 && (
              <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 4 }}>
                <span style={{ fontSize: 12, opacity: 0.85 }}>{t("library.configuredEmulators")}:</span>
                {Object.entries(config.emulators)
                  .filter(([, emu]) => emu.exePath.trim())
                  .map(([pid, emu]) => (
                    <div
                      key={pid}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        padding: "6px 10px",
                        borderRadius: 10,
                        background: "rgba(255,255,255,0.1)",
                        fontSize: 12,
                        gap: 8,
                      }}
                    >
                      <span
                        style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", cursor: "pointer" }}
                        onClick={() => setEmuPlatform(pid)}
                      >
                        <strong>[{pid.toUpperCase()}]</strong> {emu.exePath}
                      </span>
                      <button
                        type="button"
                        className="aero-btn"
                        style={{ padding: "3px 8px", fontSize: 11 }}
                        onClick={() => setEmulator(pid, { exePath: "", args: "" })}
                      >
                        {t("common.remove")}
                      </button>
                    </div>
                  ))}
              </div>
            )}
          </div>

          <button
            type="button"
            data-nav
            tabIndex={0}
            className="aero-btn primary"
            style={{ alignSelf: "flex-start" }}
            disabled={scanning}
            onClick={async () => {
              sfx.select();
              const count = await rescan(config);
              pushToast({ title: t("settings.scanDone", { count }), kind: "success" });
            }}
          >
            ↻ {scanning ? t("settings.scanning") : t("settings.scanNow")}
          </button>
        </div>
      )}

      {/* RetroAchievements */}
      {tab === "ra" && (
        <div className="vitro-surface" style={{ padding: 20, display: "flex", flexDirection: "column", gap: 12 }}>
          <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 13 }}>
            <strong>{t("settings.raUsername")}</strong>
            <input
              className="aero-input"
              value={config.ra.username}
              onChange={(e) =>
                updateConfig((c) => ({
                  ...c,
                  ra: { ...c.ra, username: e.target.value },
                }))
              }
            />
          </label>
          <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 13 }}>
            <strong>{t("settings.raApiKey")}</strong>
            <input
              type="password"
              className="aero-input"
              value={config.ra.apiKey}
              onChange={(e) =>
                updateConfig((c) => ({
                  ...c,
                  ra: { ...c.ra, apiKey: e.target.value },
                }))
              }
            />
          </label>
          <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
            <button
              type="button"
              data-nav
              tabIndex={0}
              className="aero-btn primary"
              onClick={() => void testRaConnection()}
            >
              {t("settings.raTest")}
            </button>
            {raStatus && <span className="soft-badge">{raStatus}</span>}
          </div>
        </div>
      )}

      {/* Media */}
      {tab === "media" && (
        <div className="vitro-surface" style={{ padding: 20, display: "flex", flexDirection: "column", gap: 14 }}>
          {(["music", "photos", "videos"] as const).map((kind) => (
            <div key={kind} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <strong style={{ fontSize: 13 }}>
                  {t(
                    kind === "music"
                      ? "settings.musicDirs"
                      : kind === "photos"
                        ? "settings.photoDirs"
                        : "settings.videoDirs",
                  )}
                </strong>
                <button
                  type="button"
                  data-nav
                  tabIndex={0}
                  className="aero-btn"
                  style={{ padding: "4px 10px", fontSize: 12 }}
                  onClick={async () => {
                    const dir = await pickFolder();
                    if (dir) {
                      const trimmed = dir.trim();
                      updateConfig((c) => {
                        const existing = c.mediaDirs[kind];
                        if (
                          existing.some(
                            (d) => d.trim().toLowerCase() === trimmed.toLowerCase(),
                          )
                        ) {
                          return c;
                        }
                        return {
                          ...c,
                          mediaDirs: {
                            ...c.mediaDirs,
                            [kind]: [...existing, trimmed],
                          },
                        };
                      });
                    }
                  }}
                >
                  {t("settings.addFolder")}
                </button>
              </div>
              {config.mediaDirs[kind].map((d, idx) => (
                <div
                  key={`${d}-${idx}`}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "6px 10px",
                    borderRadius: 10,
                    background: "rgba(255,255,255,0.1)",
                    fontSize: 12,
                  }}
                >
                  <span>{d}</span>
                  <button
                    type="button"
                    className="aero-btn"
                    style={{ padding: "3px 8px", fontSize: 11 }}
                    onClick={() =>
                      updateConfig((c) => ({
                        ...c,
                        mediaDirs: {
                          ...c.mediaDirs,
                          [kind]: c.mediaDirs[kind].filter((_, i) => i !== idx),
                        },
                      }))
                    }
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          ))}

          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <strong style={{ fontSize: 13 }}>{t("settings.screenshotsDir")}</strong>
            <div style={{ display: "flex", gap: 8 }}>
              <input
                className="aero-input"
                value={config.mediaDirs.screenshots}
                onChange={(e) =>
                  updateConfig((c) => ({
                    ...c,
                    mediaDirs: { ...c.mediaDirs, screenshots: e.target.value },
                  }))
                }
              />
              <button
                type="button"
                data-nav
                tabIndex={0}
                className="aero-btn"
                onClick={async () => {
                  const dir = await pickFolder();
                  if (dir) {
                    updateConfig((c) => ({
                      ...c,
                      mediaDirs: { ...c.mediaDirs, screenshots: dir },
                    }));
                  }
                }}
              >
                {t("settings.chooseFolder")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* News feeds */}
      {tab === "news" && (
        <div className="vitro-surface" style={{ padding: 20, display: "flex", flexDirection: "column", gap: 12 }}>
          <strong>{t("settings.feedsTitle")}</strong>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <input
              className="aero-input"
              style={{ maxWidth: 180 }}
              value={feedName}
              onChange={(e) => setFeedName(e.target.value)}
              placeholder={t("settings.feedName")}
            />
            <input
              className="aero-input"
              style={{ flex: 1, minWidth: 200 }}
              value={feedUrl}
              onChange={(e) => setFeedUrl(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  e.stopPropagation();
                  handleAddFeed();
                }
              }}
              placeholder={t("settings.feedUrl")}
            />
            <button
              type="button"
              data-nav
              tabIndex={0}
              className="aero-btn primary"
              onClick={handleAddFeed}
            >
              + {t("settings.addFeed")}
            </button>
          </div>

          {config.feeds.map((f) => (
            <div
              key={f.id}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 8,
                padding: "8px 12px",
                borderRadius: 10,
                background: "rgba(255,255,255,0.1)",
                fontSize: 13,
              }}
            >
              <button
                type="button"
                className={f.enabled ? "aero-btn primary" : "aero-btn"}
                style={{ padding: "3px 10px", fontSize: 11 }}
                onClick={() =>
                  updateConfig((c) => ({
                    ...c,
                    feeds: c.feeds.map((x) =>
                      x.id === f.id ? { ...x, enabled: !x.enabled } : x,
                    ),
                  }))
                }
              >
                {f.enabled ? "ON" : "OFF"}
              </button>
              <span style={{ fontWeight: 700 }}>{f.name}</span>
              <span style={{ flex: 1, opacity: 0.75, overflow: "hidden", textOverflow: "ellipsis" }}>
                {f.url}
              </span>
              <button
                type="button"
                className="aero-btn"
                style={{ padding: "3px 9px", fontSize: 11 }}
                onClick={() =>
                  updateConfig((c) => ({
                    ...c,
                    feeds: c.feeds.filter((x) => x.id !== f.id),
                  }))
                }
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      )}

      {/* About */}
      {tab === "about" && (
        <div className="vitro-surface" style={{ padding: 24, display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <img
              src={vitroLogo}
              alt="Vitro"
              style={{
                width: 44,
                height: 44,
                borderRadius: 12,
                boxShadow: "0 4px 16px var(--accent-glow)",
              }}
            />
            <h2 style={{ margin: 0 }}>{t("settings.aboutTitle")} v{APP_VERSION}</h2>
            <span className="soft-badge">{t("app.freeBadge")}</span>
          </div>
          <p style={{ margin: 0, opacity: 0.9, maxWidth: 640 }}>{t("settings.aboutDesc")}</p>
        </div>
      )}
    </div>
  );
}
