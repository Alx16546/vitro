import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { httpGet, openExternalUrl } from "../api/backend";
import vitroLogo from "../assets/vitro-logo.svg";
import { LiquidIcon } from "../components/LiquidIcon";
import { sfx } from "../audio/sfx";
import { CHANGELOG } from "../data/changelog";
import { useConfigStore } from "../stores/configStore";
import { parseRssOrAtom, type FeedArticle } from "../utils/rss";

export { parseRssOrAtom, type FeedArticle };

export function NewsSection() {
  const { t } = useTranslation();
  const config = useConfigStore((s) => s.config);
  const [tab, setTab] = useState<"vitro" | "feeds">("vitro");
  const [feedFilter, setFeedFilter] = useState<string>("all");
  const [articles, setArticles] = useState<FeedArticle[]>([]);
  const [feedErrors, setFeedErrors] = useState<{ name: string; err: string }[]>([]);
  const [loading, setLoading] = useState(false);
  const fetchIdRef = useRef(0);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const enabledFeeds = useMemo(
    () => config.feeds.filter((f) => f.enabled),
    [config.feeds],
  );

  const loadFeeds = useCallback(async () => {
    const reqId = ++fetchIdRef.current;
    setLoading(true);
    setFeedErrors([]);
    const settled = await Promise.allSettled(
      enabledFeeds.map(async (feed) => {
        const xml = await httpGet(feed.url);
        return parseRssOrAtom(xml, feed.id, feed.name);
      }),
    );

    if (!mountedRef.current || reqId !== fetchIdRef.current) return;

    const nextArticles: FeedArticle[] = [];
    const nextErrors: { name: string; err: string }[] = [];

    settled.forEach((res, idx) => {
      const feed = enabledFeeds[idx];
      if (res.status === "fulfilled") {
        nextArticles.push(...res.value);
      } else {
        nextErrors.push({ name: feed.name, err: String(res.reason) });
      }
    });

    nextArticles.sort((a, b) => b.pubDateMs - a.pubDateMs);
    setArticles(nextArticles);
    setFeedErrors(nextErrors);
    setLoading(false);
  }, [enabledFeeds]);

  useEffect(() => {
    if (tab === "feeds" && articles.length === 0 && !loading) {
      void loadFeeds();
    }
  }, [tab]);

  useEffect(() => {
    const onSubTab = () => {
      setTab((prev) => (prev === "vitro" ? "feeds" : "vitro"));
    };
    window.addEventListener("vitro-subtab", onSubTab);
    return () => window.removeEventListener("vitro-subtab", onSubTab);
  }, []);

  const effectiveFeedFilter =
    feedFilter === "all" || enabledFeeds.some((f) => f.id === feedFilter)
      ? feedFilter
      : "all";

  const visibleArticles =
    effectiveFeedFilter === "all"
      ? articles
      : articles.filter((a) => a.feedId === effectiveFeedFilter);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
        <div style={{ display: "flex", gap: 8 }}>
          <button
            type="button"
            data-nav
            tabIndex={0}
            className={tab === "vitro" ? "aero-btn primary" : "aero-btn"}
            onClick={() => {
              sfx.select();
              setTab("vitro");
            }}
          >
            <LiquidIcon name="spark" size={18} active={tab === "vitro"} />
            <span>{t("news.vitroTab")}</span>
          </button>
          <button
            type="button"
            data-nav
            tabIndex={0}
            className={tab === "feeds" ? "aero-btn primary" : "aero-btn"}
            onClick={() => {
              sfx.select();
              setTab("feeds");
            }}
          >
            <LiquidIcon name="news" size={18} active={tab === "feeds"} />
            <span>{t("news.feedsTab")}</span>
          </button>
        </div>

        {tab === "feeds" && (
          <button
            type="button"
            data-nav
            tabIndex={0}
            className="aero-btn"
            disabled={loading}
            onClick={() => {
              sfx.select();
              void loadFeeds();
            }}
          >
            ↻ {t("news.refresh")}
          </button>
        )}
      </div>

      {tab === "vitro" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {CHANGELOG.map((entry) => (
            <div key={entry.version} className="vitro-surface" style={{ padding: 20 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <img
                    src={vitroLogo}
                    alt="Vitro"
                    style={{
                      width: 30,
                      height: 30,
                      borderRadius: 8,
                      boxShadow: "0 2px 10px var(--accent-glow)",
                    }}
                  />
                  <strong className="liquid-text" style={{ fontSize: 18 }}>
                    v{entry.version} —{" "}
                    {config.language === "en" ? entry.titleEn : entry.titleEs}
                  </strong>
                </div>
                <span className="soft-badge">{entry.date}</span>
              </div>
              <ul style={{ margin: 0, paddingLeft: 20, display: "flex", flexDirection: "column", gap: 6 }}>
                {(config.language === "en"
                  ? entry.highlightsEn
                  : entry.highlightsEs
                ).map((h, i) => (
                  <li key={i} style={{ fontSize: 14, opacity: 0.92 }}>
                    {h}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}

      {tab === "feeds" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button
              type="button"
              data-nav
              tabIndex={0}
              className={effectiveFeedFilter === "all" ? "aero-btn primary" : "aero-btn"}
              onClick={() => setFeedFilter("all")}
            >
              {t("news.allFeeds")}
            </button>
            {enabledFeeds.map((f) => (
              <button
                key={f.id}
                type="button"
                data-nav
                tabIndex={0}
                className={effectiveFeedFilter === f.id ? "aero-btn primary" : "aero-btn"}
                onClick={() => setFeedFilter(f.id)}
              >
                {f.name}
              </button>
            ))}
          </div>

          {loading && articles.length === 0 && (
            <div className="vitro-surface" style={{ padding: 24, textAlign: "center" }}>
              {t("news.loading")}
            </div>
          )}

          {feedErrors.length > 0 && (
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {feedErrors.map((fe) => (
                <span
                  key={fe.name}
                  className="soft-badge"
                  style={{ borderColor: "#ff5c7c", background: "rgba(255,92,124,0.22)" }}
                >
                  ⚠ {t("news.feedError", { name: fe.name })}
                </span>
              ))}
            </div>
          )}

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
              gap: 14,
            }}
          >
            {visibleArticles.map((art) => (
              <div
                key={art.id}
                className="vitro-surface"
                style={{
                  padding: 16,
                  display: "flex",
                  flexDirection: "column",
                  gap: 10,
                }}
              >
                {art.thumbnail && (
                  <img
                    src={art.thumbnail}
                    alt=""
                    style={{
                      width: "100%",
                      height: 130,
                      objectFit: "cover",
                      borderRadius: 12,
                    }}
                  />
                )}
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, opacity: 0.8 }}>
                  <span className="soft-badge">{art.feedName}</span>
                  <span>{art.pubDateLabel}</span>
                </div>
                <strong style={{ fontSize: 15 }}>{art.title}</strong>
                {art.summary && (
                  <p style={{ margin: 0, fontSize: 12, opacity: 0.85 }}>
                    {art.summary}
                  </p>
                )}
                {art.link && (
                  <button
                    type="button"
                    data-nav
                    tabIndex={0}
                    className="aero-btn"
                    style={{ marginTop: "auto", alignSelf: "flex-start" }}
                    onClick={() => void openExternalUrl(art.link)}
                  >
                    ↗ {t("news.openExternal")}
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
