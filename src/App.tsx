import { listen } from "@tauri-apps/api/event";
import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import { lazy, Suspense, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { httpGet, isElectron, isTauri, listMedia, windowControls } from "./api/backend";
import { sfx } from "./audio/sfx";
import { Background } from "./components/Background";
import { BootSplash } from "./components/BootSplash";
import { ConfirmExitModal } from "./components/ConfirmExitModal";
import { ControlHintsBar } from "./components/ControlHintsBar";
import { DetailsPanel } from "./components/DetailsPanel";
import { LaunchTransition } from "./components/LaunchTransition";
import { PauseMenu } from "./components/PauseMenu";
import { QuickChatOverlay } from "./components/QuickChatOverlay";
import { QuickSearchModal } from "./components/QuickSearchModal";
import { ShortcutsModal } from "./components/ShortcutsModal";
import { StartupWizard } from "./components/StartupWizard";
import { StatusBar } from "./components/StatusBar";
import { ToastContainer } from "./components/ToastContainer";
import { UniversalBar } from "./components/UniversalBar";
import { attachGlobalInput } from "./nav/input";
import { HomeSection } from "./sections/HomeSection";
import { useConfigStore } from "./stores/configStore";
import { useLibraryStore } from "./stores/libraryStore";
import { usePlayerStore } from "./stores/playerStore";
import { useUiStore } from "./stores/uiStore";

const LibrarySection = lazy(() =>
  import("./sections/LibrarySection").then((m) => ({ default: m.LibrarySection })),
);
const AchievementsSection = lazy(() =>
  import("./sections/AchievementsSection").then((m) => ({ default: m.AchievementsSection })),
);
const MediaSection = lazy(() =>
  import("./sections/MediaSection").then((m) => ({ default: m.MediaSection })),
);
const NetworkSection = lazy(() =>
  import("./sections/NetworkSection").then((m) => ({ default: m.NetworkSection })),
);
const HubSection = lazy(() =>
  import("./sections/HubSection").then((m) => ({ default: m.HubSection })),
);
const NewsSection = lazy(() =>
  import("./sections/NewsSection").then((m) => ({ default: m.NewsSection })),
);
const SettingsSection = lazy(() =>
  import("./sections/SettingsSection").then((m) => ({ default: m.SettingsSection })),
);

const SECTION_VARIANTS = {
  enter: (dir: number) => ({
    opacity: 0,
    x: dir === 0 ? 0 : dir * 32,
    y: dir === 0 ? 10 : 0,
    scale: 0.992,
  }),
  center: {
    opacity: 1,
    x: 0,
    y: 0,
    scale: 1,
  },
  exit: (dir: number) => ({
    opacity: 0,
    x: dir === 0 ? 0 : -dir * 22,
    y: dir === 0 ? -8 : 0,
    scale: 0.992,
  }),
};

interface RaRecentItem {
  AchievementID: number;
  Title: string;
  GameTitle: string;
  BadgeName: string;
}

export default function App() {
  const { t } = useTranslation();
  const section = useUiStore((s) => s.section);
  const navDirection = useUiStore((s) => s.navDirection);
  const setSection = useUiStore((s) => s.setSection);
  const setBootSplashVisible = useUiStore((s) => s.setBootSplashVisible);
  const setStartupWizardOpen = useUiStore((s) => s.setStartupWizardOpen);
  const setQuickChatOpen = useUiStore((s) => s.setQuickChatOpen);
  const addNotification = useUiStore((s) => s.addNotification);
  const pushToast = useUiStore((s) => s.pushToast);

  const configLoaded = useConfigStore((s) => s.loaded);
  const reducedMotion = useConfigStore((s) => s.config.reducedMotion);
  const loadConfig = useConfigStore((s) => s.loadConfig);
  const raUsername = useConfigStore((s) => s.config.ra.username);
  const raApiKey = useConfigStore((s) => s.config.ra.apiKey);
  const loadLibrary = useLibraryStore((s) => s.loadLibrary);
  const rescan = useLibraryStore((s) => s.rescan);
  const recordExited = useLibraryStore((s) => s.recordExited);
  const setTracks = usePlayerStore((s) => s.setTracks);
  const setPlayerVolume = usePlayerStore((s) => s.setVolume);
  const startupHandledRef = useRef(false);

  // Startup load
  useEffect(() => {
    void loadConfig();
  }, [loadConfig]);

  useEffect(() => {
    if (!configLoaded) return;
    const cfg = useConfigStore.getState().config;
    setPlayerVolume(cfg.musicVolume);
    void loadLibrary(cfg).then(() => {
      if (cfg.onboardingCompleted && cfg.autoScanOnStartup) {
        void rescan(cfg);
      }
    });
    if (cfg.mediaDirs.music.length > 0) {
      void listMedia(cfg.mediaDirs.music, "audio").then(setTracks).catch(() => {});
    } else {
      setTracks([]);
    }

    if (!startupHandledRef.current) {
      startupHandledRef.current = true;
      if (cfg.skipStartupIntro) {
        setBootSplashVisible(false);
      }
      if (!cfg.onboardingCompleted) {
        setStartupWizardOpen(true);
      } else {
        if (cfg.startupSection && cfg.startupSection !== "home") {
          setSection(cfg.startupSection, false);
        }
        if (cfg.startFullscreen) {
          void windowControls.setFullscreen(true);
        }
      }
    }
  }, [
    configLoaded,
    loadLibrary,
    rescan,
    setPlayerVolume,
    setTracks,
    setBootSplashVisible,
    setStartupWizardOpen,
    setSection,
  ]);

  // Quietly preload primary sections on idle so tab switches are instant
  useEffect(() => {
    if (!configLoaded) return;
    const w = window as unknown as {
      requestIdleCallback?: (cb: () => void) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    const preload = () => {
      void import("./sections/LibrarySection");
      void import("./sections/SettingsSection");
    };
    if (typeof w.requestIdleCallback === "function") {
      const id = w.requestIdleCallback(preload);
      return () => w.cancelIdleCallback?.(id);
    }
    const timer = setTimeout(preload, 1500);
    return () => clearTimeout(timer);
  }, [configLoaded]);

  // Global keyboard & gamepad navigation
  useEffect(() => {
    return attachGlobalInput();
  }, []);

  // Desktop events (Electron & Tauri): game-exited & open-quick-chat
  useEffect(() => {
    if (isElectron()) {
      const api = window.vitroElectron!;
      const unlistenExit = api.onGameExited((payload) => {
        recordExited(payload.gameId, payload.seconds);
        usePlayerStore.getState().resumeAfterGame();
      });
      const unlistenChat = api.onQuickChat(() => {
        sfx.notify();
        setQuickChatOpen(true);
      });
      return () => {
        unlistenExit();
        unlistenChat();
      };
    }

    if (!isTauri()) return;
    let cancelled = false;
    let unlistenExit: (() => void) | undefined;
    let unlistenChat: (() => void) | undefined;

    void listen<{ gameId: string; seconds: number }>("game-exited", (ev) => {
      recordExited(ev.payload.gameId, ev.payload.seconds);
      usePlayerStore.getState().resumeAfterGame();
    }).then((fn) => {
      if (cancelled) fn();
      else unlistenExit = fn;
    });

    void listen("open-quick-chat", () => {
      sfx.notify();
      setQuickChatOpen(true);
    }).then((fn) => {
      if (cancelled) fn();
      else unlistenChat = fn;
    });

    return () => {
      cancelled = true;
      unlistenExit?.();
      unlistenChat?.();
    };
  }, [recordExited, setQuickChatOpen]);

  // RetroAchievements recent achievements 5-min polling
  useEffect(() => {
    const username = raUsername.trim();
    const apiKey = raApiKey.trim();
    if (!username || !apiKey) return;

    let cancelled = false;

    const checkRecent = async () => {
      try {
        const url = `https://retroachievements.org/API/API_GetUserRecentAchievements.php?y=${encodeURIComponent(
          apiKey,
        )}&u=${encodeURIComponent(username)}&m=60`;
        const text = await httpGet(url);
        if (cancelled) return;
        const items = JSON.parse(text) as RaRecentItem[];
        if (!Array.isArray(items)) return;

        let seenIds: number[] = [];
        try {
          const seenRaw = localStorage.getItem("vitro_ra_seen_ids");
          const parsed = seenRaw ? JSON.parse(seenRaw) : [];
          if (Array.isArray(parsed)) {
            seenIds = parsed.filter((x): x is number => typeof x === "number");
          }
        } catch {
          seenIds = [];
        }
        const seen = new Set<number>(seenIds);
        let addedAny = false;

        for (const item of items) {
          if (!seen.has(item.AchievementID)) {
            seen.add(item.AchievementID);
            addedAny = true;
            addNotification({
              id: `ra-${item.AchievementID}`,
              title: `${t("achievements.newUnlock")} · ${item.GameTitle}`,
              body: item.Title,
              timestamp: Date.now(),
              kind: "achievement",
              iconUrl: `https://media.retroachievements.org/Badge/${item.BadgeName}.png`,
            });
            pushToast({
              title: item.Title,
              body: item.GameTitle,
              kind: "success",
            });
          }
        }

        if (addedAny && !cancelled) {
          sfx.notify();
          try {
            localStorage.setItem(
              "vitro_ra_seen_ids",
              JSON.stringify(Array.from(seen).slice(-200)),
            );
          } catch {
            // Ignore localStorage quota failure
          }
        }
      } catch {
        // Silent background polling failure
      }
    };

    void checkRecent();
    const id = setInterval(checkRecent, 5 * 60 * 1000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [raUsername, raApiKey, addNotification, pushToast, t]);

  return (
    <MotionConfig reducedMotion={reducedMotion ? "always" : "user"}>
      <Background />
      <div className="vitro-app">
        <StatusBar />
        <main className="vitro-main">
          <Suspense
            fallback={
              <div
                style={{
                  height: "100%",
                  display: "grid",
                  placeItems: "center",
                  opacity: 0.78,
                }}
              >
                <div
                  className="vitro-surface"
                  style={{
                    padding: "12px 22px",
                    borderRadius: 999,
                    fontSize: 13,
                    fontWeight: 700,
                  }}
                >
                  Vitro…
                </div>
              </div>
            }
          >
            <AnimatePresence mode="wait" custom={navDirection}>
              <motion.div
                key={section}
                custom={navDirection}
                variants={SECTION_VARIANTS}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ type: "spring", stiffness: 360, damping: 32, mass: 0.78 }}
                style={{ height: "100%" }}
              >
                {section === "home" && <HomeSection />}
                {section === "library" && <LibrarySection />}
                {section === "achievements" && <AchievementsSection />}
                {section === "media" && <MediaSection />}
                {section === "network" && <NetworkSection />}
                {section === "hub" && <HubSection />}
                {section === "news" && <NewsSection />}
                {section === "settings" && <SettingsSection />}
              </motion.div>
            </AnimatePresence>
          </Suspense>
        </main>
        <UniversalBar />
      </div>

      <PauseMenu />
      <DetailsPanel />
      <QuickChatOverlay />
      <QuickSearchModal />
      <ShortcutsModal />
      <ConfirmExitModal />
      <ControlHintsBar />
      <LaunchTransition />
      <StartupWizard />
      <BootSplash />
      <ToastContainer />
    </MotionConfig>
  );
}
