import { AnimatePresence, motion } from "framer-motion";
import { memo } from "react";
import { useTranslation } from "react-i18next";
import { useConfigStore } from "../stores/configStore";
import { useUiStore } from "../stores/uiStore";

export const ControlHintsBar = memo(function ControlHintsBar() {
  const { t } = useTranslation();
  const showControlHints = useConfigStore((s) => s.config.showControlHints);
  const bootSplashVisible = useUiStore((s) => s.bootSplashVisible);
  const startupWizardOpen = useUiStore((s) => s.startupWizardOpen);
  const gamepadConnected = useUiStore((s) => s.gamepadConnected);

  const visible = showControlHints && !bootSplashVisible && !startupWizardOpen;

  const hints = gamepadConnected
    ? [
        { key: "D-Pad", label: t("hints.navigate") },
        { key: "A", label: t("hints.select") },
        { key: "Y", label: t("hints.details") },
        { key: "LB/RB", label: "Tab" },
        { key: "Start", label: t("hints.pause") },
      ]
    : [
        { key: "↑↓←→", label: t("hints.navigate") },
        { key: "Enter", label: t("hints.select") },
        { key: "I", label: t("hints.details") },
        { key: "Ctrl+K", label: t("hints.search") },
        { key: "F1", label: t("hints.help") },
      ];

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 0.85, y: 0 }}
          exit={{ opacity: 0, y: 8 }}
          transition={{ duration: 0.24, ease: "easeOut" }}
          style={{
            position: "fixed",
            right: 16,
            bottom: 14,
            zIndex: 20,
            display: "flex",
            gap: 6,
            flexWrap: "wrap",
            pointerEvents: "none",
          }}
        >
          {hints.map((h) => (
            <span
              key={h.key}
              className="soft-badge"
              style={{
                background: "rgba(6, 20, 44, 0.56)",
                backdropFilter: "blur(8px)",
                fontSize: 10,
                padding: "3px 8px",
              }}
            >
              <strong style={{ color: "var(--accent)" }}>{h.key}</strong> {h.label}
            </span>
          ))}
        </motion.div>
      )}
    </AnimatePresence>
  );
});
