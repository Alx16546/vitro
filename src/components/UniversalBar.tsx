import { AnimatePresence, motion } from "framer-motion";
import { memo, useState } from "react";
import { useTranslation } from "react-i18next";
import { sfx } from "../audio/sfx";
import { SECTIONS, useUiStore } from "../stores/uiStore";
import { LiquidIcon } from "./LiquidIcon";

export const UniversalBar = memo(function UniversalBar() {
  const { t } = useTranslation();
  const section = useUiStore((s) => s.section);
  const barExpanded = useUiStore((s) => s.universalBarExpanded);
  const setSection = useUiStore((s) => s.setSection);
  const cycleSection = useUiStore((s) => s.cycleSection);
  const [hovered, setHovered] = useState(false);

  const expanded = barExpanded || hovered;

  return (
    <div
      style={{
        position: "fixed",
        left: "50%",
        bottom: 14,
        transform: "translateX(-50%)",
        zIndex: 25,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 6,
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <nav
        aria-label="Universal Navigation Bar"
        className="vitro-surface"
        style={{
          display: "flex",
          alignItems: "center",
          gap: 4,
          padding: "6px 10px",
          borderRadius: 999,
          maxWidth: "calc(100vw - 28px)",
          overflowX: "auto",
          transition: "all 0.22s ease",
        }}
      >
        <button
          type="button"
          className="aero-btn"
          style={{ padding: "5px 9px", fontSize: 11, opacity: 0.85, flexShrink: 0 }}
          onClick={() => {
            sfx.move();
            cycleSection(-1);
          }}
          title="L / Q"
        >
          L
        </button>

        {SECTIONS.map((id) => {
          const active = id === section;
          const label = t(`sections.${id}`);
          return (
            <motion.button
              key={id}
              type="button"
              data-nav
              tabIndex={0}
              whileHover={{ scale: 1.07, y: -1 }}
              whileTap={{ scale: 0.94 }}
              onClick={() => {
                sfx.select();
                setSection(id, false);
              }}
              aria-current={active ? "page" : undefined}
              style={{
                position: "relative",
                display: "flex",
                alignItems: "center",
                gap: 5,
                padding: active || expanded ? "6px 10px" : "6px 9px",
                borderRadius: 999,
                border: "1px solid transparent",
                background: "transparent",
                color: "#fff",
                cursor: "pointer",
                fontWeight: active ? 800 : 600,
                fontSize: 12,
                whiteSpace: "nowrap",
                flexShrink: 0,
              }}
            >
              {active && (
                <motion.span
                  layoutId="universal-active-pill"
                  transition={{ type: "spring", stiffness: 420, damping: 30 }}
                  style={{
                    position: "absolute",
                    inset: 0,
                    borderRadius: 999,
                    border: "1px solid var(--accent)",
                    background:
                      "linear-gradient(180deg, rgba(255,255,255,0.34) 0%, var(--bg-mid) 48%, var(--bg-start) 100%)",
                    boxShadow:
                      "inset 0 1.5px 0 rgba(255,255,255,0.88), inset 0 -1px 0 var(--accent), 0 4px 18px var(--accent-glow)",
                    zIndex: 0,
                  }}
                />
              )}
              <span style={{ position: "relative", zIndex: 1, display: "flex", alignItems: "center" }}>
                <LiquidIcon name={id} size={22} active={active} />
              </span>
              <AnimatePresence initial={false}>
                {(active || expanded) && (
                  <motion.span
                    key="label"
                    initial={{ opacity: 0, width: 0 }}
                    animate={{ opacity: 1, width: "auto" }}
                    exit={{ opacity: 0, width: 0 }}
                    transition={{ duration: 0.18, ease: "easeOut" }}
                    style={{
                      position: "relative",
                      zIndex: 1,
                      overflow: "hidden",
                      display: "inline-block",
                    }}
                  >
                    {label}
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.button>
          );
        })}

        <button
          type="button"
          className="aero-btn"
          style={{ padding: "5px 9px", fontSize: 11, opacity: 0.85, flexShrink: 0 }}
          onClick={() => {
            sfx.move();
            cycleSection(1);
          }}
          title="R / E"
        >
          R
        </button>
      </nav>
    </div>
  );
});
