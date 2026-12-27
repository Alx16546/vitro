import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { pickFile, resolveMediaSrc } from "../api/backend";
import { sfx } from "../audio/sfx";
import { GameCover } from "../components/GameCover";
import { LiquidIcon } from "../components/LiquidIcon";
import { focusFirstInScope } from "../nav/spatial";
import { useConfigStore } from "../stores/configStore";
import { useLibraryStore } from "../stores/libraryStore";
import { useUiStore } from "../stores/uiStore";
import type { Game, HomeWidget, WidgetType } from "../types";

export function HomeSection() {
  const { t } = useTranslation();
  const config = useConfigStore((s) => s.config);
  const addWidget = useConfigStore((s) => s.addWidget);
  const updateWidget = useConfigStore((s) => s.updateWidget);
  const removeWidget = useConfigStore((s) => s.removeWidget);
  const updateConfig = useConfigStore((s) => s.updateConfig);

  const games = useLibraryStore((s) => s.games);
  const homePanel = useUiStore((s) => s.homePanel);
  const setHomePanel = useUiStore((s) => s.setHomePanel);
  const setFocusedDetails = useUiStore((s) => s.setFocusedDetails);
  const setLaunchingGame = useUiStore((s) => s.setLaunchingGame);
  const openLibraryCollection = useUiStore((s) => s.openLibraryCollection);

  const [editMode, setEditMode] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [rerollKey, setRerollKey] = useState(0);

  // Add widget modal state
  const [newType, setNewType] = useState<WidgetType>("shortcut");
  const [newGameId, setNewGameId] = useState<string>(games[0]?.id ?? "");
  const [newColId, setNewColId] = useState<string>(config.collections[0]?.id ?? "");
  const [newEmoji, setNewEmoji] = useState("🌟");
  const [newLabel, setNewLabel] = useState("Aero");
  const [newColor, setNewColor] = useState("#28d7ff");
  const [newImagePath, setNewImagePath] = useState<string | undefined>();
  const [newIconSize, setNewIconSize] = useState(32);
  const prevFavIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!addOpen) return;
    const focusTimer = setTimeout(() => focusFirstInScope(), 30);
    const onBack = () => setAddOpen(false);
    const onEscape = (ev: Event) => {
      ev.preventDefault();
      sfx.back();
      setAddOpen(false);
    };
    window.addEventListener("vitro-back", onBack);
    window.addEventListener("vitro-escape", onEscape);
    return () => {
      clearTimeout(focusTimer);
      window.removeEventListener("vitro-back", onBack);
      window.removeEventListener("vitro-escape", onEscape);
    };
  }, [addOpen]);

  const panel = config.home.panels[homePanel] ?? config.home.panels[0];

  const recentGames = useMemo(() => {
    return [...games]
      .filter((g) => g.lastPlayed)
      .sort((a, b) => (b.lastPlayed ?? 0) - (a.lastPlayed ?? 0))
      .slice(0, 4);
  }, [games]);

  const randomFavorite = useMemo(() => {
    const favs = games.filter((g) => g.favorite);
    if (favs.length === 0) {
      prevFavIdRef.current = null;
      return null;
    }
    const candidates =
      favs.length > 1 && prevFavIdRef.current
        ? favs.filter((g) => g.id !== prevFavIdRef.current)
        : favs;
    const pool = candidates.length > 0 ? candidates : favs;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    prevFavIdRef.current = picked.id;
    return picked;
  }, [games, homePanel, rerollKey]);

  const untouchedGames = useMemo(() => {
    const cutoff = Date.now() - 30 * 86400_000;
    return games
      .filter((g) => !g.lastPlayed || g.lastPlayed < cutoff)
      .slice(0, 4);
  }, [games]);

  const pinnedCollections = useMemo(
    () => config.collections.filter((c) => c.pinned),
    [config.collections],
  );

  const launchOrFocus = (game: Game) => {
    sfx.select();
    setFocusedDetails({ kind: "game", gameId: game.id });
    setLaunchingGame(game);
  };

  const canAddWidget = !(
    (newType === "shortcut" && games.length === 0) ||
    (newType === "collection" && config.collections.length === 0)
  );

  const handleAddWidget = () => {
    if (!canAddWidget) return;
    const occupied = panel.widgets.length;
    const col = occupied % 4;
    const row = Math.min(2, Math.floor(occupied / 4));
    const widget: HomeWidget = {
      id: `w-${Date.now()}`,
      type: newType,
      col,
      row,
      w: newType === "recent" || newType === "collection" ? 2 : 1,
      h: newType === "recent" ? 2 : 1,
      gameId: newType === "shortcut" ? newGameId || games[0]?.id : undefined,
      collectionId:
        newType === "collection"
          ? newColId || config.collections[0]?.id
          : undefined,
      emoji: newType === "decoration" ? newEmoji : undefined,
      label: newType === "decoration" ? newLabel : undefined,
      color: newType === "decoration" ? newColor : undefined,
      iconSize: newType === "decoration" ? newIconSize : undefined,
      imagePath: newType === "decoration" ? newImagePath : undefined,
    };
    addWidget(homePanel, widget);
    setAddOpen(false);
    sfx.select();
  };

  const moveWidgetOrder = (widgetId: string, dir: -1 | 1) => {
    const list = [...panel.widgets];
    const idx = list.findIndex((w) => w.id === widgetId);
    const nextIdx = idx + dir;
    if (idx < 0 || nextIdx < 0 || nextIdx >= list.length) return;
    [list[idx], list[nextIdx]] = [list[nextIdx], list[idx]];
    updateConfig((c) => ({
      ...c,
      home: {
        panels: c.home.panels.map((p, i) =>
          i === homePanel ? { ...p, widgets: list } : p,
        ),
      },
    }));
    sfx.move();
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14, height: "100%" }}>
      {/* Top header & panel switcher */}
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
          <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800 }}>
            {t("home.panelLabel", { num: homePanel + 1 })}
          </h1>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            {config.home.panels.map((p, idx) => (
              <button
                key={p.id}
                type="button"
                data-nav
                tabIndex={0}
                aria-label={t("home.panelLabel", { num: idx + 1 })}
                onClick={() => {
                  sfx.move();
                  setHomePanel(idx);
                }}
                style={{
                  width: idx === homePanel ? 28 : 10,
                  height: 10,
                  borderRadius: 999,
                  border: "1px solid rgba(255,255,255,0.6)",
                  background:
                    idx === homePanel ? "var(--accent)" : "rgba(255,255,255,0.28)",
                  cursor: "pointer",
                  transition: "all 0.2s ease",
                  padding: 0,
                }}
              />
            ))}
          </div>
        </div>

        <div style={{ display: "flex", gap: 8 }}>
          {editMode && (
            <button
              type="button"
              data-nav
              tabIndex={0}
              className="aero-btn primary"
              onClick={() => {
                sfx.select();
                setNewGameId(games[0]?.id ?? "");
                setNewColId(config.collections[0]?.id ?? "");
                setNewImagePath(undefined);
                setAddOpen(true);
              }}
            >
              + {t("home.addWidget")}
            </button>
          )}
          <button
            type="button"
            data-nav
            tabIndex={0}
            className={editMode ? "aero-btn primary" : "aero-btn"}
            onClick={() => {
              sfx.select();
              setEditMode(!editMode);
            }}
          >
            {editMode ? t("home.doneEditing") : `✎ ${t("home.editMode")}`}
          </button>
        </div>
      </div>

      {/* Pinned collections strip */}
      {pinnedCollections.length > 0 && (
        <div style={{ display: "flex", gap: 10, overflowX: "auto", paddingBottom: 4 }}>
          {pinnedCollections.map((col) => {
            const colGames = games.filter((g) => g.collections.includes(col.id));
            return (
              <button
                key={col.id}
                type="button"
                data-nav
                tabIndex={0}
                className="vitro-surface"
                onClick={() => {
                  sfx.select();
                  openLibraryCollection(col.id);
                }}
                style={{
                  padding: "8px 14px",
                  borderRadius: 16,
                  color: "inherit",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  whiteSpace: "nowrap",
                }}
              >
                <span>📌</span>
                <strong>{col.name}</strong>
                <span className="soft-badge">{colGames.length}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* 4x3 Widget Grid */}
      <AnimatePresence mode="wait">
        <motion.div
          key={panel.id}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ type: "spring", stiffness: 310, damping: 28 }}
          style={{
            flex: 1,
            minHeight: 380,
            display: "grid",
            gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
            gridAutoRows: editMode ? "minmax(185px, auto)" : "minmax(125px, 1fr)",
            gap: 14,
          }}
        >
        {panel.widgets.map((w) => {
          const spanStyle: React.CSSProperties = {
            gridColumn: `span ${Math.max(1, Math.min(4, w.w))}`,
            gridRow: `span ${Math.max(1, Math.min(3, w.h))}`,
            padding: 14,
            display: "flex",
            flexDirection: "column",
            gap: editMode ? 8 : 10,
            overflow: "hidden",
          };

          const editBar = editMode && (
            <div
              style={{
                display: "flex",
                gap: 4,
                flexWrap: "wrap",
                flexShrink: 0,
                borderBottom: "1px solid rgba(255,255,255,0.2)",
                paddingBottom: 5,
              }}
            >
              <button
                type="button"
                data-nav
                tabIndex={0}
                className="aero-btn"
                style={{ padding: "3px 8px", fontSize: 11 }}
                onClick={() => moveWidgetOrder(w.id, -1)}
              >
                ←
              </button>
              <button
                type="button"
                data-nav
                tabIndex={0}
                className="aero-btn"
                style={{ padding: "3px 8px", fontSize: 11 }}
                onClick={() => moveWidgetOrder(w.id, 1)}
              >
                →
              </button>
              <button
                type="button"
                data-nav
                tabIndex={0}
                className="aero-btn"
                style={{ padding: "3px 8px", fontSize: 11 }}
                onClick={() => {
                  sfx.select();
                  updateWidget(homePanel, w.id, {
                    w: w.w >= 4 ? 1 : w.w + 1,
                  });
                }}
              >
                W:{w.w}
              </button>
              <button
                type="button"
                data-nav
                tabIndex={0}
                className="aero-btn"
                style={{ padding: "3px 8px", fontSize: 11 }}
                onClick={() => {
                  sfx.select();
                  updateWidget(homePanel, w.id, {
                    h: w.h >= 3 ? 1 : w.h + 1,
                  });
                }}
              >
                H:{w.h}
              </button>
              <button
                type="button"
                data-nav
                tabIndex={0}
                className="aero-btn"
                style={{
                  padding: "3px 8px",
                  fontSize: 11,
                  background: "rgba(255, 72, 102, 0.45)",
                }}
                onClick={() => {
                  sfx.back();
                  removeWidget(homePanel, w.id);
                }}
              >
                {t("home.removeWidget")}
              </button>
            </div>
          );

          if (w.type === "shortcut") {
            const game = w.gameId ? games.find((g) => g.id === w.gameId) : games[0];
            return (
              <div key={w.id} className="vitro-surface" style={spanStyle}>
                {editBar}
                {game ? (
                  <button
                    type="button"
                    data-nav
                    tabIndex={0}
                    onFocus={() => setFocusedDetails({ kind: "game", gameId: game.id })}
                    onClick={() => launchOrFocus(game)}
                    style={{
                      flex: 1,
                      border: "none",
                      background: "transparent",
                      color: "inherit",
                      cursor: "pointer",
                      padding: 0,
                      display: "flex",
                      alignItems: "center",
                      gap: 12,
                      textAlign: "left",
                    }}
                  >
                    <div
                      style={{
                        width: 68,
                        height: 92,
                        borderRadius: 12,
                        overflow: "hidden",
                        flexShrink: 0,
                      }}
                    >
                      <GameCover game={game} />
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 11, opacity: 0.78 }}>
                        {t("home.widgets.shortcut")}
                      </div>
                      <strong style={{ fontSize: 15 }}>{game.title}</strong>
                    </div>
                  </button>
                ) : (
                  <span style={{ opacity: 0.75, fontSize: 12 }}>
                    {games.length === 0 ? t("library.emptyTitle") : t("home.missingGame")}
                  </span>
                )}
              </div>
            );
          }

          if (w.type === "decoration") {
            const imgSrc = resolveMediaSrc(w.imagePath);
            return (
              <div
                key={w.id}
                className="vitro-surface"
                style={{
                  ...spanStyle,
                  alignItems: "center",
                  justifyContent: "center",
                  textAlign: "center",
                }}
              >
                {editBar}
                {imgSrc ? (
                  <img
                    src={imgSrc}
                    alt={w.label ?? ""}
                    style={{
                      maxWidth: "100%",
                      maxHeight: 90,
                      borderRadius: 12,
                      objectFit: "contain",
                    }}
                  />
                ) : (
                  <div
                    style={{
                      fontSize: w.iconSize ?? 32,
                      color: w.color ?? "#ffffff",
                      filter: "drop-shadow(0 4px 12px rgba(0,0,0,0.28))",
                    }}
                  >
                    {w.emoji || "🫧"}
                  </div>
                )}
                {w.label && (
                  <div style={{ fontSize: 13, fontWeight: 700, opacity: 0.92 }}>
                    {w.label}
                  </div>
                )}
              </div>
            );
          }

          if (w.type === "recent") {
            return (
              <div key={w.id} className="vitro-surface" style={spanStyle}>
                {editBar}
                <div style={{ fontSize: 13, fontWeight: 800, display: "flex", alignItems: "center", gap: 7 }}>
                  <LiquidIcon name="recent" size={18} />
                  <span>{t("home.widgets.recent")}</span>
                </div>
                {recentGames.length === 0 ? (
                  <div style={{ fontSize: 12, opacity: 0.75 }}>{t("home.emptyRecent")}</div>
                ) : (
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fill, minmax(76px, 1fr))",
                      gap: 10,
                      flex: 1,
                    }}
                  >
                    {recentGames.map((g) => (
                      <button
                        key={g.id}
                        type="button"
                        data-nav
                        tabIndex={0}
                        title={g.title}
                        onFocus={() => setFocusedDetails({ kind: "game", gameId: g.id })}
                        onClick={() => launchOrFocus(g)}
                        style={{
                          border: "1px solid rgba(255,255,255,0.38)",
                          borderRadius: 12,
                          overflow: "hidden",
                          padding: 0,
                          cursor: "pointer",
                          aspectRatio: "3 / 4",
                          background: "transparent",
                        }}
                      >
                        <GameCover game={g} />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          }

          if (w.type === "randomFavorite") {
            return (
              <div key={w.id} className="vitro-surface" style={spanStyle}>
                {editBar}
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 6,
                  }}
                >
                  <span style={{ fontSize: 13, fontWeight: 800, display: "flex", alignItems: "center", gap: 7 }}>
                    <LiquidIcon name="random" size={18} />
                    <span>{t("home.widgets.randomFavorite")}</span>
                  </span>
                  <button
                    type="button"
                    data-nav
                    tabIndex={0}
                    className="aero-btn"
                    style={{ padding: "3px 9px", fontSize: 11 }}
                    onClick={() => {
                      sfx.move();
                      setRerollKey((k) => k + 1);
                    }}
                  >
                    {t("home.reroll")}
                  </button>
                </div>
                {randomFavorite ? (
                  <button
                    type="button"
                    data-nav
                    tabIndex={0}
                    onFocus={() =>
                      setFocusedDetails({ kind: "game", gameId: randomFavorite.id })
                    }
                    onClick={() => launchOrFocus(randomFavorite)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 10,
                      border: "none",
                      background: "transparent",
                      color: "inherit",
                      cursor: "pointer",
                      padding: 0,
                      textAlign: "left",
                    }}
                  >
                    <div
                      style={{
                        width: 54,
                        height: 74,
                        borderRadius: 10,
                        overflow: "hidden",
                        flexShrink: 0,
                      }}
                    >
                      <GameCover game={randomFavorite} />
                    </div>
                    <strong style={{ fontSize: 14 }}>{randomFavorite.title}</strong>
                  </button>
                ) : (
                  <div style={{ fontSize: 12, opacity: 0.78 }}>{t("home.emptyFav")}</div>
                )}
              </div>
            );
          }

          if (w.type === "untouched") {
            return (
              <div key={w.id} className="vitro-surface" style={spanStyle}>
                {editBar}
                <div style={{ fontSize: 13, fontWeight: 800, display: "flex", alignItems: "center", gap: 7 }}>
                  <LiquidIcon name="untouched" size={18} />
                  <span>{t("home.widgets.untouched")}</span>
                </div>
                {untouchedGames.length === 0 ? (
                  <div style={{ fontSize: 12, opacity: 0.78 }}>{t("home.emptyUntouched")}</div>
                ) : (
                  <div style={{ display: "flex", gap: 8, overflowX: "auto" }}>
                    {untouchedGames.map((g) => (
                      <button
                        key={g.id}
                        type="button"
                        data-nav
                        tabIndex={0}
                        title={g.title}
                        onFocus={() => setFocusedDetails({ kind: "game", gameId: g.id })}
                        onClick={() => launchOrFocus(g)}
                        style={{
                          width: 62,
                          height: 82,
                          flexShrink: 0,
                          borderRadius: 10,
                          overflow: "hidden",
                          border: "1px solid rgba(255,255,255,0.35)",
                          padding: 0,
                          cursor: "pointer",
                          background: "transparent",
                        }}
                      >
                        <GameCover game={g} />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          }

          // collection widget
          const col = config.collections.find((c) => c.id === w.collectionId);
          const colGames = col
            ? games.filter((g) => g.collections.includes(col.id)).slice(0, 4)
            : [];
          return (
            <div key={w.id} className="vitro-surface" style={spanStyle}>
              {editBar}
              <div style={{ fontSize: 13, fontWeight: 800, display: "flex", alignItems: "center", gap: 7 }}>
                <LiquidIcon name="collection" size={18} />
                <span>{col?.name ?? t("home.widgets.collection")}</span>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                {colGames.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    data-nav
                    tabIndex={0}
                    title={g.title}
                    onFocus={() => setFocusedDetails({ kind: "game", gameId: g.id })}
                    onClick={() => launchOrFocus(g)}
                    style={{
                      width: 58,
                      height: 78,
                      borderRadius: 10,
                      overflow: "hidden",
                      border: "1px solid rgba(255,255,255,0.35)",
                      padding: 0,
                      cursor: "pointer",
                      background: "transparent",
                    }}
                  >
                    <GameCover game={g} />
                  </button>
                ))}
              </div>
            </div>
          );
        })}
        </motion.div>
      </AnimatePresence>

      {/* Add Widget Modal */}
      {addOpen && (
        <div
          data-nav-scope
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 75,
            background: "rgba(4,16,36,0.6)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 20,
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              sfx.back();
              setAddOpen(false);
            }
          }}
        >
          <div
            className="vitro-surface vitro-panel-solid"
            style={{
              width: "100%",
              maxWidth: 420,
              padding: 22,
              display: "flex",
              flexDirection: "column",
              gap: 12,
            }}
          >
            <h3 style={{ margin: 0 }}>{t("home.addWidget")}</h3>
            <select
              className="aero-select"
              value={newType}
              onChange={(e) => setNewType(e.target.value as WidgetType)}
            >
              <option value="shortcut">{t("home.widgets.shortcut")}</option>
              <option value="decoration">{t("home.widgets.decoration")}</option>
              <option value="recent">{t("home.widgets.recent")}</option>
              <option value="randomFavorite">{t("home.widgets.randomFavorite")}</option>
              <option value="untouched">{t("home.widgets.untouched")}</option>
              <option value="collection">{t("home.widgets.collection")}</option>
            </select>

            {newType === "shortcut" && (
              <select
                className="aero-select"
                value={newGameId}
                onChange={(e) => setNewGameId(e.target.value)}
              >
                {games.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.title}
                  </option>
                ))}
              </select>
            )}

            {newType === "collection" && (
              <select
                className="aero-select"
                value={newColId}
                onChange={(e) => setNewColId(e.target.value)}
              >
                {config.collections.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            )}

            {newType === "decoration" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <input
                  className="aero-input"
                  value={newEmoji}
                  onChange={(e) => setNewEmoji(e.target.value)}
                  placeholder={t("home.emojiLabel")}
                />
                <input
                  className="aero-input"
                  value={newLabel}
                  onChange={(e) => setNewLabel(e.target.value)}
                  placeholder={t("home.labelPlaceholder")}
                />
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <span style={{ fontSize: 12 }}>{t("home.colorLabel")}:</span>
                  <input
                    type="color"
                    value={newColor}
                    onChange={(e) => setNewColor(e.target.value)}
                  />
                  <span style={{ fontSize: 12 }}>{t("home.sizeLabel")}:</span>
                  <input
                    type="range"
                    min={20}
                    max={64}
                    value={newIconSize}
                    onChange={(e) => setNewIconSize(Number(e.target.value))}
                  />
                </div>
                <button
                  type="button"
                  data-nav
                  tabIndex={0}
                  className="aero-btn"
                  onClick={async () => {
                    const p = await pickFile([
                      { name: "Images/GIF", extensions: ["png", "jpg", "jpeg", "gif", "webp"] },
                    ]);
                    if (p) setNewImagePath(p);
                  }}
                >
                  {t("home.pickImage")}
                </button>
              </div>
            )}

            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
              <button
                type="button"
                data-nav
                tabIndex={0}
                className="aero-btn"
                onClick={() => setAddOpen(false)}
              >
                {t("common.cancel")}
              </button>
              <button
                type="button"
                data-nav
                tabIndex={0}
                className="aero-btn primary"
                disabled={!canAddWidget}
                style={{ opacity: canAddWidget ? 1 : 0.45 }}
                onClick={handleAddWidget}
              >
                {t("home.addWidget")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
