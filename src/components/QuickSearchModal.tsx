import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { windowControls } from "../api/backend";
import { sfx } from "../audio/sfx";
import { PLATFORM_MAP } from "../data/platforms";
import { useConfigStore } from "../stores/configStore";
import { useLibraryStore } from "../stores/libraryStore";
import { SECTIONS, useUiStore } from "../stores/uiStore";
import type { Game, SectionId } from "../types";
import { GameCover } from "./GameCover";
import { LiquidIcon } from "./LiquidIcon";

type SearchEntry =
  | { kind: "game"; id: string; game: Game }
  | { kind: "section"; id: string; section: SectionId; label: string }
  | {
      kind: "action";
      id: string;
      label: string;
      icon: string;
      run: () => void | Promise<void>;
    };

export function QuickSearchModal() {
  const { t } = useTranslation();
  const open = useUiStore((s) => s.quickSearchOpen);
  const setOpen = useUiStore((s) => s.setQuickSearchOpen);
  const setSection = useUiStore((s) => s.setSection);
  const setLaunchingGame = useUiStore((s) => s.setLaunchingGame);
  const setFocusedDetails = useUiStore((s) => s.setFocusedDetails);
  const setDetailsOpen = useUiStore((s) => s.setDetailsOpen);
  const setShortcutsOpen = useUiStore((s) => s.setShortcutsOpen);
  const setStartupWizardOpen = useUiStore((s) => s.setStartupWizardOpen);
  const audioMuted = useUiStore((s) => s.audioMuted);
  const toggleAudioMute = useUiStore((s) => s.toggleAudioMute);
  const pushToast = useUiStore((s) => s.pushToast);

  const games = useLibraryStore((s) => s.games);
  const rescan = useLibraryStore((s) => s.rescan);
  const config = useConfigStore((s) => s.config);
  const setUiStyle = useConfigStore((s) => s.setUiStyle);

  const [query, setQuery] = useState("");
  const [selectedIdx, setSelectedIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setSelectedIdx(0);
    const id = setTimeout(() => inputRef.current?.focus(), 30);
    return () => clearTimeout(id);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const el = listRef.current?.querySelector<HTMLElement>(
      `[data-search-idx="${selectedIdx}"]`,
    );
    el?.scrollIntoView({ block: "nearest" });
  }, [open, selectedIdx]);

  const entries = useMemo<SearchEntry[]>(() => {
    const q = query.trim().toLowerCase();
    const list: SearchEntry[] = [];

    const matchedGames = games
      .filter((g) => {
        if (!q) return true;
        const platName = PLATFORM_MAP[g.platformId]?.name.toLowerCase() ?? "";
        return (
          g.title.toLowerCase().includes(q) ||
          g.platformId.toLowerCase().includes(q) ||
          platName.includes(q) ||
          g.source.toLowerCase().includes(q)
        );
      })
      .slice(0, q ? 12 : 6);

    for (const g of matchedGames) {
      list.push({ kind: "game", id: `g-${g.id}`, game: g });
    }

    for (const sec of SECTIONS) {
      const label = t(`sections.${sec}`);
      if (!q || label.toLowerCase().includes(q) || sec.includes(q)) {
        list.push({ kind: "section", id: `s-${sec}`, section: sec, label });
      }
    }

    const actions: Omit<Extract<SearchEntry, { kind: "action" }>, "kind">[] = [
      {
        id: "act-random",
        label: t("search.actionRandom"),
        icon: "🎲",
        run: () => {
          if (games.length === 0) return;
          const pick = games[Math.floor(Math.random() * games.length)];
          setOpen(false);
          setFocusedDetails({ kind: "game", gameId: pick.id });
          setLaunchingGame(pick);
        },
      },
      {
        id: "act-rescan",
        label: t("search.actionRescan"),
        icon: "↻",
        run: async () => {
          setOpen(false);
          const count = await rescan(config);
          pushToast({ title: t("settings.scanDone", { count }), kind: "success" });
        },
      },
      {
        id: "act-fullscreen",
        label: t("search.actionFullscreen"),
        icon: "⛶",
        run: () => {
          setOpen(false);
          void windowControls.toggleFullscreen();
        },
      },
      {
        id: "act-style",
        label: t("search.actionStyle"),
        icon: "🫧",
        run: () => {
          setUiStyle(config.uiStyle === "glass" ? "flat" : "glass");
          setOpen(false);
        },
      },
      {
        id: "act-mute",
        label: t("search.actionMute"),
        icon: audioMuted ? "🔊" : "🔇",
        run: () => {
          toggleAudioMute();
          setOpen(false);
        },
      },
      {
        id: "act-shortcuts",
        label: t("search.actionShortcuts"),
        icon: "⌨",
        run: () => {
          setOpen(false);
          setShortcutsOpen(true);
        },
      },
      {
        id: "act-wizard",
        label: t("search.actionWizard"),
        icon: "✨",
        run: () => {
          setOpen(false);
          setStartupWizardOpen(true);
        },
      },
    ];

    for (const act of actions) {
      if (!q || act.label.toLowerCase().includes(q)) {
        list.push({ kind: "action", ...act });
      }
    }

    return list;
  }, [
    query,
    games,
    config,
    audioMuted,
    t,
    rescan,
    pushToast,
    setOpen,
    setFocusedDetails,
    setLaunchingGame,
    setUiStyle,
    toggleAudioMute,
    setShortcutsOpen,
    setStartupWizardOpen,
  ]);

  useEffect(() => {
    setSelectedIdx((idx) => Math.min(idx, Math.max(0, entries.length - 1)));
  }, [entries.length]);

  const executeEntry = (entry: SearchEntry) => {
    sfx.select();
    if (entry.kind === "game") {
      setOpen(false);
      setFocusedDetails({ kind: "game", gameId: entry.game.id });
      setLaunchingGame(entry.game);
    } else if (entry.kind === "section") {
      setSection(entry.section, false);
    } else {
      void entry.run();
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          data-nav-scope
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 85,
            background: "rgba(3, 14, 34, 0.62)",
            backdropFilter: config.uiStyle === "glass" ? "blur(12px)" : undefined,
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "center",
            padding: "76px 20px 24px",
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              sfx.back();
              setOpen(false);
            }
          }}
        >
          <motion.div
            initial={{ scale: 0.94, opacity: 0, y: -12 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.96, opacity: 0, y: -8 }}
            transition={{ type: "spring", stiffness: 380, damping: 28 }}
            className="vitro-surface vitro-panel-solid"
            style={{
              width: "100%",
              maxWidth: 640,
              maxHeight: "76vh",
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                padding: "14px 16px",
                borderBottom: "1px solid rgba(255,255,255,0.18)",
                display: "flex",
                alignItems: "center",
                gap: 10,
              }}
            >
              <span style={{ fontSize: 16 }}>🔍</span>
              <input
                ref={inputRef}
                className="aero-input"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setSelectedIdx(0);
                }}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown") {
                    e.preventDefault();
                    e.stopPropagation();
                    if (entries.length > 0) {
                      sfx.move();
                      setSelectedIdx((i) => (i + 1) % entries.length);
                    }
                  } else if (e.key === "ArrowUp") {
                    e.preventDefault();
                    e.stopPropagation();
                    if (entries.length > 0) {
                      sfx.move();
                      setSelectedIdx((i) => (i - 1 + entries.length) % entries.length);
                    }
                  } else if (e.key === "Enter" && entries[selectedIdx]) {
                    e.preventDefault();
                    e.stopPropagation();
                    executeEntry(entries[selectedIdx]);
                  }
                }}
                placeholder={t("search.placeholder")}
                style={{ border: "none", background: "transparent", padding: "6px 4px" }}
              />
              <button
                type="button"
                data-nav
                tabIndex={0}
                className="aero-btn"
                style={{ padding: "4px 10px", fontSize: 11 }}
                onClick={() => {
                  sfx.back();
                  setOpen(false);
                }}
              >
                Esc
              </button>
            </div>

            <div
              ref={listRef}
              style={{
                overflowY: "auto",
                padding: 12,
                display: "flex",
                flexDirection: "column",
                gap: 6,
              }}
            >
              {entries.length === 0 ? (
                <div style={{ textAlign: "center", padding: 24, opacity: 0.78, fontSize: 13 }}>
                  {t("search.noResults", { query })}
                </div>
              ) : (
                entries.map((entry, idx) => {
                  const active = idx === selectedIdx;
                  const rowBg = active
                    ? "rgba(40, 215, 255, 0.24)"
                    : "rgba(255, 255, 255, 0.06)";
                  const border = active
                    ? "1px solid var(--accent)"
                    : "1px solid rgba(255, 255, 255, 0.14)";

                  if (entry.kind === "game") {
                    const platName =
                      PLATFORM_MAP[entry.game.platformId]?.short ??
                      entry.game.platformId.toUpperCase();
                    return (
                      <div
                        key={entry.id}
                        data-search-idx={idx}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 10,
                          padding: "7px 10px",
                          borderRadius: 12,
                          background: rowBg,
                          border,
                          cursor: "pointer",
                        }}
                        onMouseEnter={() => setSelectedIdx(idx)}
                        onClick={() => executeEntry(entry)}
                      >
                        <div
                          style={{
                            width: 34,
                            height: 46,
                            borderRadius: 7,
                            overflow: "hidden",
                            flexShrink: 0,
                          }}
                        >
                          <GameCover game={entry.game} />
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div
                            style={{
                              fontWeight: 700,
                              fontSize: 13,
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {entry.game.favorite ? "★ " : ""}
                            {entry.game.title}
                          </div>
                          <div style={{ fontSize: 11, opacity: 0.78 }}>{platName}</div>
                        </div>
                        <button
                          type="button"
                          data-nav
                          tabIndex={0}
                          className="aero-btn"
                          style={{ padding: "4px 10px", fontSize: 11 }}
                          onClick={(e) => {
                            e.stopPropagation();
                            sfx.select();
                            setOpen(false);
                            setFocusedDetails({ kind: "game", gameId: entry.game.id });
                            setDetailsOpen(true);
                          }}
                        >
                          {t("search.info")}
                        </button>
                      </div>
                    );
                  }

                  if (entry.kind === "section") {
                    return (
                      <button
                        key={entry.id}
                        data-search-idx={idx}
                        type="button"
                        data-nav
                        tabIndex={0}
                        onMouseEnter={() => setSelectedIdx(idx)}
                        onClick={() => executeEntry(entry)}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 10,
                          padding: "8px 12px",
                          borderRadius: 12,
                          background: rowBg,
                          border,
                          color: "#fff",
                          cursor: "pointer",
                          textAlign: "left",
                        }}
                      >
                        <LiquidIcon name={entry.section} size={20} />
                        <span style={{ fontWeight: 700, fontSize: 13, flex: 1 }}>
                          {entry.label}
                        </span>
                        <span className="soft-badge">{t("search.sectionsGroup")}</span>
                      </button>
                    );
                  }

                  return (
                    <button
                      key={entry.id}
                      data-search-idx={idx}
                      type="button"
                      data-nav
                      tabIndex={0}
                      onMouseEnter={() => setSelectedIdx(idx)}
                      onClick={() => executeEntry(entry)}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 10,
                        padding: "8px 12px",
                        borderRadius: 12,
                        background: rowBg,
                        border,
                        color: "#fff",
                        cursor: "pointer",
                        textAlign: "left",
                      }}
                    >
                      <span style={{ width: 20, textAlign: "center" }}>{entry.icon}</span>
                      <span style={{ fontWeight: 700, fontSize: 13, flex: 1 }}>
                        {entry.label}
                      </span>
                      <span className="soft-badge">{t("search.actionsGroup")}</span>
                    </button>
                  );
                })
              )}
            </div>

            <div
              style={{
                padding: "8px 14px",
                borderTop: "1px solid rgba(255,255,255,0.16)",
                fontSize: 11,
                opacity: 0.78,
                textAlign: "center",
              }}
            >
              {t("search.hint")}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
