import { AnimatePresence, motion } from "framer-motion";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { isDesktop, launchGame, windowControls } from "../api/backend";
import { sfx } from "../audio/sfx";
import { useConfigStore } from "../stores/configStore";
import { useLibraryStore } from "../stores/libraryStore";
import { usePlayerStore } from "../stores/playerStore";
import { useUiStore } from "../stores/uiStore";
import { GameCover } from "./GameCover";

export function LaunchTransition() {
  const { t } = useTranslation();
  const launchingGame = useUiStore((s) => s.launchingGame);
  const setLaunchingGame = useUiStore((s) => s.setLaunchingGame);
  const pushToast = useUiStore((s) => s.pushToast);

  const config = useConfigStore((s) => s.config);
  const recordLaunch = useLibraryStore((s) => s.recordLaunch);

  useEffect(() => {
    if (!launchingGame) return;
    let cancelled = false;
    sfx.launch();
    const initialCfg = useConfigStore.getState().config;
    if (initialCfg.pauseMusicOnLaunch) {
      usePlayerStore.getState().pauseForGame();
    }

    const timer = setTimeout(async () => {
      if (cancelled) return;
      const game = launchingGame;
      const latest = useConfigStore.getState().config;
      try {
        const emu =
          game.source === "rom" ? latest.emulators[game.platformId] : undefined;
        await launchGame(game, emu, latest.minimizeOnLaunch);
        if (cancelled) return;
        recordLaunch(game.id);
        if (!isDesktop()) {
          usePlayerStore.getState().resumeAfterGame();
          pushToast({
            title: `${t("details.play")}: ${game.title}`,
            body: "Browser preview mode",
            kind: "info",
          });
        } else if (latest.minimizeOnLaunch && game.source !== "steam") {
          void windowControls.minimize();
        }
      } catch (err) {
        usePlayerStore.getState().resumeAfterGame();
        if (!cancelled) {
          pushToast({
            title: String(err),
            kind: "error",
          });
        }
      } finally {
        if (!cancelled) {
          setLaunchingGame(null);
        }
      }
    }, 900);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [launchingGame, recordLaunch, setLaunchingGame, pushToast, t]);

  const reduced = config.reducedMotion;

  return (
    <AnimatePresence>
      {launchingGame && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduced ? 0.14 : 0.28 }}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 90,
            background:
              "radial-gradient(circle at 50% 45%, rgba(40, 215, 255, 0.20) 0%, rgba(4, 16, 36, 0.90) 65%)",
            backdropFilter: reduced ? undefined : "blur(20px)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 20,
          }}
        >
          <div
            style={{
              position: "relative",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {!reduced && (
              <>
                <span
                  style={{
                    position: "absolute",
                    width: 240,
                    height: 240,
                    borderRadius: "50%",
                    border: "2px solid rgba(160, 240, 255, 0.55)",
                    animation: "vitro-boot-ring 1.3s ease-out infinite",
                    pointerEvents: "none",
                  }}
                />
                <span
                  style={{
                    position: "absolute",
                    width: 240,
                    height: 240,
                    borderRadius: "50%",
                    border: "2px solid rgba(72, 240, 151, 0.42)",
                    animation: "vitro-boot-ring 1.3s ease-out 0.45s infinite",
                    pointerEvents: "none",
                  }}
                />
              </>
            )}

            <motion.div
              initial={{ scale: 0.82, opacity: 0.4, y: 12 }}
              animate={{ scale: 1.06, opacity: 1, y: 0 }}
              transition={
                reduced
                  ? { duration: 0.16 }
                  : { type: "spring", stiffness: 220, damping: 20 }
              }
              style={{
                position: "relative",
                width: 210,
                height: 295,
                borderRadius: 20,
                overflow: "hidden",
                boxShadow:
                  "0 24px 64px var(--accent-glow), inset 0 1.5px 0 rgba(255,255,255,0.8)",
                border: "2px solid rgba(255,255,255,0.7)",
              }}
            >
              <GameCover game={launchingGame} />
              {!reduced && (
                <div
                  style={{
                    position: "absolute",
                    top: "-15%",
                    left: 0,
                    width: "48%",
                    height: "130%",
                    background:
                      "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.52) 50%, transparent 100%)",
                    animation: "glass-sweep 0.9s ease-out forwards",
                    pointerEvents: "none",
                  }}
                />
              )}
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: reduced ? 0 : 0.1, duration: 0.28 }}
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 8,
            }}
          >
            <div
              className="liquid-text"
              style={{ fontSize: 22, fontWeight: 800, letterSpacing: "0.02em" }}
            >
              {launchingGame.title}
            </div>
            <span className="soft-badge" style={{ fontSize: 12 }}>
              ▶ {t("details.play")}…
            </span>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
