import { create } from "zustand";
import { isDesktop, readJson, scanRoms, scanSteam, writeJson } from "../api/backend";
import { MOCK_GAMES } from "../data/mock/games";
import { PLATFORM_MAP } from "../data/platforms";
import type { AppConfig, Game } from "../types";

function fnv1a64HexJs(input: string): string {
  let hash = 0xcbf29ce484222325n;
  const prime = 0x100000001b3n;
  const lower = input.toLowerCase();
  for (let i = 0; i < lower.length; i++) {
    hash ^= BigInt(lower.charCodeAt(i) & 0xff);
    hash = (hash * prime) & 0xffffffffffffffffn;
  }
  return hash.toString(16).padStart(16, "0");
}

function cleanRomTitle(raw: string): string {
  let out = "";
  let parenDepth = 0;
  let bracketDepth = 0;
  for (const ch of raw) {
    if (ch === "(") parenDepth++;
    else if (ch === ")") {
      if (parenDepth > 0) parenDepth--;
    } else if (ch === "[") bracketDepth++;
    else if (ch === "]") {
      if (bracketDepth > 0) bracketDepth--;
    } else if (parenDepth === 0 && bracketDepth === 0) {
      out += ch;
    }
  }
  const collapsed = out.trim().replace(/\s+/g, " ");
  return collapsed || raw.trim();
}

let saveTimer: ReturnType<typeof setTimeout> | null = null;
function scheduleSave(games: Game[]) {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    void writeJson("library", games);
  }, 250);
}

interface LibraryState {
  games: Game[];
  loaded: boolean;
  scanning: boolean;
  loadLibrary: (config: AppConfig) => Promise<void>;
  rescan: (config: AppConfig) => Promise<number>;
  addExeGame: (path: string, title: string) => Game;
  addRomGame: (path: string, platformId: string) => Game;
  updateGame: (id: string, patch: Partial<Game>) => void;
  removeGame: (id: string) => void;
  toggleFavorite: (id: string) => void;
  recordLaunch: (id: string) => void;
  recordExited: (id: string, seconds: number) => void;
  toggleGameInCollection: (gameId: string, collectionId: string) => void;
}

export const useLibraryStore = create<LibraryState>((set, get) => ({
  games: [],
  loaded: false,
  scanning: false,

  async loadLibrary(config) {
    const saved = await readJson<Game[]>("library");
    if (isDesktop()) {
      const mockIds = new Set(MOCK_GAMES.map((m) => m.id));
      const isMockGame = (g: Game) =>
        mockIds.has(g.id) &&
        Boolean(g.coverUrl?.startsWith("data:image/svg+xml"));

      if (saved && saved.length > 0) {
        const cleaned = saved.filter((g) => !isMockGame(g));
        const purgedMock = cleaned.length !== saved.length;
        if (purgedMock) {
          await writeJson("library", cleaned);
        }
        if (cleaned.length > 0) {
          set({ games: cleaned, loaded: true });
          return;
        }
      }
      set({ games: [], loaded: true });
      await get().rescan(config);
      return;
    }

    if (saved && saved.length > 0) {
      set({ games: saved, loaded: true });
      return;
    }
    set({ games: MOCK_GAMES, loaded: true });
    scheduleSave(MOCK_GAMES);
  },

  async rescan(config) {
    set({ scanning: true });
    try {
      const prevById = new Map(get().games.map((g) => [g.id, g]));
      const scanned: Game[] = [];

      if (config.steam.enabled) {
        const steamGames = await scanSteam(config.steam.pathOverride);
        scanned.push(...steamGames);
      }

      if (config.romDirs.length > 0) {
        const romInputs = config.romDirs
          .filter((d) => d.path.trim().length > 0)
          .map((d) => ({
            path: d.path,
            platformId: d.platformId,
            extensions: PLATFORM_MAP[d.platformId]?.extensions ?? [],
          }));
        if (romInputs.length > 0) {
          const romGames = await scanRoms(romInputs);
          scanned.push(...romGames);
        }
      }

      // Preserve user-added .exe and manually added ROM games
      const manualGames = get().games.filter(
        (g) => g.source === "exe" || g.manual === true,
      );

      // Merge scanned games with existing user metadata; drop games no longer found
      const mergedScanned = scanned.map((fresh) => {
        const old = prevById.get(fresh.id);
        if (!old) return fresh;
        return {
          ...fresh,
          favorite: old.favorite,
          lastPlayed: old.lastPlayed,
          playtimeSec: old.playtimeSec,
          addedAt: old.addedAt || fresh.addedAt,
          manual: old.manual,
          collections: old.collections ?? [],
          media: old.media ?? fresh.media,
          coverPath: old.coverPath ?? fresh.coverPath,
          coverUrl: old.coverPath ? old.coverUrl : fresh.coverUrl ?? old.coverUrl,
        };
      });

      const scannedIds = new Set(mergedScanned.map((g) => g.id));
      const uniqueManual = manualGames.filter((g) => !scannedIds.has(g.id));
      const combined = [...mergedScanned, ...uniqueManual];
      set({ games: combined, scanning: false });
      scheduleSave(combined);
      return combined.length;
    } finally {
      set({ scanning: false });
    }
  },

  addExeGame(path, title) {
    const id = `exe:${fnv1a64HexJs(path)}`;
    const game: Game = {
      id,
      title,
      rawName: title,
      platformId: "pc",
      source: "exe",
      path,
      favorite: false,
      playtimeSec: 0,
      addedAt: Date.now(),
      manual: true,
      collections: [],
      media: { screenshots: [], art: [], youtube: [] },
    };
    const exists = get().games.some((g) => g.id === id);
    const next = exists
      ? get().games.map((g) => (g.id === id ? { ...g, title, path } : g))
      : [...get().games, game];
    set({ games: next });
    scheduleSave(next);
    return game;
  },

  addRomGame(path, platformId) {
    const fileName = path.split(/[\\/]/).pop() ?? "ROM";
    const rawName = fileName.replace(/\.[^.]+$/, "") || fileName;
    const title = cleanRomTitle(rawName);
    const id = `rom:${fnv1a64HexJs(path)}`;
    const game: Game = {
      id,
      title,
      rawName,
      platformId,
      source: "rom",
      path,
      favorite: false,
      playtimeSec: 0,
      addedAt: Date.now(),
      manual: true,
      collections: [],
      media: { screenshots: [], art: [], youtube: [] },
    };
    const exists = get().games.some((g) => g.id === id);
    const next = exists
      ? get().games.map((g) => (g.id === id ? { ...g, title, rawName, platformId, path, manual: true } : g))
      : [...get().games, game];
    set({ games: next });
    scheduleSave(next);
    return game;
  },

  updateGame(id, patch) {
    const next = get().games.map((g) => (g.id === id ? { ...g, ...patch } : g));
    set({ games: next });
    scheduleSave(next);
  },

  removeGame(id) {
    const next = get().games.filter((g) => g.id !== id);
    set({ games: next });
    scheduleSave(next);
  },

  toggleFavorite(id) {
    const next = get().games.map((g) =>
      g.id === id ? { ...g, favorite: !g.favorite } : g,
    );
    set({ games: next });
    scheduleSave(next);
  },

  recordLaunch(id) {
    const next = get().games.map((g) =>
      g.id === id ? { ...g, lastPlayed: Date.now() } : g,
    );
    set({ games: next });
    scheduleSave(next);
  },

  recordExited(id, seconds) {
    const next = get().games.map((g) =>
      g.id === id
        ? {
            ...g,
            lastPlayed: Date.now(),
            playtimeSec: (g.playtimeSec || 0) + Math.max(0, seconds),
          }
        : g,
    );
    set({ games: next });
    scheduleSave(next);
  },

  toggleGameInCollection(gameId, collectionId) {
    const next = get().games.map((g) => {
      if (g.id !== gameId) return g;
      const has = g.collections.includes(collectionId);
      return {
        ...g,
        collections: has
          ? g.collections.filter((c) => c !== collectionId)
          : [...g.collections, collectionId],
      };
    });
    set({ games: next });
    scheduleSave(next);
  },
}));
