import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { sfx } from "../audio/sfx";
import { LiquidIcon } from "../components/LiquidIcon";
import { INITIAL_HUB_ITEMS, type HubItem } from "../data/mock/hub";
import { useConfigStore } from "../stores/configStore";
import { useUiStore } from "../stores/uiStore";

export function HubSection() {
  const { t } = useTranslation();
  const config = useConfigStore((s) => s.config);
  const installTheme = useConfigStore((s) => s.installTheme);
  const setTheme = useConfigStore((s) => s.setTheme);
  const pushToast = useUiStore((s) => s.pushToast);

  const [downloads, setDownloads] = useState<Record<string, number>>({});
  const timersRef = useRef<Set<ReturnType<typeof setInterval>>>(new Set());
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    const timers = timersRef.current;
    return () => {
      mountedRef.current = false;
      for (const id of timers) clearInterval(id);
      timers.clear();
    };
  }, []);

  const startInstall = (item: HubItem) => {
    if (downloads[item.id] !== undefined && downloads[item.id] < 100) return;
    sfx.select();
    let progress = 20;
    setDownloads((prev) => ({ ...prev, [item.id]: progress }));

    const timer = setInterval(() => {
      if (!mountedRef.current) {
        clearInterval(timer);
        timersRef.current.delete(timer);
        return;
      }
      progress = Math.min(100, progress + 40);
      setDownloads((prev) => ({ ...prev, [item.id]: progress }));
      if (progress >= 100) {
        clearInterval(timer);
        timersRef.current.delete(timer);
        if (item.themeId) {
          installTheme(item.themeId);
        }
        sfx.notify();
        pushToast({
          title: `${item.title} — ${t("hub.installed")}`,
          kind: "success",
        });
      }
    }, 180);
    timersRef.current.add(timer);
  };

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
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <h1 style={{ margin: 0, fontSize: 22 }}>{t("hub.title")}</h1>
          <span className="soft-badge">{t("app.freeBadge")}</span>
        </div>
        <span className="soft-badge">
          <LiquidIcon name="spark" size={16} />
          <span>{t("app.comingSoon")}</span>
        </span>
      </div>

      {/* Coming Soon Banner for online community features (no phantom stats) */}
      <div
        className="vitro-surface"
        style={{
          padding: 18,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 14,
          flexWrap: "wrap",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <strong style={{ fontSize: 15, display: "flex", alignItems: "center", gap: 8 }}>
            <LiquidIcon name="hub" size={20} />
            <span>{t("app.comingSoon")}</span>
          </strong>
          <span style={{ fontSize: 13, opacity: 0.9 }}>
            {t("hub.onlineComingSoon")}
          </span>
        </div>
      </div>

      {/* Built-in free themes grid (zero fake counters) */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
          gap: 16,
        }}
      >
        {INITIAL_HUB_ITEMS.map((item) => {
          const progress = downloads[item.id];
          const themeInstalled =
            item.themeId && config.installedThemes.includes(item.themeId);
          const isActiveTheme = item.themeId && config.themeId === item.themeId;

          return (
            <div
              key={item.id}
              className="vitro-surface"
              style={{
                padding: 16,
                display: "flex",
                flexDirection: "column",
                gap: 10,
              }}
            >
              <div
                style={{
                  height: 104,
                  borderRadius: 14,
                  background: `linear-gradient(135deg, ${item.previewGradient[0]}, ${item.previewGradient[1]})`,
                  padding: 12,
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                }}
              >
                <span className="soft-badge" style={{ alignSelf: "flex-start" }}>
                  {t("hub.themes").toUpperCase()}
                </span>
                <strong style={{ fontSize: 17, textShadow: "0 2px 6px rgba(0,0,0,0.4)" }}>
                  {item.title}
                </strong>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12 }}>
                <span>{item.author}</span>
                {item.badge === "vitro" && (
                  <span
                    className="soft-badge"
                    style={{
                      background: "rgba(46, 168, 255, 0.35)",
                      borderColor: "#2ea8ff",
                      color: "#d8f2ff",
                    }}
                  >
                    ✓ {t("hub.verifiedVitro")}
                  </span>
                )}
              </div>

              <div style={{ fontSize: 13, opacity: 0.88 }}>
                {config.language === "en" ? item.descriptionEn : item.descriptionEs}
              </div>

              {progress !== undefined && progress < 100 && (
                <div
                  style={{
                    height: 8,
                    borderRadius: 999,
                    background: "rgba(255,255,255,0.2)",
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      width: `${progress}%`,
                      height: "100%",
                      background: "var(--accent)",
                      transition: "width 0.2s ease",
                    }}
                  />
                </div>
              )}

              <div style={{ display: "flex", gap: 8, marginTop: "auto" }}>
                {themeInstalled && item.themeId ? (
                  <button
                    type="button"
                    data-nav
                    tabIndex={0}
                    className={isActiveTheme ? "aero-btn" : "aero-btn primary"}
                    onClick={() => {
                      sfx.select();
                      setTheme(item.themeId!);
                    }}
                  >
                    ✓ {isActiveTheme ? t("hub.installed") : t("hub.applyTheme")}
                  </button>
                ) : (
                  <button
                    type="button"
                    data-nav
                    tabIndex={0}
                    className="aero-btn primary"
                    onClick={() => startInstall(item)}
                  >
                    {progress !== undefined && progress < 100
                      ? `${t("hub.downloading")} ${progress}%`
                      : `⬇ ${t("hub.download")}`}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
