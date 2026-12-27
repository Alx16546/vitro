import { AnimatePresence, motion } from "framer-motion";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { sfx } from "../audio/sfx";
import { focusFirstInScope } from "../nav/spatial";
import { useConfigStore } from "../stores/configStore";
import { useUiStore } from "../stores/uiStore";

export function ShortcutsModal() {
  const { t } = useTranslation();
  const open = useUiStore((s) => s.shortcutsOpen);
  const setOpen = useUiStore((s) => s.setShortcutsOpen);
  const uiStyle = useConfigStore((s) => s.config.uiStyle);

  useEffect(() => {
    if (!open) return;
    const id = setTimeout(() => focusFirstInScope(), 30);
    return () => clearTimeout(id);
  }, [open]);

  const rows: { group: string; items: { label: string; keys: string }[] }[] = [
    {
      group: t("shortcuts.navGroup"),
      items: [
        { label: t("shortcuts.move"), keys: "↑ ↓ ← →  /  D-Pad · Stick" },
        { label: t("shortcuts.confirm"), keys: "Enter  /  A" },
        { label: t("shortcuts.back"), keys: "Backspace  /  B" },
        { label: t("shortcuts.switchSection"), keys: "Q · E  /  LB · RB" },
        { label: t("shortcuts.switchPanel"), keys: "Z · C · PgUp · PgDn  /  LT · RT" },
      ],
    },
    {
      group: t("shortcuts.gamesGroup"),
      items: [
        { label: t("shortcuts.details"), keys: "I · Tab  /  Y" },
        { label: t("shortcuts.favorite"), keys: "F  /  X" },
        { label: t("shortcuts.notifications"), keys: "N  /  Select" },
        { label: t("shortcuts.pauseMenu"), keys: "Esc  /  Start" },
      ],
    },
    {
      group: t("shortcuts.qolGroup"),
      items: [
        { label: t("shortcuts.quickSearch"), keys: "Ctrl + K  /  /" },
        { label: t("shortcuts.help"), keys: "F1  /  ?" },
        { label: t("shortcuts.mute"), keys: "M" },
        { label: t("shortcuts.fullscreen"), keys: "F11" },
        { label: t("shortcuts.quickChat"), keys: "Ctrl + Shift + V" },
      ],
    },
  ];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          data-nav-scope
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 82,
            background: "rgba(4, 16, 36, 0.58)",
            backdropFilter: uiStyle === "glass" ? "blur(12px)" : undefined,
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
            initial={{ scale: 0.92, opacity: 0, y: 12 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.94, opacity: 0, y: 8 }}
            transition={{ type: "spring", stiffness: 360, damping: 28 }}
            className="vitro-surface vitro-panel-solid"
            style={{
              width: "100%",
              maxWidth: 660,
              maxHeight: "84vh",
              padding: 22,
              display: "flex",
              flexDirection: "column",
              gap: 14,
              overflowY: "auto",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h2 style={{ margin: 0, fontSize: 20 }}>{t("shortcuts.title")}</h2>
              <button
                type="button"
                data-nav
                tabIndex={0}
                className="aero-btn"
                style={{ padding: "5px 12px" }}
                onClick={() => {
                  sfx.back();
                  setOpen(false);
                }}
              >
                {t("details.close")}
              </button>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
                gap: 12,
              }}
            >
              {rows.map((section) => (
                <div
                  key={section.group}
                  style={{
                    padding: 14,
                    borderRadius: 14,
                    background: "rgba(255,255,255,0.08)",
                    border: "1px solid rgba(255,255,255,0.18)",
                    display: "flex",
                    flexDirection: "column",
                    gap: 8,
                  }}
                >
                  <strong style={{ fontSize: 13, color: "var(--accent)" }}>
                    {section.group}
                  </strong>
                  {section.items.map((item) => (
                    <div
                      key={item.label}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: 8,
                        fontSize: 12,
                      }}
                    >
                      <span style={{ opacity: 0.9 }}>{item.label}</span>
                      <span className="soft-badge" style={{ whiteSpace: "nowrap" }}>
                        {item.keys}
                      </span>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
