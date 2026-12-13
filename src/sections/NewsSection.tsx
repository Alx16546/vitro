import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { httpGet, openExternalUrl } from "../api/backend";
import vitroLogo from "../assets/vitro-logo.svg";
import { LiquidIcon } from "../components/LiquidIcon";
import { sfx } from "../audio/sfx";
import { CHANGELOG } from "../data/changelog";
import { useConfigStore } from "../stores/configStore";

interface FeedArticle {
  id: string;
  feedId: string;
  feedName: string;
  title: string;
  link: string;
  pubDateMs: number;
  pubDateLabel: string;
  summary: string;
  thumbnail?: string;
}

function stripHtml(raw: string): string {
  const doc = new DOMParser().parseFromString(raw, "text/html");
  return doc.body.textContent?.trim() ?? "";
}

function parseRssOrAtom(
  xmlText: string,
  feedId: string,
  feedName: string,
): FeedArticle[] {
  const doc = new DOMParser().parseFromString(xmlText, "text/xml");
  const items = Array.from(doc.querySelectorAll("item"));

  if (items.length > 0) {
    return items.slice(0, 20).map((item, idx) => {
      const title = item.querySelector("title")?.textContent?.trim() ?? "Untitled";
      const link = item.querySelector("link")?.textContent?.trim() ?? "";
      const dateStr =
        item.querySelector("pubDate")?.textContent?.trim() ??
        item.querySelector("dc\\:date")?.textContent?.trim() ??
        "";
      const descRaw = item.querySelector("description")?.textContent ?? "";
      const mediaThumb =
        item.querySelector("media\\:thumbnail, thumbnail")?.getAttribute("url") ??
        item.querySelector("media\\:content, content")?.getAttribute("url") ??
        item.querySelector("enclosure[type^='image']")?.getAttribute("url") ??
        undefined;

      const parsedMs = dateStr ? Date.parse(dateStr) : 0;
      return {
        id: `${feedId}-${idx}-${link}`,
        feedId,
        feedName,
        title,
        link,
        pubDateMs: Number.isNaN(parsedMs) ? 0 : parsedMs,
        pubDateLabel: parsedMs ? new Date(parsedMs).toLocaleDateString() : "",
        summary: stripHtml(descRaw).slice(0, 180),
        thumbnail: mediaThumb,
      };
    });
  }

  // Atom <entry>
  const entries = Array.from(doc.querySelectorAll("entry"));
  return entries.slice(0, 20).map((entry, idx) => {
    const title = entry.querySelector("title")?.textContent?.trim() ?? "Untitled";
    const link =
      entry.querySelector("link[rel='alternate']")?.getAttribute("href") ??
      entry.querySelector("link")?.getAttribute("href") ??
      "";
    const dateStr =
      entry.querySelector("updated")?.textContent?.trim() ??
      entry.querySelector("published")?.textContent?.trim() ??
      "";
    const summaryRaw =
      entry.querySelector("summary")?.textContent ??
      entry.querySelector("content")?.textContent ??
      "";
    const parsedMs = dateStr ? Date.parse(dateStr) : 0;

    return {
      id: `${feedId}-${idx}-${link}`,
      feedId,
      feedName,
      title,
      link,
      pubDateMs: Number.isNaN(parsedMs) ? 0 : parsedMs,
      pubDateLabel: parsedMs ? new Date(parsedMs).toLocaleDateString() : "",
      summary: stripHtml(summaryRaw).slice(0, 180),
    };
  });
}

export function NewsSection() {
  const { t } = useTranslation();
  const config = useConfigStore((s) => s.config);
  const [tab, setTab] = useState<"vitro" | "feeds">("vitro");
  const [feedFilter, setFeedFilter] = useState<string>("all");
  const [articles, setArticles] = useState<FeedArticle[]>([]);
  const [feedErrors, setFeedErrors] = useState<{ name: string; err: string }[]>([]);
  const [loading, setLoading] = useState(false);

  const enabledFeeds = useMemo(
    () => config.feeds.filter((f) => f.enabled),
    [config.feeds],
  );

  const loadFeeds = useCallback(async () => {
    setLoading(true);
    setFeedErrors([]);
    const settled = await Promise.allSettled(
      enabledFeeds.map(async (feed) => {
        const xml = await httpGet(feed.url);
        return parseRssOrAtom(xml, feed.id, feed.name);
      }),
    );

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

  const visibleArticles =
    feedFilter === "all"
      ? articles
      : articles.filter((a) => a.feedId === feedFilter);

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
              className={feedFilter === "all" ? "aero-btn primary" : "aero-btn"}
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
                className={feedFilter === f.id ? "aero-btn primary" : "aero-btn"}
                onClick={() => setFeedFilter(f.id)}
              >
                {f.name}
              </button>
            ))}
          </div>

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
