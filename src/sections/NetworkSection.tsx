import { useTranslation } from "react-i18next";
import { sfx } from "../audio/sfx";
import { LiquidIcon } from "../components/LiquidIcon";
import { INTEGRATIONS } from "../data/mock/network";
import { useConfigStore } from "../stores/configStore";
import { useUiStore } from "../stores/uiStore";

export function NetworkSection() {
  const { t } = useTranslation();
  const config = useConfigStore((s) => s.config);
  const setSection = useUiStore((s) => s.setSection);

  const raConfigured = Boolean(
    config.ra.username.trim() && config.ra.apiKey.trim(),
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 10,
        }}
      >
        <h1 style={{ margin: 0, fontSize: 22 }}>{t("network.title")}</h1>
        <span className="soft-badge">
          <LiquidIcon name="spark" size={16} />
          <span>{t("app.comingSoon")}</span>
        </span>
      </div>

      {/* Coming Soon Banner */}
      <div
        className="vitro-surface"
        style={{
          padding: 28,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          textAlign: "center",
          gap: 12,
        }}
      >
        <LiquidIcon name="network" size={56} />
        <span className="soft-badge" style={{ fontSize: 12, padding: "5px 14px" }}>
          {t("app.comingSoon").toUpperCase()}
        </span>
        <h2 style={{ margin: 0, fontSize: 21 }}>{t("network.comingSoonTitle")}</h2>
        <p style={{ margin: 0, maxWidth: 600, fontSize: 14, opacity: 0.9, lineHeight: 1.5 }}>
          {t("network.comingSoonDesc")}
        </p>
      </div>

      {/* Integrations row */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))",
          gap: 12,
        }}
      >
        {INTEGRATIONS.map((intg) => {
          const isRa = intg.id === "ra";
          return (
            <div
              key={intg.id}
              className="vitro-surface"
              style={{ padding: 16, display: "flex", flexDirection: "column", gap: 8 }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 6,
                }}
              >
                <strong style={{ color: intg.accent, fontSize: 15 }}>{intg.name}</strong>
                <span className="soft-badge" style={{ whiteSpace: "nowrap" }}>
                  {isRa && raConfigured
                    ? `${t("network.connected")}: ${config.ra.username}`
                    : t("app.comingSoon")}
                </span>
              </div>
              <div style={{ fontSize: 13, opacity: 0.88 }}>
                {config.language === "en" ? intg.descEn : intg.descEs}
              </div>
              {isRa && !raConfigured && (
                <button
                  type="button"
                  data-nav
                  tabIndex={0}
                  className="aero-btn"
                  style={{ alignSelf: "flex-start", marginTop: "auto" }}
                  onClick={() => {
                    sfx.select();
                    setSection("settings");
                  }}
                >
                  {t("network.configureRa")}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
