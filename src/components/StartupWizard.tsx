import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  isElectron,
  pickFile,
  pickFolder,
  setAutoLaunch,
  windowControls,
} from "../api/backend";
import vitroLogo from "../assets/vitro-logo.svg";
import { sfx } from "../audio/sfx";
import { EMULATOR_PRESETS, ROM_PLATFORMS } from "../data/platforms";
import { THEMES } from "../data/themes";
import { focusFirstInScope } from "../nav/spatial";
import { useConfigStore } from "../stores/configStore";
import { useLibraryStore } from "../stores/libraryStore";
import { useUiStore } from "../stores/uiStore";

const TOTAL_STEPS = 5;

export function StartupWizard() {
  const { t } = useTranslation();
  const open = useUiStore((s) => s.startupWizardOpen);
  const bootSplashVisible = useUiStore((s) => s.bootSplashVisible);
  const setStartupWizardOpen = useUiStore((s) => s.setStartupWizardOpen);
  const setSection = useUiStore((s) => s.setSection);
  const pushToast = useUiStore((s) => s.pushToast);

  const config = useConfigStore((s) => s.config);
  const updateConfig = useConfigStore((s) => s.updateConfig);
  const setLanguage = useConfigStore((s) => s.setLanguage);
  const setUiStyle = useConfigStore((s) => s.setUiStyle);
  const setTheme = useConfigStore((s) => s.setTheme);
  const installTheme = useConfigStore((s) => s.installTheme);
  const addRomDir = useConfigStore((s) => s.addRomDir);
  const removeRomDir = useConfigStore((s) => s.removeRomDir);
  const setEmulator = useConfigStore((s) => s.setEmulator);
  const completeOnboarding = useConfigStore((s) => s.completeOnboarding);

  const games = useLibraryStore((s) => s.games);
  const scanning = useLibraryStore((s) => s.scanning);
  const rescan = useLibraryStore((s) => s.rescan);

  const [step, setStep] = useState(1);
  const [romPlatform, setRomPlatform] = useState(ROM_PLATFORMS[0].id);
  const [emuPlatform, setEmuPlatform] = useState(ROM_PLATFORMS[0].id);

  const visible = open && !bootSplashVisible;

  useEffect(() => {
    if (open) {
      setStep(1);
    }
  }, [open]);

  useEffect(() => {
    if (!visible) return;
    const id = setTimeout(() => focusFirstInScope(), 40);
    return () => clearTimeout(id);
  }, [visible, step]);

  const finishWizard = async (applyActions: boolean) => {
    completeOnboarding();
    setStartupWizardOpen(false);
    sfx.startup();
    if (applyActions) {
      const latest = useConfigStore.getState().config;
      if (latest.startFullscreen) {
        void windowControls.setFullscreen(true);
      }
      if (latest.startupSection !== "home") {
        setSection(latest.startupSection, false);
      }
      if (games.length === 0 || latest.autoScanOnStartup) {
        const count = await rescan(latest);
        pushToast({ title: t("settings.scanDone", { count }), kind: "success" });
      }
    }
  };

  const currentEmu = config.emulators[emuPlatform] ?? { exePath: "", args: "" };

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          data-nav-scope
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 110,
            background: "rgba(4, 16, 38, 0.72)",
            backdropFilter: config.uiStyle === "glass" ? "blur(18px)" : undefined,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 20,
          }}
        >
          <motion.div
            initial={{ scale: 0.92, opacity: 0, y: 18 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.94, opacity: 0, y: 10 }}
            transition={{ type: "spring", stiffness: 320, damping: 26 }}
            className="vitro-surface vitro-panel-solid"
            style={{
              width: "100%",
              maxWidth: 780,
              maxHeight: "90vh",
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
            }}
          >
            {/* Header */}
            <div
              style={{
                padding: "16px 22px",
                borderBottom: "1px solid rgba(255,255,255,0.18)",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
                flexWrap: "wrap",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <img
                  src={vitroLogo}
                  alt="Vitro"
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 9,
                    boxShadow: "0 2px 12px var(--accent-glow)",
                  }}
                />
                <div>
                  <div style={{ fontWeight: 800, fontSize: 16 }}>Vitro Setup</div>
                  <div style={{ fontSize: 11, opacity: 0.78 }}>
                    {t("startup.stepOf", { current: step, total: TOTAL_STEPS })}
                  </div>
                </div>
              </div>

              {/* Step pills */}
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    data-nav
                    tabIndex={0}
                    onClick={() => {
                      sfx.move();
                      setStep(n);
                    }}
                    style={{
                      width: n === step ? 30 : 12,
                      height: 12,
                      borderRadius: 999,
                      border: "1px solid rgba(255,255,255,0.6)",
                      background:
                        n === step
                          ? "var(--accent)"
                          : n < step
                            ? "var(--accent-2)"
                            : "rgba(255,255,255,0.22)",
                      cursor: "pointer",
                      transition: "all 0.2s ease",
                      padding: 0,
                    }}
                    aria-label={t("startup.stepOf", { current: n, total: TOTAL_STEPS })}
                  />
                ))}
              </div>

              <button
                type="button"
                data-nav
                tabIndex={0}
                className="aero-btn"
                style={{ padding: "5px 12px", fontSize: 12 }}
                onClick={() => void finishWizard(false)}
              >
                {t("startup.skipWizard")}
              </button>
            </div>

            {/* Body */}
            <div
              style={{
                padding: 24,
                overflowY: "auto",
                flex: 1,
                display: "flex",
                flexDirection: "column",
                gap: 16,
              }}
            >
              {/* STEP 1: Welcome & Language */}
              {step === 1 && (
                <>
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    <h2 style={{ margin: 0, fontSize: 24 }}>{t("startup.step1Title")}</h2>
                    <p style={{ margin: 0, opacity: 0.88, fontSize: 14 }}>
                      {t("startup.step1Desc")}
                    </p>
                  </div>

                  <span className="soft-badge" style={{ alignSelf: "flex-start" }}>
                    {t("app.freeBadge")}
                  </span>

                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    <strong style={{ fontSize: 13 }}>{t("settings.language")}</strong>
                    <div style={{ display: "flex", gap: 10 }}>
                      {(["es", "en"] as const).map((lang) => (
                        <button
                          key={lang}
                          type="button"
                          data-nav
                          tabIndex={0}
                          className={
                            config.language === lang ? "aero-btn primary" : "aero-btn"
                          }
                          style={{ flex: 1, padding: "12px 16px" }}
                          onClick={() => {
                            sfx.select();
                            setLanguage(lang);
                          }}
                        >
                          {lang === "es" ? "🇪🇸 Español" : "🇺🇸 English"}
                        </button>
                      ))}
                    </div>
                  </div>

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
                </>
              )}

              {/* STEP 2: Visual Style & Theme */}
              {step === 2 && (
                <>
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    <h2 style={{ margin: 0, fontSize: 22 }}>{t("startup.step2Title")}</h2>
                    <p style={{ margin: 0, opacity: 0.88, fontSize: 14 }}>
                      {t("startup.step2Desc")}
                    </p>
                  </div>

                  <div style={{ display: "flex", gap: 10 }}>
                    {(["glass", "flat"] as const).map((style) => (
                      <button
                        key={style}
                        type="button"
                        data-nav
                        tabIndex={0}
                        className={
                          config.uiStyle === style ? "aero-btn primary" : "aero-btn"
                        }
                        style={{ flex: 1, padding: "11px 14px" }}
                        onClick={() => {
                          sfx.select();
                          setUiStyle(style);
                        }}
                      >
                        {style === "glass" ? `🫧 ${t("pause.glass")}` : `▭ ${t("pause.flat")}`}
                      </button>
                    ))}
                  </div>

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(135px, 1fr))",
                      gap: 10,
                    }}
                  >
                    {THEMES.map((th) => {
                      const active = config.themeId === th.id;
                      return (
                        <button
                          key={th.id}
                          type="button"
                          data-nav
                          tabIndex={0}
                          onClick={() => {
                            sfx.select();
                            installTheme(th.id);
                            setTheme(th.id);
                          }}
                          className="vitro-surface"
                          style={{
                            padding: 10,
                            borderRadius: 14,
                            cursor: "pointer",
                            textAlign: "left",
                            display: "flex",
                            flexDirection: "column",
                            gap: 8,
                            color: "#fff",
                            border: active
                              ? "2px solid var(--accent)"
                              : "1px solid rgba(255,255,255,0.28)",
                          }}
                        >
                          <div
                            style={{
                              height: 36,
                              borderRadius: 9,
                              background: `linear-gradient(135deg, ${th.vars["--bg-start"]}, ${th.vars["--bg-mid"]}, ${th.vars["--bg-end"]})`,
                              border: "1px solid rgba(255,255,255,0.4)",
                            }}
                          />
                          <div style={{ fontSize: 12, fontWeight: 700 }}>{th.name}</div>
                        </button>
                      );
                    })}
                  </div>

                  <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                    <button
                      type="button"
                      data-nav
                      tabIndex={0}
                      className={config.bgAnimation ? "aero-btn primary" : "aero-btn"}
                      onClick={() => {
                        sfx.toggle();
                        updateConfig((c) => ({ ...c, bgAnimation: !c.bgAnimation }));
                      }}
                    >
                      {t("settings.bgAnimation")}:{" "}
                      {config.bgAnimation ? t("common.on") : t("common.off")}
                    </button>
                    <button
                      type="button"
                      data-nav
                      tabIndex={0}
                      className={config.sfx ? "aero-btn primary" : "aero-btn"}
                      onClick={() => {
                        const nextSfx = !config.sfx;
                        updateConfig((c) => ({ ...c, sfx: nextSfx }));
                        if (nextSfx) sfx.toggle();
                      }}
                    >
                      {t("settings.sfx")}: {config.sfx ? t("common.on") : t("common.off")}
                    </button>
                    <button
                      type="button"
                      data-nav
                      tabIndex={0}
                      className="aero-btn"
                      onClick={() => sfx.startup()}
                    >
                      🔔 {t("startup.testSound")}
                    </button>
                  </div>
                </>
              )}

              {/* STEP 3: Games & Emulators */}
              {step === 3 && (
                <>
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    <h2 style={{ margin: 0, fontSize: 22 }}>{t("startup.step3Title")}</h2>
                    <p style={{ margin: 0, opacity: 0.88, fontSize: 14 }}>
                      {t("startup.step3Desc")}
                    </p>
                  </div>

                  <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                    <button
                      type="button"
                      data-nav
                      tabIndex={0}
                      className={config.steam.enabled ? "aero-btn primary" : "aero-btn"}
                      onClick={() => {
                        sfx.toggle();
                        updateConfig((c) => ({
                          ...c,
                          steam: { ...c.steam, enabled: !c.steam.enabled },
                        }));
                      }}
                    >
                      {t("settings.steamEnabled")}:{" "}
                      {config.steam.enabled ? t("common.on") : t("common.off")}
                    </button>
                    <input
                      className="aero-input"
                      style={{ flex: 1, minWidth: 200 }}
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

                  {/* Quick ROM dir */}
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    <strong style={{ fontSize: 13 }}>{t("settings.romDirs")}</strong>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      <select
                        className="aero-select"
                        style={{ width: "auto" }}
                        value={romPlatform}
                        onChange={(e) => setRomPlatform(e.target.value)}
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
                            sfx.select();
                            addRomDir({ path: dir, platformId: romPlatform });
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
                          padding: "6px 10px",
                          borderRadius: 10,
                          background: "rgba(255,255,255,0.1)",
                          fontSize: 12,
                        }}
                      >
                        <span>
                          <strong>[{rd.platformId.toUpperCase()}]</strong> {rd.path}
                        </span>
                        <button
                          type="button"
                          className="aero-btn"
                          style={{ padding: "3px 8px", fontSize: 11 }}
                          onClick={() => removeRomDir(idx)}
                        >
                          {t("common.remove")}
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Quick Emulator setup */}
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    <strong style={{ fontSize: 13 }}>{t("settings.emulators")}</strong>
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
                    {currentEmu.exePath && (
                      <div style={{ fontSize: 12, opacity: 0.85 }}>{currentEmu.exePath}</div>
                    )}
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    <button
                      type="button"
                      data-nav
                      tabIndex={0}
                      className="aero-btn primary"
                      disabled={scanning}
                      onClick={async () => {
                        sfx.select();
                        const count = await rescan(config);
                        pushToast({ title: t("settings.scanDone", { count }), kind: "success" });
                      }}
                    >
                      ↻ {scanning ? t("settings.scanning") : t("startup.step3ScanNow")}
                    </button>
                    <span className="soft-badge">
                      {t("startup.step3GamesFound", { count: games.length })}
                    </span>
                  </div>
                </>
              )}

              {/* STEP 4: Startup & QoL */}
              {step === 4 && (
                <>
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    <h2 style={{ margin: 0, fontSize: 22 }}>{t("startup.step4Title")}</h2>
                    <p style={{ margin: 0, opacity: 0.88, fontSize: 14 }}>
                      {t("startup.step4Desc")}
                    </p>
                  </div>

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                      gap: 10,
                    }}
                  >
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
                      {t("settings.startFullscreen")}:{" "}
                      {config.startFullscreen ? t("common.on") : t("common.off")}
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
                        {t("settings.launchOnOsStartup")}:{" "}
                        {config.launchOnOsStartup ? t("common.on") : t("common.off")}
                      </button>
                    )}

                    <button
                      type="button"
                      data-nav
                      tabIndex={0}
                      className={config.autoScanOnStartup ? "aero-btn primary" : "aero-btn"}
                      onClick={() => {
                        sfx.toggle();
                        updateConfig((c) => ({
                          ...c,
                          autoScanOnStartup: !c.autoScanOnStartup,
                        }));
                      }}
                    >
                      {t("settings.autoScanOnStartup")}:{" "}
                      {config.autoScanOnStartup ? t("common.on") : t("common.off")}
                    </button>

                    <button
                      type="button"
                      data-nav
                      tabIndex={0}
                      className={config.minimizeOnLaunch ? "aero-btn primary" : "aero-btn"}
                      onClick={() => {
                        sfx.toggle();
                        updateConfig((c) => ({
                          ...c,
                          minimizeOnLaunch: !c.minimizeOnLaunch,
                        }));
                      }}
                    >
                      {t("settings.minimizeOnLaunch")}:{" "}
                      {config.minimizeOnLaunch ? t("common.on") : t("common.off")}
                    </button>

                    <button
                      type="button"
                      data-nav
                      tabIndex={0}
                      className={config.pauseMusicOnLaunch ? "aero-btn primary" : "aero-btn"}
                      onClick={() => {
                        sfx.toggle();
                        updateConfig((c) => ({
                          ...c,
                          pauseMusicOnLaunch: !c.pauseMusicOnLaunch,
                        }));
                      }}
                    >
                      {t("settings.pauseMusicOnLaunch")}:{" "}
                      {config.pauseMusicOnLaunch ? t("common.on") : t("common.off")}
                    </button>

                    <button
                      type="button"
                      data-nav
                      tabIndex={0}
                      className={config.showControlHints ? "aero-btn primary" : "aero-btn"}
                      onClick={() => {
                        sfx.toggle();
                        updateConfig((c) => ({
                          ...c,
                          showControlHints: !c.showControlHints,
                        }));
                      }}
                    >
                      {t("settings.showControlHints")}:{" "}
                      {config.showControlHints ? t("common.on") : t("common.off")}
                    </button>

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
                      {t("settings.showGameTitles")}:{" "}
                      {config.showGameTitles ? t("common.on") : t("common.off")}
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
                      {t("settings.reducedMotion")}:{" "}
                      {config.reducedMotion ? t("common.on") : t("common.off")}
                    </button>
                  </div>

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                      gap: 10,
                    }}
                  >
                    <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12 }}>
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

                    <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12 }}>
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

                    <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12 }}>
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
                  </div>
                </>
              )}

              {/* STEP 5: Ready & Controls */}
              {step === 5 && (
                <>
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    <h2 style={{ margin: 0, fontSize: 24 }}>{t("startup.step5Title")}</h2>
                    <p style={{ margin: 0, opacity: 0.88, fontSize: 14 }}>
                      {t("startup.step5Desc")}
                    </p>
                  </div>

                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    {config.playerName.trim() && (
                      <span className="soft-badge">👤 {config.playerName.trim()}</span>
                    )}
                    <span className="soft-badge">
                      🎨 {THEMES.find((th) => th.id === config.themeId)?.name ?? config.themeId}
                    </span>
                    <span className="soft-badge">
                      {config.uiStyle === "glass" ? t("pause.glass") : t("pause.flat")}
                    </span>
                    <span className="soft-badge">
                      🎮 {t("startup.step3GamesFound", { count: games.length })}
                    </span>
                  </div>

                  <div
                    className="vitro-surface"
                    style={{
                      padding: 16,
                      display: "flex",
                      flexDirection: "column",
                      gap: 10,
                    }}
                  >
                    <strong>{t("startup.controlsSummary")}</strong>
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                        gap: 8,
                        fontSize: 13,
                      }}
                    >
                      <div>
                        <strong>↑ ↓ ← → / D-Pad:</strong> {t("shortcuts.move")}
                      </div>
                      <div>
                        <strong>Enter / A:</strong> {t("shortcuts.confirm")}
                      </div>
                      <div>
                        <strong>I / Tab / Y:</strong> {t("shortcuts.details")}
                      </div>
                      <div>
                        <strong>F / X:</strong> {t("shortcuts.favorite")}
                      </div>
                      <div>
                        <strong>Q / E / LB / RB:</strong> {t("shortcuts.switchSection")}
                      </div>
                      <div>
                        <strong>Ctrl+K:</strong> {t("shortcuts.quickSearch")}
                      </div>
                      <div>
                        <strong>F1 / ?:</strong> {t("shortcuts.help")}
                      </div>
                      <div>
                        <strong>Esc / Start:</strong> {t("shortcuts.pauseMenu")}
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Footer */}
            <div
              style={{
                padding: "14px 22px",
                borderTop: "1px solid rgba(255,255,255,0.18)",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 12,
              }}
            >
              <button
                type="button"
                data-nav
                tabIndex={0}
                className="aero-btn"
                disabled={step === 1}
                style={{ opacity: step === 1 ? 0.45 : 1 }}
                onClick={() => {
                  sfx.back();
                  setStep((s) => Math.max(1, s - 1));
                }}
              >
                ← {t("startup.back")}
              </button>

              {step < TOTAL_STEPS ? (
                <button
                  type="button"
                  data-nav
                  tabIndex={0}
                  className="aero-btn primary"
                  onClick={() => {
                    sfx.select();
                    setStep((s) => Math.min(TOTAL_STEPS, s + 1));
                  }}
                >
                  {t("startup.next")} →
                </button>
              ) : (
                <button
                  type="button"
                  data-nav
                  tabIndex={0}
                  className="aero-btn primary"
                  onClick={() => void finishWizard(true)}
                >
                  ✨ {t("startup.finish")}
                </button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
