import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { httpGet } from "../api/backend";
import { sfx } from "../audio/sfx";
import { LiquidIcon } from "../components/LiquidIcon";
import { useConfigStore } from "../stores/configStore";
import { useUiStore } from "../stores/uiStore";

interface RaCompletionGame {
  GameID: number;
  Title: string;
  ConsoleID: number;
  ConsoleName: string;
  ImageIcon: string;
  MaxPossible: number;
  NumAwarded: number;
  NumAwardedHardcore: number;
  HighestAwardKind?: string | null;
  MostRecentAwardedDate?: string | null;
}

interface RaCompletionResponse {
  Count?: number;
  Total?: number;
  Results?: RaCompletionGame[];
}

export function AchievementsSection() {
  const { t } = useTranslation();
  const ra = useConfigStore((s) => s.config.ra);
  const setSection = useUiStore((s) => s.setSection);
  const setFocusedDetails = useUiStore((s) => s.setFocusedDetails);
  const setDetailsOpen = useUiStore((s) => s.setDetailsOpen);

  const [view, setView] = useState<"2x2" | "list">("2x2");
  const [platformFilter, setPlatformFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<"recent" | "pctDesc" | "pctAsc">("recent");
  const [page, setPage] = useState(0);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<RaCompletionGame[]>([]);
  const fetchIdRef = useRef(0);

  const configured = Boolean(ra.username.trim() && ra.apiKey.trim());

  const fetchProgress = useCallback(async () => {
    if (!configured) return;
    const reqId = ++fetchIdRef.current;
    setLoading(true);
    setError(null);
    try {
      const url = `https://retroachievements.org/API/API_GetUserCompletionProgress.php?y=${encodeURIComponent(
        ra.apiKey.trim(),
      )}&u=${encodeURIComponent(ra.username.trim())}&c=500`;
      const text = await httpGet(url);
      if (reqId !== fetchIdRef.current) return;
      const parsed = JSON.parse(text) as RaCompletionResponse;
      setResults(Array.isArray(parsed.Results) ? parsed.Results : []);
      setPage(0);
    } catch (err) {
      if (reqId !== fetchIdRef.current) return;
      setError(String(err));
    } finally {
      if (reqId === fetchIdRef.current) {
        setLoading(false);
      }
    }
  }, [configured, ra.apiKey, ra.username]);

  useEffect(() => {
    void fetchProgress();
  }, [fetchProgress]);

  const consoles = useMemo(() => {
    return Array.from(new Set(results.map((r) => r.ConsoleName))).sort();
  }, [results]);

  const filtered = useMemo(() => {
    const base =
      platformFilter === "all"
        ? results
        : results.filter((r) => r.ConsoleName === platformFilter);

    const pct = (g: RaCompletionGame) =>
      g.MaxPossible > 0
        ? (Math.max(g.NumAwardedHardcore, g.NumAwarded) / g.MaxPossible) * 100
        : 0;

    return [...base].sort((a, b) => {
      if (sortBy === "pctDesc") return pct(b) - pct(a);
      if (sortBy === "pctAsc") return pct(a) - pct(b);
      const da = a.MostRecentAwardedDate ? Date.parse(a.MostRecentAwardedDate) : 0;
      const db = b.MostRecentAwardedDate ? Date.parse(b.MostRecentAwardedDate) : 0;
      return db - da;
    });
  }, [results, platformFilter, sortBy]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / 4));
  const safePage = Math.min(page, pageCount - 1);
  const paged2x2 = filtered.slice(safePage * 4, safePage * 4 + 4);

  useEffect(() => {
    const onSubTab = (ev: Event) => {
      const delta = (ev as CustomEvent<-1 | 1>).detail;
      if (view === "2x2" && pageCount > 1) {
        setPage((p) => (Math.min(p, pageCount - 1) + delta + pageCount) % pageCount);
      }
    };
    window.addEventListener("vitro-subtab", onSubTab);
    return () => window.removeEventListener("vitro-subtab", onSubTab);
  }, [view, pageCount]);

  if (!configured) {
    return (
      <div
        className="vitro-surface"
        style={{
          padding: 38,
          textAlign: "center",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 12,
        }}
      >
        <LiquidIcon name="achievements" size={56} />
        <h2 style={{ margin: 0 }}>{t("achievements.notConfiguredTitle")}</h2>
        <p style={{ margin: 0, maxWidth: 480, opacity: 0.85 }}>
          {t("achievements.notConfiguredDesc")}
        </p>
        <button
          type="button"
          data-nav
          tabIndex={0}
          className="aero-btn primary"
          onClick={() => {
            sfx.select();
            setSection("settings");
          }}
        >
          {t("achievements.openSettings")}
        </button>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* Header & filters */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 10,
        }}
      >
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <h1 style={{ margin: 0, fontSize: 22 }}>{t("achievements.title")}</h1>
          <span className="soft-badge">{ra.username}</span>
        </div>

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <button
            type="button"
            data-nav
            tabIndex={0}
            className={view === "2x2" ? "aero-btn primary" : "aero-btn"}
            onClick={() => {
              sfx.select();
              setView("2x2");
            }}
          >
            {t("achievements.grid2x2")}
          </button>
          <button
            type="button"
            data-nav
            tabIndex={0}
            className={view === "list" ? "aero-btn primary" : "aero-btn"}
            onClick={() => {
              sfx.select();
              setView("list");
            }}
          >
            {t("achievements.list")}
          </button>

          <select
            className="aero-select"
            style={{ width: "auto" }}
            value={platformFilter}
            onChange={(e) => {
              setPlatformFilter(e.target.value);
              setPage(0);
            }}
          >
            <option value="all">{t("achievements.allPlatforms")}</option>
            {consoles.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            className="aero-select"
            style={{ width: "auto" }}
            value={sortBy}
            onChange={(e) =>
              setSortBy(e.target.value as "recent" | "pctDesc" | "pctAsc")
            }
          >
            <option value="recent">{t("achievements.sortRecent")}</option>
            <option value="pctDesc">{t("achievements.sortPctDesc")}</option>
            <option value="pctAsc">{t("achievements.sortPctAsc")}</option>
          </select>
        </div>
      </div>

      {loading && (
        <div className="vitro-surface" style={{ padding: 24, textAlign: "center" }}>
          {t("achievements.loading")}
        </div>
      )}

      {error && (
        <div
          className="vitro-surface"
          style={{
            padding: 20,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <span>
            {t("achievements.error")}: {error}
          </span>
          <button
            type="button"
            data-nav
            tabIndex={0}
            className="aero-btn primary"
            onClick={() => void fetchProgress()}
          >
            {t("achievements.retry")}
          </button>
        </div>
      )}

      {!loading && !error && filtered.length === 0 && (
        <div className="vitro-surface" style={{ padding: 28, textAlign: "center" }}>
          {t("achievements.empty")}
        </div>
      )}

      {!loading && !error && filtered.length > 0 && view === "2x2" && (
        <>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
              gap: 16,
            }}
          >
            {paged2x2.map((g) => {
              const isMastered = g.HighestAwardKind === "mastered";
              const isCompleted = g.HighestAwardKind === "completed";
              const earned = Math.max(g.NumAwardedHardcore, g.NumAwarded);
              const pct = g.MaxPossible > 0 ? Math.round((earned / g.MaxPossible) * 100) : 0;
              const detailPayload = {
                kind: "achievement" as const,
                gameId: g.GameID,
                title: g.Title,
                consoleName: g.ConsoleName,
                imageIcon: g.ImageIcon,
                maxPossible: g.MaxPossible,
                numAwarded: g.NumAwarded,
                numAwardedHardcore: g.NumAwardedHardcore,
                highestAwardKind: g.HighestAwardKind ?? undefined,
                mostRecentAwardedDate: g.MostRecentAwardedDate ?? undefined,
              };

              return (
                <button
                  key={g.GameID}
                  type="button"
                  data-nav
                  tabIndex={0}
                  onFocus={() => setFocusedDetails(detailPayload)}
                  onClick={() => {
                    sfx.select();
                    setFocusedDetails(detailPayload);
                    setDetailsOpen(true);
                  }}
                  className={`vitro-surface ${isMastered ? "mastered-gold-border" : ""}`}
                  style={{
                    padding: 18,
                    display: "flex",
                    gap: 14,
                    alignItems: "center",
                    textAlign: "left",
                    color: "inherit",
                    cursor: "pointer",
                  }}
                >
                  <img
                    src={`https://media.retroachievements.org${g.ImageIcon}`}
                    alt={g.Title}
                    style={{ width: 76, height: 76, borderRadius: 14, flexShrink: 0 }}
                  />
                  <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 6 }}>
                    <strong style={{ fontSize: 16 }}>{g.Title}</strong>
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      <span className="soft-badge">{g.ConsoleName}</span>
                      {isMastered && (
                        <span className="soft-badge" style={{ color: "#ffd54f" }}>
                          ★ {t("achievements.hardcoreMastered")}
                        </span>
                      )}
                      {isCompleted && !isMastered && (
                        <span className="soft-badge">
                          {t("achievements.softcoreCompleted")}
                        </span>
                      )}
                    </div>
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
                          width: `${pct}%`,
                          height: "100%",
                          background: isMastered ? "#ffd54f" : "var(--accent)",
                        }}
                      />
                    </div>
                    <div style={{ fontSize: 12, opacity: 0.85 }}>
                      {earned} / {g.MaxPossible} ({pct}%)
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {pageCount > 1 && (
            <div style={{ display: "flex", justifyContent: "center", gap: 10, alignItems: "center" }}>
              <button
                type="button"
                data-nav
                tabIndex={0}
                className="aero-btn"
                onClick={() => {
                  sfx.move();
                  setPage((p) => (Math.min(p, pageCount - 1) - 1 + pageCount) % pageCount);
                }}
              >
                ←
              </button>
              <span style={{ fontSize: 13 }}>
                {t("achievements.page", { current: safePage + 1, total: pageCount })}
              </span>
              <button
                type="button"
                data-nav
                tabIndex={0}
                className="aero-btn"
                onClick={() => {
                  sfx.move();
                  setPage((p) => (Math.min(p, pageCount - 1) + 1) % pageCount);
                }}
              >
                →
              </button>
            </div>
          )}
        </>
      )}

      {!loading && !error && filtered.length > 0 && view === "list" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {filtered.map((g) => {
            const isMastered = g.HighestAwardKind === "mastered";
            const earned = Math.max(g.NumAwardedHardcore, g.NumAwarded);
            const pct = g.MaxPossible > 0 ? Math.round((earned / g.MaxPossible) * 100) : 0;
            const detailPayload = {
              kind: "achievement" as const,
              gameId: g.GameID,
              title: g.Title,
              consoleName: g.ConsoleName,
              imageIcon: g.ImageIcon,
              maxPossible: g.MaxPossible,
              numAwarded: g.NumAwarded,
              numAwardedHardcore: g.NumAwardedHardcore,
              highestAwardKind: g.HighestAwardKind ?? undefined,
              mostRecentAwardedDate: g.MostRecentAwardedDate ?? undefined,
            };

            return (
              <button
                key={g.GameID}
                type="button"
                data-nav
                tabIndex={0}
                onFocus={() => setFocusedDetails(detailPayload)}
                onClick={() => {
                  sfx.select();
                  setFocusedDetails(detailPayload);
                  setDetailsOpen(true);
                }}
                className={`vitro-surface ${isMastered ? "mastered-gold-border" : ""}`}
                style={{
                  padding: "10px 14px",
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  color: "inherit",
                  textAlign: "left",
                  cursor: "pointer",
                }}
              >
                <img
                  src={`https://media.retroachievements.org${g.ImageIcon}`}
                  alt=""
                  style={{ width: 46, height: 46, borderRadius: 10 }}
                />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <strong>{g.Title}</strong>
                  <div style={{ fontSize: 12, opacity: 0.8 }}>{g.ConsoleName}</div>
                </div>
                <span className="soft-badge">
                  {earned}/{g.MaxPossible} ({pct}%)
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
