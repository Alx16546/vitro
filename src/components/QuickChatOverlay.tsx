import { useTranslation } from "react-i18next";
import { sfx } from "../audio/sfx";
import { useUiStore } from "../stores/uiStore";

export function QuickChatOverlay() {
  const { t } = useTranslation();
  const quickChatOpen = useUiStore((s) => s.quickChatOpen);
  const setQuickChatOpen = useUiStore((s) => s.setQuickChatOpen);

  if (!quickChatOpen) return null;

  return (
    <div
      data-nav-scope
      style={{
        position: "fixed",
        right: 20,
        bottom: 84,
        zIndex: 80,
        width: 340,
      }}
    >
      <div
        className="vitro-surface vitro-panel-solid"
        style={{
          padding: 18,
          display: "flex",
          flexDirection: "column",
          gap: 10,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <strong style={{ fontSize: 13 }}>{t("network.quickChatTitle")}</strong>
          <button
            type="button"
            data-nav
            tabIndex={0}
            className="aero-btn"
            style={{ padding: "3px 9px", fontSize: 11 }}
            onClick={() => {
              sfx.back();
              setQuickChatOpen(false);
            }}
          >
            ✕
          </button>
        </div>

        <span className="soft-badge" style={{ alignSelf: "flex-start" }}>
          🌐 {t("app.comingSoon")}
        </span>
        <div style={{ fontSize: 13, opacity: 0.9, lineHeight: 1.45 }}>
          {t("network.comingSoonDesc")}
        </div>
      </div>
    </div>
  );
}
