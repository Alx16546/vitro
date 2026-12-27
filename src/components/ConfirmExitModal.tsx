import { AnimatePresence, motion } from "framer-motion";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { windowControls } from "../api/backend";
import { sfx } from "../audio/sfx";
import { focusFirstInScope } from "../nav/spatial";
import { useConfigStore } from "../stores/configStore";
import { useUiStore } from "../stores/uiStore";

export function ConfirmExitModal() {
  const { t } = useTranslation();
  const open = useUiStore((s) => s.confirmExitOpen);
  const setOpen = useUiStore((s) => s.setConfirmExitOpen);
  const uiStyle = useConfigStore((s) => s.config.uiStyle);

  useEffect(() => {
    if (!open) return;
    const id = setTimeout(() => focusFirstInScope(), 30);
    return () => clearTimeout(id);
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          data-nav-scope
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 100,
            background: "rgba(3, 12, 28, 0.62)",
            backdropFilter: uiStyle === "glass" ? "blur(10px)" : undefined,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 20,
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              sfx.back();
              setOpen(false);
            }
          }}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.92, opacity: 0 }}
            transition={{ type: "spring", stiffness: 360, damping: 28 }}
            className="vitro-surface vitro-panel-solid"
            style={{
              width: "100%",
              maxWidth: 400,
              padding: 22,
              display: "flex",
              flexDirection: "column",
              gap: 14,
              textAlign: "center",
            }}
          >
            <h2 style={{ margin: 0, fontSize: 20 }}>{t("exit.title")}</h2>
            <p style={{ margin: 0, opacity: 0.85, fontSize: 13 }}>{t("exit.desc")}</p>
            <div style={{ display: "flex", gap: 10, justifyContent: "center" }}>
              <button
                type="button"
                data-nav
                tabIndex={0}
                className="aero-btn"
                onClick={() => {
                  sfx.back();
                  setOpen(false);
                }}
              >
                {t("common.cancel")}
              </button>
              <button
                type="button"
                data-nav
                tabIndex={0}
                className="aero-btn"
                style={{ background: "rgba(255, 72, 102, 0.48)" }}
                onClick={() => void windowControls.close()}
              >
                {t("exit.confirm")}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
