import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import vitroLogo from "../assets/vitro-logo.svg";
import { sfx } from "../audio/sfx";
import { useConfigStore } from "../stores/configStore";
import { useUiStore } from "../stores/uiStore";

export function BootSplash() {
  const { t } = useTranslation();
  const visible = useUiStore((s) => s.bootSplashVisible);
  const setBootSplashVisible = useUiStore((s) => s.setBootSplashVisible);
  const configLoaded = useConfigStore((s) => s.loaded);
  const reducedMotion = useConfigStore((s) => s.config.reducedMotion);
  const playedRef = useRef(false);

  useEffect(() => {
    if (!visible || !configLoaded) return;
    if (!playedRef.current) {
      playedRef.current = true;
      sfx.startup();
    }
    const duration = reducedMotion ? 500 : 2000;
    const id = setTimeout(() => {
      setBootSplashVisible(false);
    }, duration);
    return () => clearTimeout(id);
  }, [visible, configLoaded, reducedMotion, setBootSplashVisible]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.03 }}
          transition={{ duration: reducedMotion ? 0.15 : 0.42, ease: "easeOut" }}
          onClick={() => setBootSplashVisible(false)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 120,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 22,
            cursor: "pointer",
            background:
              "radial-gradient(circle at 50% 42%, rgba(40, 215, 255, 0.24) 0%, rgba(7, 36, 78, 0.94) 55%, rgba(3, 14, 34, 0.98) 100%)",
            backdropFilter: reducedMotion ? undefined : "blur(18px)",
          }}
        >
          <div
            style={{
              position: "relative",
              width: 126,
              height: 126,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {!reducedMotion && (
              <>
                <span
                  style={{
                    position: "absolute",
                    inset: -6,
                    borderRadius: "50%",
                    border: "2px solid rgba(160, 240, 255, 0.65)",
                    animation: "vitro-boot-ring 1.8s ease-out infinite",
                  }}
                />
                <span
                  style={{
                    position: "absolute",
                    inset: -6,
                    borderRadius: "50%",
                    border: "2px solid rgba(72, 240, 151, 0.45)",
                    animation: "vitro-boot-ring 1.8s ease-out 0.7s infinite",
                  }}
                />
              </>
            )}

            <motion.div
              initial={{ scale: 0.72, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 260, damping: 20 }}
              style={{
                position: "relative",
                overflow: "hidden",
                width: 108,
                height: 108,
                borderRadius: 30,
                padding: 12,
                background:
                  "linear-gradient(180deg, rgba(255,255,255,0.48) 0%, rgba(255,255,255,0.12) 55%, rgba(40,215,255,0.22) 100%)",
                border: "1.5px solid rgba(255,255,255,0.75)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                animation: reducedMotion ? undefined : "vitro-boot-pulse 2s ease-in-out infinite",
              }}
            >
              <img
                src={vitroLogo}
                alt="Vitro"
                style={{ width: "100%", height: "100%", borderRadius: 20 }}
              />
              {!reducedMotion && (
                <span
                  style={{
                    position: "absolute",
                    top: "-10%",
                    left: 0,
                    width: "46%",
                    height: "120%",
                    background:
                      "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.6) 50%, transparent 100%)",
                    animation: "glass-sweep 0.9s ease-out 0.25s forwards",
                    pointerEvents: "none",
                  }}
                />
              )}
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15, duration: 0.4 }}
            style={{ textAlign: "center", display: "flex", flexDirection: "column", gap: 6 }}
          >
            <div
              className="liquid-text"
              style={{
                fontSize: 38,
                fontWeight: 900,
                letterSpacing: "0.04em",
              }}
            >
              Vitro
            </div>
            <div style={{ fontSize: 13, opacity: 0.86 }}>
              {t("startup.bootSubtitle")}
            </div>
          </motion.div>

          {/* Progress shimmer bar */}
          <div
            style={{
              width: 240,
              height: 6,
              borderRadius: 999,
              background: "rgba(255, 255, 255, 0.16)",
              border: "1px solid rgba(255, 255, 255, 0.32)",
              overflow: "hidden",
            }}
          >
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: reducedMotion ? 0.4 : 1.85, ease: "easeInOut" }}
              style={{
                width: "100%",
                height: "100%",
                transformOrigin: "left",
                borderRadius: 999,
                background: "linear-gradient(90deg, var(--accent), var(--accent-2))",
                boxShadow: "0 0 12px var(--accent-glow)",
              }}
            />
          </div>

          <div style={{ fontSize: 11, opacity: 0.65 }}>{t("startup.skipHint")}</div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
