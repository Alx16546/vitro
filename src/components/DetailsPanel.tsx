import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  httpGet,
  isDesktop,
  listMedia,
  openExternalUrl,
  pickFile,
  resolveMediaSrc,
  revealInFolder,
} from "../api/backend";
import { sfx } from "../audio/sfx";
import { PLATFORM_MAP } from "../data/platforms";
import { focusFirstInScope } from "../nav/spatial";
import { useConfigStore } from "../stores/configStore";
import { useLibraryStore } from "../stores/libraryStore";
import { useUiStore } from "../stores/uiStore";
import { GameCover } from "./GameCover";

function formatPlaytime(
  sec: number,
  t: (key: string, opts?: Record<string, unknown>) => string,
) {
  const mins = Math.floor(sec / 60);
  if (mins < 60) return t("common.minsShort", { m: mins });
  return t("common.hoursShort", { h: Math.floor(mins / 60), m: mins % 60 });
}

export function DetailsPanel() {
  const { t } = useTranslation();
  const detailsOpen = useUiStore((s) => s.detailsOpen);
  const setDetailsOpen = useUiStore((s) => s.setDetailsOpen);
  const target = useUiStore((s) => s.focusedDetails);
  const setFocusedDetails = useUiStore((s) => s.setFocusedDetails);
  const setLaunchingGame = useUiStore((s) => s.setLaunchingGame);
  const setSection = useUiStore((s) => s.setSection);
  const pushToast = useUiStore((s) => s.pushToast);

  const games = useLibraryStore((s) => s.games);
  const toggleFavorite = useLibraryStore((s) => s.toggleFavorite);
  const updateGame = useLibraryStore((s) => s.updateGame);
  const removeGame = useLibraryStore((s) => s.removeGame);
  const toggleGameInCollection = useLibraryStore((s) => s.toggleGameInCollection);

  const config = useConfigStore((s) => s.config);
  const [ytInput, setYtInput] = useState("");
  const [renaming, setRenaming] = useState(false);
  const [renameVal, setRenameVal] = useState("");
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [folderScreens, setFolderScreens] = useState<string[]>([]);
  const [raExtra, setRaExtra] = useState<{
    developer?: string;
    publisher?: string;
    released?: string;
    achievements?: { ID: number; Title: string; Description: string; DateEarned?: string; DateEarnedHardcore?: string }[];
  } | null>(null);

  const game =
    target?.kind === "game"
      ? games.find((g) => g.id === target.gameId) ?? null
      : null;

  useEffect(() => {
    if (detailsOpen && target?.kind === "game" && !game) {
      setDetailsOpen(false);
    }
  }, [detailsOpen, target, game, setDetailsOpen]);

  useEffect(() => {
    if (!detailsOpen) return;
    setRenaming(false);
    setConfirmRemove(false);
    setYtInput("");
    setRenameVal(game?.title ?? "");
    const id = setTimeout(() => focusFirstInScope(), 30);
    return () => clearTimeout(id);
  }, [detailsOpen, game?.id]);

  useEffect(() => {
    if (!detailsOpen || !game || !config.mediaDirs.screenshots) {
      setFolderScreens([]);
      return;
    }
    let cancelled = false;
    const sanitized = game.title.replace(/[\\/:*?"<>|]/g, "_");
    const base = config.mediaDirs.screenshots.replace(/[\\/]+$/, "");
    const sep = base.includes("\\") ? "\\" : "/";
    void listMedia([`${base}${sep}${sanitized}`], "image")
      .then((files) => {
        if (!cancelled) setFolderScreens(files.map((f) => f.path));
      })
      .catch(() => {
        if (!cancelled) setFolderScreens([]);
      });
    return () => {
      cancelled = true;
    };
  }, [detailsOpen, game?.id, game?.title, config.mediaDirs.screenshots]);

  useEffect(() => {
    if (!detailsOpen || target?.kind !== "achievement") {
      setRaExtra(null);
      return;
    }
    const { username, apiKey } = config.ra;
    if (!username.trim() || !apiKey.trim()) return;
    let cancelled = false;
    const url = `https://retroachievements.org/API/API_GetGameInfoAndUserProgress.php?y=${encodeURIComponent(
      apiKey.trim(),
    )}&u=${encodeURIComponent(username.trim())}&g=${target.gameId}`;
    void httpGet(url)
      .then((txt) => {
        if (cancelled) return;
        const data = JSON.parse(txt) as {
          Developer?: string;
          Publisher?: string;
          Released?: string;
          Achievements?: Record<
            string,
            {
              ID: number;
              Title: string;
              Description: string;
              DateEarned?: string;
              DateEarnedHardcore?: string;
            }
          >;
        };
        setRaExtra({
          developer: data.Developer,
          publisher: data.Publisher,
          released: data.Released,
          achievements: data.Achievements ? Object.values(data.Achievements) : [],
        });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [detailsOpen, target, config.ra]);

  return (
    <AnimatePresence>
      {detailsOpen && target && (
        <motion.div
          data-nav-scope
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 65,
            background: "rgba(3, 14, 30, 0.45)",
            display: "flex",
            justifyContent: "flex-end",
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              sfx.back();
              setDetailsOpen(false);
            }
          }}
        >
          <motion.aside
            initial={{ x: 64, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 64, opacity: 0 }}
            transition={{ type: "spring", stiffness: 360, damping: 30 }}
            className="vitro-surface vitro-panel-solid"
        style={{
          width: 410,
          maxWidth: "92vw",
          height: "100%",
          borderRadius: "20px 0 0 20px",
          padding: 22,
          overflowY: "auto",
          display: "flex",
          flexDirection: "column",
          gap: 14,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <h2 style={{ margin: 0, fontSize: 18 }}>{t("details.title")}</h2>
          <button
            type="button"
            data-nav
            tabIndex={0}
            className="aero-btn"
            style={{ padding: "5px 12px" }}
            onClick={() => {
              sfx.back();
              setDetailsOpen(false);
            }}
          >
            {t("details.close")}
          </button>
        </div>

        {target.kind === "game" && game && (
          <>
            <div style={{ display: "flex", gap: 14, alignItems: "flex-start" }}>
              <div
                style={{
                  width: 112,
                  height: 156,
                  borderRadius: 14,
                  overflow: "hidden",
                  flexShrink: 0,
                  border: "1px solid rgba(255,255,255,0.4)",
                }}
              >
                <GameCover game={game} />
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6, minWidth: 0 }}>
                <strong style={{ fontSize: 17 }}>{game.title}</strong>
                <span className="soft-badge" style={{ alignSelf: "flex-start" }}>
                  {PLATFORM_MAP[game.platformId]?.name ?? game.platformId}
                </span>
                <div style={{ fontSize: 12, opacity: 0.85 }}>
                  {t("details.playtime")}: {formatPlaytime(game.playtimeSec, t)}
                </div>
                <div style={{ fontSize: 12, opacity: 0.85 }}>
                  {t("details.lastPlayed")}:{" "}
                  {game.lastPlayed
                    ? new Date(game.lastPlayed).toLocaleDateString()
                    : t("details.never")}
                </div>
              </div>
            </div>

            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button
                type="button"
                data-nav
                tabIndex={0}
                className="aero-btn primary"
                onClick={() => {
                  setDetailsOpen(false);
                  setLaunchingGame(game);
                }}
              >
                ▶ {t("details.play")}
              </button>
              <button
                type="button"
                data-nav
                tabIndex={0}
                className="aero-btn"
                onClick={() => {
                  sfx.select();
                  toggleFavorite(game.id);
                }}
              >
                {game.favorite ? `★ ${t("details.unfavorite")}` : `☆ ${t("details.favorite")}`}
              </button>
              <button
                type="button"
                data-nav
                tabIndex={0}
                className="aero-btn"
                onClick={async () => {
                  const file = await pickFile([
                    { name: "Images", extensions: ["png", "jpg", "jpeg", "webp"] },
                  ]);
                  if (file) {
                    updateGame(game.id, { coverPath: file });
                  }
                }}
              >
                {t("details.changeCover")}
              </button>
              {game.coverPath && (
                <button
                  type="button"
                  data-nav
                  tabIndex={0}
                  className="aero-btn"
                  onClick={() => {
                    sfx.back();
                    updateGame(game.id, { coverPath: undefined });
                  }}
                >
                  {t("details.resetCover")}
                </button>
              )}
              <button
                type="button"
                data-nav
                tabIndex={0}
                className="aero-btn"
                onClick={() => {
                  sfx.select();
                  setRenameVal(game.title);
                  setRenaming((v) => !v);
                }}
              >
                ✎ {t("details.rename")}
              </button>
              {game.path && isDesktop() && (
                <button
                  type="button"
                  data-nav
                  tabIndex={0}
                  className="aero-btn"
                  onClick={() => void revealInFolder(game.path!)}
                >
                  📂 {t("details.openFolder")}
                </button>
              )}
              <button
                type="button"
                data-nav
                tabIndex={0}
                className="aero-btn"
                style={{
                  background: confirmRemove ? "rgba(255, 72, 102, 0.55)" : undefined,
                }}
                onClick={() => {
                  if (!confirmRemove) {
                    sfx.select();
                    setConfirmRemove(true);
                    return;
                  }
                  sfx.back();
                  removeGame(game.id);
                  setFocusedDetails(null);
                  setDetailsOpen(false);
                  pushToast({ title: `${t("common.remove")}: ${game.title}`, kind: "info" });
                }}
              >
                {confirmRemove ? t("details.confirmRemove") : t("details.removeGame")}
              </button>
            </div>

            {renaming && (
              <div style={{ display: "flex", gap: 6 }}>
                <input
                  className="aero-input"
                  value={renameVal}
                  onChange={(e) => setRenameVal(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      e.stopPropagation();
                      if (renameVal.trim()) {
                        sfx.select();
                        updateGame(game.id, { title: renameVal.trim(), customTitle: true });
                      }
                      setRenaming(false);
                    } else if (e.key === "Escape") {
                      e.preventDefault();
                      e.stopPropagation();
                      setRenaming(false);
                    }
                  }}
                />
                <button
                  type="button"
                  data-nav
                  tabIndex={0}
                  className="aero-btn primary"
                  onClick={() => {
                    if (renameVal.trim()) {
                      sfx.select();
                      updateGame(game.id, { title: renameVal.trim(), customTitle: true });
                    }
                    setRenaming(false);
                  }}
                >
                  {t("common.save")}
                </button>
                <button
                  type="button"
                  data-nav
                  tabIndex={0}
                  className="aero-btn"
                  onClick={() => setRenaming(false)}
                >
                  {t("common.cancel")}
                </button>
              </div>
            )}

            {game.path && (
              <div style={{ fontSize: 11, opacity: 0.78, wordBreak: "break-all" }}>
                <strong>{t("details.path")}:</strong> {game.path}
              </div>
            )}

            {/* Personal notes */}
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <strong style={{ fontSize: 13 }}>{t("details.notes")}</strong>
              <textarea
                className="aero-input"
                rows={2}
                value={game.notes ?? ""}
                onChange={(e) => updateGame(game.id, { notes: e.target.value })}
                placeholder={t("details.notesPlaceholder")}
                style={{ resize: "vertical", minHeight: 54 }}
              />
            </div>

            {/* Collections */}
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <strong style={{ fontSize: 13 }}>{t("details.collections")}</strong>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {config.collections.map((col) => {
                  const active = game.collections.includes(col.id);
                  return (
                    <button
                      key={col.id}
                      type="button"
                      data-nav
                      tabIndex={0}
                      className={active ? "aero-btn primary" : "aero-btn"}
                      style={{ padding: "4px 10px", fontSize: 12 }}
                      onClick={() => {
                        sfx.select();
                        toggleGameInCollection(game.id, col.id);
                      }}
                    >
                      {active ? "✓ " : "+ "}
                      {col.name}
                    </button>
                  );
                })}
                {config.collections.length === 0 && (
                  <span style={{ fontSize: 12, opacity: 0.7 }}>—</span>
                )}
              </div>
            </div>

            {/* Per-game Media Stack */}
            <div
              style={{
                borderTop: "1px solid rgba(255,255,255,0.22)",
                paddingTop: 12,
                display: "flex",
                flexDirection: "column",
                gap: 10,
              }}
            >
              <strong style={{ fontSize: 14 }}>{t("details.mediaStack")}</strong>

              {/* Screenshots */}
              <div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: 6,
                  }}
                >
                  <span style={{ fontSize: 12, fontWeight: 700 }}>
                    {t("details.screenshots")}
                  </span>
                  <button
                    type="button"
                    data-nav
                    tabIndex={0}
                    className="aero-btn"
                    style={{ padding: "3px 9px", fontSize: 11 }}
                    onClick={async () => {
                      const file = await pickFile([
                        { name: "Images", extensions: ["png", "jpg", "jpeg", "webp"] },
                      ]);
                      if (file) {
                        updateGame(game.id, {
                          media: {
                            ...game.media,
                            screenshots: [...game.media.screenshots, file],
                          },
                        });
                      }
                    }}
                  >
                    {t("details.addScreenshot")}
                  </button>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 6 }}>
                  {Array.from(new Set([...folderScreens, ...game.media.screenshots])).map((s, idx) => (
                    <img
                      key={`${s}-${idx}`}
                      src={resolveMediaSrc(s)}
                      alt=""
                      style={{
                        width: "100%",
                        height: 58,
                        objectFit: "cover",
                        borderRadius: 8,
                        border: "1px solid rgba(255,255,255,0.3)",
                      }}
                    />
                  ))}
                </div>
              </div>

              {/* Art */}
              <div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: 6,
                  }}
                >
                  <span style={{ fontSize: 12, fontWeight: 700 }}>{t("details.art")}</span>
                  <button
                    type="button"
                    data-nav
                    tabIndex={0}
                    className="aero-btn"
                    style={{ padding: "3px 9px", fontSize: 11 }}
                    onClick={async () => {
                      const file = await pickFile([
                        { name: "Images", extensions: ["png", "jpg", "jpeg", "webp", "gif"] },
                      ]);
                      if (file) {
                        updateGame(game.id, {
                          media: { ...game.media, art: [...game.media.art, file] },
                        });
                      }
                    }}
                  >
                    {t("details.addArt")}
                  </button>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 6 }}>
                  {game.media.art.map((a, idx) => (
                    <img
                      key={`${a}-${idx}`}
                      src={resolveMediaSrc(a)}
                      alt=""
                      style={{
                        width: "100%",
                        height: 58,
                        objectFit: "cover",
                        borderRadius: 8,
                        border: "1px solid rgba(255,255,255,0.3)",
                      }}
                    />
                  ))}
                </div>
              </div>

              {/* YouTube links */}
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <span style={{ fontSize: 12, fontWeight: 700 }}>{t("details.youtube")}</span>
                <div style={{ display: "flex", gap: 6 }}>
                  <input
                    className="aero-input"
                    value={ytInput}
                    onChange={(e) => setYtInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        e.stopPropagation();
                        let trimmed = ytInput.trim();
                        if (!trimmed) return;
                        if (/^(www\.)?(youtube\.com|youtu\.be)\//i.test(trimmed)) {
                          trimmed = `https://${trimmed}`;
                        }
                        let valid = false;
                        try {
                          const proto = new URL(trimmed).protocol;
                          valid = proto === "http:" || proto === "https:";
                        } catch {
                          valid = false;
                        }
                        if (!valid) {
                          pushToast({ title: t("details.invalidUrl"), kind: "error" });
                          return;
                        }
                        updateGame(game.id, {
                          media: {
                            ...game.media,
                            youtube: [...game.media.youtube, trimmed],
                          },
                        });
                        setYtInput("");
                      }
                    }}
                    placeholder={t("details.youtubePlaceholder")}
                  />
                  <button
                    type="button"
                    data-nav
                    tabIndex={0}
                    className="aero-btn"
                    onClick={() => {
                      let trimmed = ytInput.trim();
                      if (!trimmed) return;
                      if (/^(www\.)?(youtube\.com|youtu\.be)\//i.test(trimmed)) {
                        trimmed = `https://${trimmed}`;
                      }
                      let valid = false;
                      try {
                        const proto = new URL(trimmed).protocol;
                        valid = proto === "http:" || proto === "https:";
                      } catch {
                        valid = false;
                      }
                      if (!valid) {
                        pushToast({ title: t("details.invalidUrl"), kind: "error" });
                        return;
                      }
                      updateGame(game.id, {
                        media: {
                          ...game.media,
                          youtube: [...game.media.youtube, trimmed],
                        },
                      });
                      setYtInput("");
                    }}
                  >
                    +
                  </button>
                </div>
                {game.media.youtube.map((url, idx) => (
                  <div
                    key={`${url}-${idx}`}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 6,
                      fontSize: 12,
                    }}
                  >
                    <button
                      type="button"
                      data-nav
                      tabIndex={0}
                      className="aero-btn"
                      style={{
                        flex: 1,
                        justifyContent: "flex-start",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                        padding: "4px 10px",
                      }}
                      onClick={() => void openExternalUrl(url)}
                    >
                      ▶ {url}
                    </button>
                    <button
                      type="button"
                      className="aero-btn"
                      style={{ padding: "4px 8px" }}
                      onClick={() =>
                        updateGame(game.id, {
                          media: {
                            ...game.media,
                            youtube: game.media.youtube.filter((_, i) => i !== idx),
                          },
                        })
                      }
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {target.kind === "platform" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div
              style={{
                padding: 18,
                borderRadius: 16,
                background: `linear-gradient(135deg, ${
                  PLATFORM_MAP[target.platformId]?.gradient[0] ?? "#1b9ce5"
                }, ${PLATFORM_MAP[target.platformId]?.gradient[1] ?? "#0c4f8a"})`,
              }}
            >
              {PLATFORM_MAP[target.platformId]?.icon ? (
                <div
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: "50%",
                    overflow: "hidden",
                    border: "1.5px solid rgba(255,255,255,0.65)",
                    boxShadow: "0 4px 12px rgba(0,0,0,0.3)",
                  }}
                >
                  <img
                    src={PLATFORM_MAP[target.platformId].icon}
                    alt={PLATFORM_MAP[target.platformId].name}
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                      transform: "scale(1.06)",
                    }}
                  />
                </div>
              ) : (
                <div style={{ fontSize: 28, fontWeight: 900 }}>
                  {PLATFORM_MAP[target.platformId]?.glyph}
                </div>
              )}
              <div style={{ fontSize: 18, fontWeight: 700, marginTop: 6 }}>
                {PLATFORM_MAP[target.platformId]?.name ?? target.platformId}
              </div>
              <div style={{ fontSize: 13, opacity: 0.9, marginTop: 4 }}>
                {t("details.gamesCount", {
                  count: games.filter((g) => g.platformId === target.platformId).length,
                })}
              </div>
            </div>

            {target.platformId !== "steam" && target.platformId !== "pc" && (
              <div style={{ fontSize: 13 }}>
                <strong>{t("details.emulator")}:</strong>
                <div style={{ marginTop: 6, opacity: 0.9 }}>
                  {config.emulators[target.platformId]?.exePath || t("details.noEmulator")}
                </div>
                <button
                  type="button"
                  data-nav
                  tabIndex={0}
                  className="aero-btn"
                  style={{ marginTop: 10 }}
                  onClick={() => {
                    setDetailsOpen(false);
                    setSection("settings");
                  }}
                >
                  {t("details.configureInSettings")}
                </button>
              </div>
            )}
          </div>
        )}

        {target.kind === "achievement" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <img
              src={`https://media.retroachievements.org${target.imageIcon}`}
              alt={target.title}
              style={{ width: 96, height: 96, borderRadius: 14 }}
            />
            <strong style={{ fontSize: 18 }}>{target.title}</strong>
            <span className="soft-badge" style={{ alignSelf: "flex-start" }}>
              {target.consoleName}
            </span>
            <div style={{ fontSize: 13 }}>
              {t("details.achievementProgress")}:{" "}
              <strong>
                {Math.max(target.numAwardedHardcore, target.numAwarded)} / {target.maxPossible}
              </strong>
            </div>
            {target.highestAwardKind === "mastered" && (
              <span
                className="soft-badge mastered-gold-border"
                style={{ alignSelf: "flex-start" }}
              >
                ★ {t("details.hardcoreMastered")}
              </span>
            )}
            {target.mostRecentAwardedDate && (
              <div style={{ fontSize: 12, opacity: 0.85 }}>
                {t("details.recentUnlock")}:{" "}
                {new Date(target.mostRecentAwardedDate).toLocaleString()}
              </div>
            )}
            {raExtra?.developer && (
              <div style={{ fontSize: 12, opacity: 0.85 }}>
                {raExtra.developer}
                {raExtra.released ? ` · ${raExtra.released}` : ""}
              </div>
            )}
            {raExtra?.achievements && raExtra.achievements.length > 0 && (
              <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 6 }}>
                {raExtra.achievements.slice(0, 12).map((ach) => {
                  const earned = Boolean(ach.DateEarnedHardcore || ach.DateEarned);
                  return (
                    <div
                      key={ach.ID}
                      style={{
                        padding: "7px 10px",
                        borderRadius: 10,
                        background: earned
                          ? "rgba(72, 240, 151, 0.16)"
                          : "rgba(255, 255, 255, 0.08)",
                        border: "1px solid rgba(255,255,255,0.2)",
                        fontSize: 12,
                      }}
                    >
                      <strong>
                        {earned ? "✓ " : "○ "}
                        {ach.Title}
                      </strong>
                      <div style={{ opacity: 0.8 }}>{ach.Description}</div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
