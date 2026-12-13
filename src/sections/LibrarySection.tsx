import { motion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { isDesktop, pickFile, pickFolder } from "../api/backend";
import { sfx } from "../audio/sfx";
import { GameCover } from "../components/GameCover";
import { LiquidIcon } from "../components/LiquidIcon";
import {
  EMULATOR_PRESETS,
  PLATFORMS,
  PLATFORM_MAP,
  ROM_PLATFORMS,
} from "../data/platforms";
import { useConfigStore } from "../stores/configStore";
import { useLibraryStore } from "../stores/libraryStore";
import { useUiStore } from "../stores/uiStore";
import type { Collection, Game } from "../types";

interface FranchiseSuggestion {
  franchise: string;
  gameIds: string[];
}

function detectFranchises(games: Game[]): FranchiseSuggestion[] {
  const buckets = new Map<string, string[]>();
  const skip = new Set(["the", "super", "new", "el", "la", "los", "las"]);

  for (const g of games) {
    const clean = g.title
      .replace(/[:\-–—].*$/, "")
      .replace(/\s+\d+$/, "")
      .trim();
    const words = clean.split(/\s+/).filter(Boolean);
    if (words.length === 0) continue;
    let prefix = words[0];
    if (skip.has(words[0].toLowerCase()) && words.length > 1) {
      prefix = `${words[0]} ${words[1]}`;
    } else if (words.length > 1 && words[0].length <= 4) {
      prefix = `${words[0]} ${words[1]}`;
    }
    const key = prefix.toLowerCase();
    const arr = buckets.get(key) ?? [];
    arr.push(g.id);
    buckets.set(key, arr);
  }

  const suggestions: FranchiseSuggestion[] = [];
  for (const [key, ids] of buckets.entries()) {
    if (ids.length >= 2) {
      const sampleGame = games.find((g) => g.id === ids[0]);
      const display = sampleGame
        ? sampleGame.title.slice(0, key.length)
        : key;
      suggestions.push({ franchise: display, gameIds: ids });
    }
  }
  return suggestions.sort((a, b) => b.gameIds.length - a.gameIds.length);
}

export function LibrarySection() {
  const { t } = useTranslation();
  const games = useLibraryStore((s) => s.games);
  const scanning = useLibraryStore((s) => s.scanning);
  const rescan = useLibraryStore((s) => s.rescan);
  const addExeGame = useLibraryStore((s) => s.addExeGame);
  const addRomGame = useLibraryStore((s) => s.addRomGame);
  const toggleGameInCollection = useLibraryStore((s) => s.toggleGameInCollection);

  const config = useConfigStore((s) => s.config);
  const updateConfig = useConfigStore((s) => s.updateConfig);
  const addRomDir = useConfigStore((s) => s.addRomDir);
  const setEmulator = useConfigStore((s) => s.setEmulator);
  const addCollection = useConfigStore((s) => s.addCollection);
  const updateCollection = useConfigStore((s) => s.updateCollection);
  const removeCollection = useConfigStore((s) => s.removeCollection);

  const setFocusedDetails = useUiStore((s) => s.setFocusedDetails);
  const setLaunchingGame = useUiStore((s) => s.setLaunchingGame);
  const setSection = useUiStore((s) => s.setSection);
  const pushToast = useUiStore((s) => s.pushToast);

  const [tab, setTab] = useState<"platforms" | "all" | "collections">("platforms");
  const [selectedPlatform, setSelectedPlatform] = useState<string | null>(null);
  const [selectedCollection, setSelectedCollection] = useState<string | null>(null);
  const [hoveredTitle, setHoveredTitle] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterMode, setFilterMode] = useState<"all" | "favorites" | "recent" | "unplayed">("all");
  const [sortMode, setSortMode] = useState<
    "title-asc" | "title-desc" | "recent" | "playtime" | "added"
  >("title-asc");
  const [newColName, setNewColName] = useState("");
  const [franchiseSuggestions, setFranchiseSuggestions] = useState<
    FranchiseSuggestion[] | null
  >(null);
  const [romModalOpen, setRomModalOpen] = useState(false);
  const [emuModalOpen, setEmuModalOpen] = useState(false);
  const [romPlatform, setRomPlatform] = useState(ROM_PLATFORMS[0].id);
  const [emuPlatform, setEmuPlatform] = useState(ROM_PLATFORMS[0].id);

  useEffect(() => {
    const onBack = () => {
      if (selectedPlatform) {
        setSelectedPlatform(null);
        setHoveredTitle(null);
      } else if (selectedCollection) {
        setSelectedCollection(null);
        setHoveredTitle(null);
      }
    };
    const onSubTab = () => {
      setTab((prev) =>
        prev === "platforms" ? "all" : prev === "all" ? "collections" : "platforms",
      );
      setSelectedPlatform(null);
      setSelectedCollection(null);
    };
    window.addEventListener("vitro-back", onBack);
    window.addEventListener("vitro-subtab", onSubTab);
    return () => {
      window.removeEventListener("vitro-back", onBack);
      window.removeEventListener("vitro-subtab", onSubTab);
    };
  }, [selectedPlatform, selectedCollection]);

  const platformsWithGames = useMemo(() => {
    const counts = new Map<string, number>();
    for (const g of games) {
      counts.set(g.platformId, (counts.get(g.platformId) ?? 0) + 1);
    }
    return PLATFORMS.filter((p) => (counts.get(p.id) ?? 0) > 0).map((p) => ({
      platform: p,
      count: counts.get(p.id) ?? 0,
    }));
  }, [games]);

  const activeGames = useMemo(() => {
    let base: Game[] = [];
    if (selectedPlatform) {
      base = games.filter((g) => g.platformId === selectedPlatform);
    } else if (selectedCollection) {
      base = games.filter((g) => g.collections.includes(selectedCollection));
    } else if (tab === "all") {
      base = games;
    } else {
      return [];
    }

    const q = searchQuery.trim().toLowerCase();
    const filtered = base.filter((g) => {
      if (filterMode === "favorites" && !g.favorite) return false;
      if (filterMode === "recent" && !g.lastPlayed) return false;
      if (filterMode === "unplayed" && g.playtimeSec > 0) return false;
      if (!q) return true;
      const platName = PLATFORM_MAP[g.platformId]?.name.toLowerCase() ?? "";
      return (
        g.title.toLowerCase().includes(q) ||
        g.platformId.toLowerCase().includes(q) ||
        platName.includes(q)
      );
    });

    const sorted = [...filtered];
    sorted.sort((a, b) => {
      switch (sortMode) {
        case "title-desc":
          return b.title.toLowerCase().localeCompare(a.title.toLowerCase());
        case "recent":
          return (b.lastPlayed ?? 0) - (a.lastPlayed ?? 0);
        case "playtime":
          return (b.playtimeSec || 0) - (a.playtimeSec || 0);
        case "added":
          return (b.addedAt || 0) - (a.addedAt || 0);
        case "title-asc":
        default:
          return a.title.toLowerCase().localeCompare(b.title.toLowerCase());
      }
    });
    return sorted;
  }, [games, selectedPlatform, selectedCollection, tab, searchQuery, filterMode, sortMode]);

  const showGameGrid = Boolean(selectedPlatform || selectedCollection || (tab === "all" && games.length > 0));
  const coverMinWidth =
    config.coverSize === "compact" ? 116 : config.coverSize === "large" ? 192 : 148;

  const handleAddExe = async () => {
    if (isDesktop()) {
      const path = await pickFile([{ name: "Executable", extensions: ["exe"] }]);
      if (!path) return;
      const stem = path.split(/[\\/]/).pop()?.replace(/\.exe$/i, "") ?? "PC Game";
      const game = addExeGame(path, stem);
      pushToast({ title: game.title, kind: "success" });
    } else {
      const title = window.prompt("PC (.exe) Game Title:", "Indie Game");
      if (title?.trim()) {
        const game = addExeGame(`C:\\Games\\${title.trim()}.exe`, title.trim());
        pushToast({ title: game.title, kind: "success" });
      }
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* Top toolbar */}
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
          {(selectedPlatform || selectedCollection) ? (
            <button
              type="button"
              data-nav
              tabIndex={0}
              className="aero-btn"
              onClick={() => {
                sfx.back();
                setSelectedPlatform(null);
                setSelectedCollection(null);
                setHoveredTitle(null);
              }}
            >
              ← {t("library.backToPlatforms")}
            </button>
          ) : (
            <>
              <button
                type="button"
                data-nav
                tabIndex={0}
                className={tab === "platforms" ? "aero-btn primary" : "aero-btn"}
                onClick={() => {
                  sfx.select();
                  setTab("platforms");
                }}
              >
                {t("library.platforms")}
              </button>
              <button
                type="button"
                data-nav
                tabIndex={0}
                className={tab === "all" ? "aero-btn primary" : "aero-btn"}
                onClick={() => {
                  sfx.select();
                  setTab("all");
                }}
              >
                {t("library.allGames")} ({games.length})
              </button>
              <button
                type="button"
                data-nav
                tabIndex={0}
                className={tab === "collections" ? "aero-btn primary" : "aero-btn"}
                onClick={() => {
                  sfx.select();
                  setTab("collections");
                }}
              >
                {t("library.collections")}
              </button>
            </>
          )}

          {selectedPlatform && (
            <span className="soft-badge">
              {PLATFORM_MAP[selectedPlatform]?.name ?? selectedPlatform} (
              {activeGames.length})
            </span>
          )}
          {selectedCollection && (
            <span className="soft-badge">
              {config.collections.find((c) => c.id === selectedCollection)?.name} (
              {activeGames.length})
            </span>
          )}
        </div>

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {games.length > 0 && (
            <button
              type="button"
              data-nav
              tabIndex={0}
              className="aero-btn"
              onClick={() => {
                const pool = activeGames.length > 0 ? activeGames : games;
                const pick = pool[Math.floor(Math.random() * pool.length)];
                if (!pick) return;
                sfx.select();
                setFocusedDetails({ kind: "game", gameId: pick.id });
                setLaunchingGame(pick);
              }}
            >
              🎲 {t("library.randomGame")}
            </button>
          )}
          <button
            type="button"
            data-nav
            tabIndex={0}
            className="aero-btn"
            onClick={() => {
              sfx.select();
              setRomModalOpen(true);
            }}
          >
            + {t("library.addRom")}
          </button>
          <button
            type="button"
            data-nav
            tabIndex={0}
            className="aero-btn"
            onClick={() => {
              sfx.select();
              setEmuModalOpen(true);
            }}
          >
            ⚙ {t("library.emulators")}
          </button>
          <button
            type="button"
            data-nav
            tabIndex={0}
            className="aero-btn"
            onClick={() => void handleAddExe()}
          >
            + {t("library.addExe")}
          </button>
          <button
            type="button"
            data-nav
            tabIndex={0}
            className="aero-btn"
            disabled={scanning}
            onClick={async () => {
              sfx.select();
              const count = await rescan(config);
              pushToast({ title: t("settings.scanDone", { count }), kind: "success" });
            }}
          >
            ↻ {scanning ? t("settings.scanning") : t("library.rescan")}
          </button>
        </div>
      </div>

      {/* Empty Library CTA */}
      {games.length === 0 && (
        <div
          className="vitro-surface"
          style={{
            padding: 36,
            textAlign: "center",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 12,
          }}
        >
          <LiquidIcon name="library" size={56} />
          <h2 style={{ margin: 0 }}>{t("library.emptyTitle")}</h2>
          <p style={{ margin: 0, maxWidth: 460, opacity: 0.85 }}>
            {t("library.emptyDesc")}
          </p>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center" }}>
            <button
              type="button"
              data-nav
              tabIndex={0}
              className="aero-btn primary"
              onClick={() => {
                sfx.select();
                setRomModalOpen(true);
              }}
            >
              + {t("library.addRom")}
            </button>
            <button
              type="button"
              data-nav
              tabIndex={0}
              className="aero-btn"
              onClick={() => {
                sfx.select();
                setEmuModalOpen(true);
              }}
            >
              ⚙ {t("library.emulators")}
            </button>
            <button
              type="button"
              data-nav
              tabIndex={0}
              className="aero-btn"
              onClick={() => {
                sfx.select();
                setSection("settings");
              }}
            >
              {t("library.openSettings")}
            </button>
          </div>
        </div>
      )}

      {/* QoL Filter/Sort/Search Bar & Game Covers Grid */}
      {showGameGrid && (
        <>
          <div
            className="vitro-surface"
            style={{
              padding: "10px 12px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 10,
              flexWrap: "wrap",
            }}
          >
            <input
              className="aero-input"
              style={{ flex: "1 1 200px", minWidth: 180, maxWidth: 320 }}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t("library.searchPlaceholder")}
            />

            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {(["all", "favorites", "recent", "unplayed"] as const).map((fm) => (
                <button
                  key={fm}
                  type="button"
                  data-nav
                  tabIndex={0}
                  className={filterMode === fm ? "aero-btn primary" : "aero-btn"}
                  style={{ padding: "5px 11px", fontSize: 12 }}
                  onClick={() => {
                    sfx.move();
                    setFilterMode(fm);
                  }}
                >
                  {t(
                    fm === "all"
                      ? "library.filterAll"
                      : fm === "favorites"
                        ? "library.filterFavorites"
                        : fm === "recent"
                          ? "library.filterRecent"
                          : "library.filterUnplayed",
                  )}
                </button>
              ))}
            </div>

            <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
              <select
                className="aero-select"
                style={{ width: "auto", padding: "6px 10px", fontSize: 12 }}
                value={sortMode}
                onChange={(e) =>
                  setSortMode(
                    e.target.value as
                      | "title-asc"
                      | "title-desc"
                      | "recent"
                      | "playtime"
                      | "added",
                  )
                }
              >
                <option value="title-asc">{t("library.sortTitleAsc")}</option>
                <option value="title-desc">{t("library.sortTitleDesc")}</option>
                <option value="recent">{t("library.sortRecent")}</option>
                <option value="playtime">{t("library.sortPlaytime")}</option>
                <option value="added">{t("library.sortAdded")}</option>
              </select>

              {(["compact", "normal", "large"] as const).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  data-nav
                  tabIndex={0}
                  className={config.coverSize === sz ? "aero-btn primary" : "aero-btn"}
                  style={{ padding: "5px 9px", fontSize: 11 }}
                  title={t("library.coverSize")}
                  onClick={() => {
                    sfx.move();
                    updateConfig((c) => ({ ...c, coverSize: sz }));
                  }}
                >
                  {sz === "compact" ? "S" : sz === "normal" ? "M" : "L"}
                </button>
              ))}
            </div>
          </div>

          {hoveredTitle && (
            <div
              className="vitro-surface"
              style={{
                alignSelf: "center",
                padding: "5px 16px",
                borderRadius: 999,
                fontSize: 13,
                fontWeight: 700,
              }}
            >
              {hoveredTitle}
            </div>
          )}

          {activeGames.length === 0 ? (
            <div className="vitro-surface" style={{ padding: 28, textAlign: "center" }}>
              {selectedCollection && !searchQuery && filterMode === "all"
                ? t("library.emptyCollection")
                : t("library.noMatches")}
            </div>
          ) : (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: `repeat(auto-fill, minmax(${coverMinWidth}px, 1fr))`,
                gap: 18,
              }}
            >
              {activeGames.map((game, idx) => (
                <motion.button
                  key={game.id}
                  type="button"
                  data-nav
                  tabIndex={0}
                  title={game.title}
                  aria-label={game.title}
                  initial={{ opacity: 0, y: 12, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{
                    type: "spring",
                    stiffness: 340,
                    damping: 26,
                    delay: Math.min(idx * 0.02, 0.25),
                  }}
                  whileHover={{ y: -5, scale: 1.045 }}
                  whileTap={{ scale: 0.96 }}
                  onFocus={() => {
                    sfx.select();
                    setHoveredTitle(game.title);
                    setFocusedDetails({ kind: "game", gameId: game.id });
                  }}
                  onMouseEnter={() => {
                    setHoveredTitle(game.title);
                    setFocusedDetails({ kind: "game", gameId: game.id });
                  }}
                  onMouseLeave={() => setHoveredTitle(null)}
                  onClick={() => {
                    setFocusedDetails({ kind: "game", gameId: game.id });
                    setLaunchingGame(game);
                  }}
                  className="vitro-surface"
                  style={{
                    padding: 0,
                    borderRadius: 16,
                    overflow: "hidden",
                    aspectRatio: "2 / 3",
                    cursor: "pointer",
                    position: "relative",
                  }}
                >
                  <GameCover game={game} />
                  <div
                    style={{
                      position: "absolute",
                      inset: 0,
                      background:
                        "linear-gradient(135deg, rgba(255,255,255,0.34) 0%, rgba(255,255,255,0.06) 36%, transparent 60%)",
                      pointerEvents: "none",
                    }}
                  />
                  {game.favorite && (
                    <span
                      style={{
                        position: "absolute",
                        top: 8,
                        right: 8,
                        width: 24,
                        height: 24,
                        borderRadius: "50%",
                        background: "rgba(0,0,0,0.5)",
                        color: "#ffd54f",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: 13,
                      }}
                    >
                      ★
                    </span>
                  )}
                  {config.showGameTitles && (
                    <div
                      style={{
                        position: "absolute",
                        inset: "auto 0 0 0",
                        padding: "18px 8px 7px",
                        background:
                          "linear-gradient(180deg, transparent 0%, rgba(4, 14, 30, 0.88) 70%)",
                        color: "#fff",
                        fontSize: 11,
                        fontWeight: 700,
                        textAlign: "left",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {game.title}
                    </div>
                  )}
                </motion.button>
              ))}
            </div>
          )}
        </>
      )}

      {/* Platforms View */}
      {!selectedPlatform && !selectedCollection && tab === "platforms" && games.length > 0 && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
            gap: 16,
          }}
        >
          {platformsWithGames.map(({ platform, count }, idx) => (
            <motion.button
              key={platform.id}
              type="button"
              data-nav
              tabIndex={0}
              initial={{ opacity: 0, y: 12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{
                type: "spring",
                stiffness: 330,
                damping: 26,
                delay: Math.min(idx * 0.03, 0.25),
              }}
              whileHover={{ y: -4, scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onFocus={() =>
                setFocusedDetails({ kind: "platform", platformId: platform.id })
              }
              onClick={() => {
                sfx.select();
                setSelectedPlatform(platform.id);
              }}
              className="vitro-surface"
              style={{
                padding: 20,
                textAlign: "left",
                cursor: "pointer",
                color: "#fff",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                minHeight: 144,
                background: `linear-gradient(140deg, ${platform.gradient[0]}dd, ${platform.gradient[1]}ee)`,
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                }}
              >
                {platform.icon ? (
                  <span
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: "50%",
                      overflow: "hidden",
                      border: "1.5px solid rgba(255,255,255,0.65)",
                      boxShadow: "0 4px 12px rgba(0,0,0,0.28)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <img
                      src={platform.icon}
                      alt={platform.name}
                      style={{
                        width: "100%",
                        height: "100%",
                        objectFit: "cover",
                        transform: "scale(1.06)",
                      }}
                    />
                  </span>
                ) : (
                  <span
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: 14,
                      background: "rgba(255,255,255,0.22)",
                      border: "1px solid rgba(255,255,255,0.45)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 18,
                      fontWeight: 900,
                      letterSpacing: "0.04em",
                    }}
                  >
                    {platform.glyph}
                  </span>
                )}
                <span className="soft-badge">
                  {t("library.gamesCount", { count })}
                </span>
              </div>
              <strong style={{ fontSize: 17, marginTop: 14 }}>{platform.name}</strong>
            </motion.button>
          ))}
        </div>
      )}

      {/* Collections View */}
      {!selectedPlatform && !selectedCollection && tab === "collections" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <input
              className="aero-input"
              style={{ maxWidth: 280 }}
              value={newColName}
              onChange={(e) => setNewColName(e.target.value)}
              placeholder={t("library.collectionNamePlaceholder")}
            />
            <button
              type="button"
              data-nav
              tabIndex={0}
              className="aero-btn primary"
              onClick={() => {
                if (!newColName.trim()) return;
                const col: Collection = {
                  id: `col-${Date.now()}`,
                  name: newColName.trim(),
                  pinned: false,
                };
                addCollection(col);
                setNewColName("");
                sfx.select();
              }}
            >
              {t("library.create")}
            </button>
            <button
              type="button"
              data-nav
              tabIndex={0}
              className="aero-btn"
              onClick={() => {
                sfx.select();
                setFranchiseSuggestions(detectFranchises(games));
              }}
            >
              ✨ {t("library.groupFranchise")}
            </button>
          </div>

          {franchiseSuggestions && (
            <div className="vitro-surface" style={{ padding: 16, display: "flex", flexDirection: "column", gap: 10 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <strong>{t("library.franchiseSuggestions")}</strong>
                <button
                  type="button"
                  className="aero-btn"
                  style={{ padding: "4px 10px" }}
                  onClick={() => setFranchiseSuggestions(null)}
                >
                  ✕
                </button>
              </div>
              {franchiseSuggestions.length === 0 ? (
                <div style={{ fontSize: 13, opacity: 0.8 }}>{t("library.noSuggestions")}</div>
              ) : (
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                  {franchiseSuggestions.map((s) => (
                    <div
                      key={s.franchise}
                      style={{
                        padding: "8px 12px",
                        borderRadius: 12,
                        background: "rgba(255,255,255,0.12)",
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                      }}
                    >
                      <span>
                        <strong>{s.franchise}</strong> ({s.gameIds.length})
                      </span>
                      <button
                        type="button"
                        data-nav
                        tabIndex={0}
                        className="aero-btn primary"
                        style={{ padding: "4px 10px", fontSize: 11 }}
                        onClick={() => {
                          const colId = `col-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
                          addCollection({
                            id: colId,
                            name: s.franchise,
                            franchise: s.franchise,
                            pinned: false,
                          });
                          s.gameIds.forEach((gid) => toggleGameInCollection(gid, colId));
                          setFranchiseSuggestions((prev) =>
                            prev?.filter((x) => x.franchise !== s.franchise) ?? null,
                          );
                          sfx.select();
                        }}
                      >
                        {t("library.acceptGroup")}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))",
              gap: 14,
            }}
          >
            {config.collections.map((col) => {
              const count = games.filter((g) => g.collections.includes(col.id)).length;
              return (
                <div
                  key={col.id}
                  className="vitro-surface"
                  style={{
                    padding: 16,
                    display: "flex",
                    flexDirection: "column",
                    gap: 10,
                  }}
                >
                  <button
                    type="button"
                    data-nav
                    tabIndex={0}
                    onClick={() => {
                      sfx.select();
                      setSelectedCollection(col.id);
                    }}
                    style={{
                      background: "none",
                      border: "none",
                      color: "inherit",
                      textAlign: "left",
                      cursor: "pointer",
                      padding: 0,
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <strong style={{ fontSize: 16, display: "flex", alignItems: "center", gap: 8 }}>
                      <LiquidIcon name="collection" size={20} />
                      <span>{col.name}</span>
                    </strong>
                    <span className="soft-badge">{count}</span>
                  </button>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    <button
                      type="button"
                      data-nav
                      tabIndex={0}
                      className={col.pinned ? "aero-btn primary" : "aero-btn"}
                      style={{ padding: "4px 10px", fontSize: 11 }}
                      onClick={() => {
                        sfx.select();
                        updateCollection(col.id, { pinned: !col.pinned });
                      }}
                    >
                      📌 {col.pinned ? t("library.unpinHome") : t("library.pinHome")}
                    </button>
                    <button
                      type="button"
                      data-nav
                      tabIndex={0}
                      className="aero-btn"
                      style={{ padding: "4px 10px", fontSize: 11 }}
                      onClick={() => {
                        const nextName = window.prompt(t("library.rename"), col.name);
                        if (nextName?.trim()) {
                          updateCollection(col.id, { name: nextName.trim() });
                        }
                      }}
                    >
                      {t("library.rename")}
                    </button>
                    <button
                      type="button"
                      data-nav
                      tabIndex={0}
                      className="aero-btn"
                      style={{
                        padding: "4px 10px",
                        fontSize: 11,
                        background: "rgba(255,72,102,0.35)",
                      }}
                      onClick={() => {
                        sfx.back();
                        removeCollection(col.id);
                      }}
                    >
                      {t("library.delete")}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Add ROM Modal */}
      {romModalOpen && (
        <div
          data-nav-scope
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 75,
            background: "rgba(4,16,36,0.62)",
            backdropFilter: config.uiStyle === "glass" ? "blur(10px)" : undefined,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 20,
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              sfx.back();
              setRomModalOpen(false);
            }
          }}
        >
          <div
            className="vitro-surface vitro-panel-solid"
            style={{
              width: "100%",
              maxWidth: 480,
              padding: 22,
              display: "flex",
              flexDirection: "column",
              gap: 14,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 style={{ margin: 0 }}>{t("library.romSetupTitle")}</h3>
              <button
                type="button"
                data-nav
                tabIndex={0}
                className="aero-btn"
                style={{ padding: "4px 10px" }}
                onClick={() => {
                  sfx.back();
                  setRomModalOpen(false);
                }}
              >
                ✕
              </button>
            </div>

            <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 13 }}>
              <strong>{t("library.selectPlatform")}</strong>
              <select
                className="aero-select"
                value={romPlatform}
                onChange={(e) => setRomPlatform(e.target.value)}
              >
                {ROM_PLATFORMS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.extensions.join(", ")})
                  </option>
                ))}
              </select>
            </label>

            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <button
                type="button"
                data-nav
                tabIndex={0}
                className="aero-btn primary"
                onClick={async () => {
                  const exts = PLATFORM_MAP[romPlatform]?.extensions ?? [];
                  if (isDesktop()) {
                    const file = await pickFile(
                      exts.length > 0
                        ? [{ name: PLATFORM_MAP[romPlatform]?.short ?? "ROM", extensions: exts }]
                        : undefined,
                    );
                    if (!file) return;
                    const g = addRomGame(file, romPlatform);
                    sfx.select();
                    pushToast({ title: t("library.romAdded", { title: g.title }), kind: "success" });
                    setRomModalOpen(false);
                  } else {
                    const name = window.prompt("ROM Name:", "Super Mario World (USA)");
                    if (name?.trim()) {
                      const ext = exts[0] ?? "rom";
                      const g = addRomGame(`C:\\ROMs\\${romPlatform}\\${name.trim()}.${ext}`, romPlatform);
                      sfx.select();
                      pushToast({ title: t("library.romAdded", { title: g.title }), kind: "success" });
                      setRomModalOpen(false);
                    }
                  }
                }}
              >
                📄 {t("library.pickRomFile")}
              </button>

              <button
                type="button"
                data-nav
                tabIndex={0}
                className="aero-btn"
                onClick={async () => {
                  const dir = await pickFolder();
                  if (!dir) return;
                  const nextDir = { path: dir, platformId: romPlatform };
                  addRomDir(nextDir);
                  const nextConfig = {
                    ...config,
                    romDirs: [...config.romDirs, nextDir],
                  };
                  const count = await rescan(nextConfig);
                  sfx.select();
                  pushToast({ title: t("settings.scanDone", { count }), kind: "success" });
                  setRomModalOpen(false);
                }}
              >
                📁 {t("library.pickRomFolder")}
              </button>
            </div>

            <div
              style={{
                borderTop: "1px solid rgba(255,255,255,0.2)",
                paddingTop: 12,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 8,
                flexWrap: "wrap",
                fontSize: 12,
              }}
            >
              <span>
                <strong>{t("library.optionalEmulator")}:</strong>{" "}
                {config.emulators[romPlatform]?.exePath || t("details.noEmulator")}
              </span>
              <button
                type="button"
                data-nav
                tabIndex={0}
                className="aero-btn"
                style={{ padding: "5px 12px", fontSize: 12 }}
                onClick={() => {
                  setEmuPlatform(romPlatform);
                  setRomModalOpen(false);
                  setEmuModalOpen(true);
                }}
              >
                ⚙ {t("library.emulators")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Emulators Modal */}
      {emuModalOpen && (
        <div
          data-nav-scope
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 75,
            background: "rgba(4,16,36,0.62)",
            backdropFilter: config.uiStyle === "glass" ? "blur(10px)" : undefined,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 20,
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              sfx.back();
              setEmuModalOpen(false);
            }
          }}
        >
          <div
            className="vitro-surface vitro-panel-solid"
            style={{
              width: "100%",
              maxWidth: 540,
              maxHeight: "86vh",
              overflowY: "auto",
              padding: 22,
              display: "flex",
              flexDirection: "column",
              gap: 12,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 style={{ margin: 0 }}>{t("library.emulatorSetupTitle")}</h3>
              <button
                type="button"
                data-nav
                tabIndex={0}
                className="aero-btn"
                style={{ padding: "4px 10px" }}
                onClick={() => {
                  sfx.back();
                  setEmuModalOpen(false);
                }}
              >
                ✕
              </button>
            </div>

            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <select
                className="aero-select"
                style={{ flex: 1, minWidth: 180 }}
                value={emuPlatform}
                onChange={(e) => setEmuPlatform(e.target.value)}
              >
                {ROM_PLATFORMS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>

              <select
                className="aero-select"
                style={{ width: "auto" }}
                value=""
                onChange={(e) => {
                  const preset = EMULATOR_PRESETS.find((x) => x.id === e.target.value);
                  if (preset) {
                    const cur = config.emulators[emuPlatform] ?? { exePath: "", args: "" };
                    setEmulator(emuPlatform, {
                      ...cur,
                      args: preset.argsFor(emuPlatform),
                    });
                  }
                }}
              >
                <option value="">{t("settings.preset")}...</option>
                {EMULATOR_PRESETS.map((pr) => (
                  <option key={pr.id} value={pr.id}>
                    {pr.name}
                  </option>
                ))}
              </select>

              <button
                type="button"
                data-nav
                tabIndex={0}
                className="aero-btn primary"
                onClick={async () => {
                  const exe = await pickFile([{ name: "Executable", extensions: ["exe"] }]);
                  if (exe) {
                    const cur = config.emulators[emuPlatform] ?? { exePath: "", args: "" };
                    setEmulator(emuPlatform, {
                      exePath: exe,
                      args: cur.args || '"{rom}"',
                    });
                  }
                }}
              >
                {t("settings.pickExe")}
              </button>
            </div>

            <input
              className="aero-input"
              value={config.emulators[emuPlatform]?.exePath ?? ""}
              onChange={(e) => {
                const cur = config.emulators[emuPlatform] ?? { exePath: "", args: "" };
                setEmulator(emuPlatform, { ...cur, exePath: e.target.value });
              }}
              placeholder="C:\Emulators\retroarch.exe"
            />

            <input
              className="aero-input"
              value={config.emulators[emuPlatform]?.args ?? ""}
              onChange={(e) => {
                const cur = config.emulators[emuPlatform] ?? { exePath: "", args: "" };
                setEmulator(emuPlatform, { ...cur, args: e.target.value });
              }}
              placeholder={t("settings.args")}
            />

            <div style={{ borderTop: "1px solid rgba(255,255,255,0.2)", paddingTop: 10, display: "flex", flexDirection: "column", gap: 6 }}>
              <strong style={{ fontSize: 12 }}>{t("library.configuredEmulators")}</strong>
              {Object.entries(config.emulators).filter(([, e]) => e.exePath.trim()).length === 0 ? (
                <div style={{ fontSize: 12, opacity: 0.78 }}>{t("library.noEmulatorsConfigured")}</div>
              ) : (
                Object.entries(config.emulators)
                  .filter(([, e]) => e.exePath.trim())
                  .map(([pid, emu]) => (
                    <div
                      key={pid}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        padding: "6px 10px",
                        borderRadius: 10,
                        background: "rgba(255,255,255,0.1)",
                        fontSize: 12,
                        gap: 8,
                      }}
                    >
                      <span
                        style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", cursor: "pointer" }}
                        onClick={() => setEmuPlatform(pid)}
                      >
                        <strong>[{pid.toUpperCase()}]</strong> {emu.exePath}
                      </span>
                      <button
                        type="button"
                        className="aero-btn"
                        style={{ padding: "3px 8px", fontSize: 11 }}
                        onClick={() => setEmulator(pid, { exePath: "", args: "" })}
                      >
                        {t("common.remove")}
                      </button>
                    </div>
                  ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
