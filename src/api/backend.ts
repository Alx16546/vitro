import { convertFileSrc, invoke } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { open as dialogOpen } from "@tauri-apps/plugin-dialog";
import { openUrl as openerOpenUrl } from "@tauri-apps/plugin-opener";
import { MOCK_GAMES } from "../data/mock/games";
import type { EmulatorConfig, Game, MediaFile } from "../types";

export interface VitroElectronApi {
  readJson: <T>(name: "config" | "library") => Promise<T | null>;
  writeJson: (name: "config" | "library", value: unknown) => Promise<void>;
  scanSteam: (pathOverride?: string | null) => Promise<Game[]>;
  scanRoms: (dirs: RomDirInput[]) => Promise<Game[]>;
  launchGame: (game: Game, emulator?: EmulatorConfig | null, restore?: boolean) => Promise<void>;
  listMedia: (dirs: string[], kind: "audio" | "image" | "video") => Promise<MediaFile[]>;
  httpGet: (url: string) => Promise<string>;
  cacheArt: (url: string, key: string) => Promise<string>;
  openExternalUrl: (url: string) => Promise<void>;
  pickFolder: () => Promise<string | null>;
  pickFile: (filters?: { name: string; extensions: string[] }[]) => Promise<string | null>;
  winMinimize: () => Promise<void>;
  winToggleMaximize: () => Promise<void>;
  winClose: () => Promise<void>;
  winToggleFullscreen: () => Promise<void>;
  winSetFullscreen: (enabled: boolean) => Promise<void>;
  revealInFolder: (targetPath: string) => Promise<void>;
  setAutoLaunch: (enabled: boolean) => Promise<boolean>;
  getAutoLaunch: () => Promise<boolean>;
  onGameExited: (cb: (payload: { gameId: string; seconds: number }) => void) => () => void;
  onQuickChat: (cb: () => void) => () => void;
}

declare global {
  interface Window {
    vitroElectron?: VitroElectronApi;
  }
}

export function isElectron(): boolean {
  return typeof window !== "undefined" && Boolean(window.vitroElectron);
}

export function isTauri(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

export function isDesktop(): boolean {
  return isElectron() || isTauri();
}

export function resolveMediaSrc(path?: string): string | undefined {
  if (!path) return undefined;
  if (
    path.startsWith("http://") ||
    path.startsWith("https://") ||
    path.startsWith("data:") ||
    path.startsWith("blob:")
  ) {
    return path;
  }
  if (isElectron()) {
    return `vitro-file://local?path=${encodeURIComponent(path)}`;
  }
  if (isTauri()) {
    return convertFileSrc(path);
  }
  return path;
}

export async function readJson<T>(name: "config" | "library"): Promise<T | null> {
  if (isElectron()) {
    return window.vitroElectron!.readJson<T>(name);
  }
  if (!isTauri()) {
    const raw = localStorage.getItem(`vitro_${name}`);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  }
  const val = await invoke<T | null>("read_json", { name });
  return val ?? null;
}

export function isAllowedExternalUrl(url: string): boolean {
  if (!url || !url.trim()) return false;
  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === "http:" ||
      parsed.protocol === "https:" ||
      parsed.protocol === "steam:"
    );
  } catch {
    return false;
  }
}

export async function writeJson(
  name: "config" | "library",
  value: unknown,
): Promise<void> {
  if (isElectron()) {
    return window.vitroElectron!.writeJson(name, value);
  }
  if (!isTauri()) {
    try {
      localStorage.setItem(`vitro_${name}`, JSON.stringify(value));
    } catch (err) {
      console.warn(`Failed to save ${name} to localStorage:`, err);
    }
    return;
  }
  await invoke("write_json", { name, value });
}

export async function scanSteam(pathOverride?: string): Promise<Game[]> {
  if (isElectron()) {
    return window.vitroElectron!.scanSteam(
      pathOverride?.trim() ? pathOverride.trim() : null,
    );
  }
  if (!isTauri()) {
    return MOCK_GAMES.filter((g) => g.source === "steam");
  }
  return invoke<Game[]>("scan_steam", {
    pathOverride: pathOverride?.trim() ? pathOverride.trim() : null,
  });
}

export interface RomDirInput {
  path: string;
  platformId: string;
  extensions: string[];
}

export async function scanRoms(dirs: RomDirInput[]): Promise<Game[]> {
  if (isElectron()) {
    return window.vitroElectron!.scanRoms(dirs);
  }
  if (!isTauri()) {
    return MOCK_GAMES.filter((g) => g.source === "rom");
  }
  return invoke<Game[]>("scan_roms", { dirs });
}

export async function launchGame(
  game: Game,
  emulator?: EmulatorConfig,
  restore = true,
): Promise<void> {
  if (isElectron()) {
    return window.vitroElectron!.launchGame(game, emulator ?? null, restore);
  }
  if (!isTauri()) {
    return;
  }
  await invoke("launch_game", {
    game,
    emulator: emulator ?? null,
    restore,
  });
}

export async function listMedia(
  dirs: string[],
  kind: "audio" | "image" | "video",
): Promise<MediaFile[]> {
  if (isElectron()) {
    return window.vitroElectron!.listMedia(dirs, kind);
  }
  if (!isTauri()) {
    return [];
  }
  return invoke<MediaFile[]>("list_media", { dirs, kind });
}

export async function httpGet(url: string): Promise<string> {
  if (isElectron()) {
    return window.vitroElectron!.httpGet(url);
  }
  if (!isTauri()) {
    const resp = await fetch(url);
    if (!resp.ok) {
      throw new Error(`HTTP ${resp.status}`);
    }
    return resp.text();
  }
  return invoke<string>("http_get", { url });
}

export async function cacheArt(url: string, key: string): Promise<string> {
  if (isElectron()) {
    return window.vitroElectron!.cacheArt(url, key);
  }
  if (!isTauri()) {
    return url;
  }
  return invoke<string>("cache_art", { url, key });
}

export async function openExternalUrl(url: string): Promise<void> {
  if (!isAllowedExternalUrl(url)) {
    throw new Error(`Disallowed external URL: ${url}`);
  }
  if (isElectron()) {
    return window.vitroElectron!.openExternalUrl(url);
  }
  if (!isTauri()) {
    window.open(url, "_blank", "noopener,noreferrer");
    return;
  }
  await openerOpenUrl(url);
}

export async function revealInFolder(targetPath: string): Promise<void> {
  if (!targetPath) return;
  if (isElectron()) {
    return window.vitroElectron!.revealInFolder(targetPath);
  }
  if (isTauri()) {
    await invoke("reveal_in_folder", { targetPath });
  }
}

export async function setAutoLaunch(enabled: boolean): Promise<boolean> {
  if (isElectron()) {
    return window.vitroElectron!.setAutoLaunch(enabled);
  }
  return false;
}

export async function getAutoLaunch(): Promise<boolean> {
  if (isElectron()) {
    return window.vitroElectron!.getAutoLaunch();
  }
  return false;
}

export async function pickFolder(): Promise<string | null> {
  if (isElectron()) {
    return window.vitroElectron!.pickFolder();
  }
  if (!isTauri()) {
    return null;
  }
  const result = await dialogOpen({
    directory: true,
    multiple: false,
  });
  return typeof result === "string" ? result : null;
}

export async function pickFile(
  filters?: { name: string; extensions: string[] }[],
): Promise<string | null> {
  if (isElectron()) {
    return window.vitroElectron!.pickFile(filters);
  }
  if (!isTauri()) {
    return null;
  }
  const result = await dialogOpen({
    directory: false,
    multiple: false,
    filters,
  });
  return typeof result === "string" ? result : null;
}

export const windowControls = {
  async startDragging() {
    if (isElectron() || !isTauri()) return;
    await getCurrentWindow().startDragging();
  },
  async minimize() {
    if (isElectron()) {
      await window.vitroElectron!.winMinimize();
      return;
    }
    if (!isTauri()) return;
    await getCurrentWindow().minimize();
  },
  async toggleMaximize() {
    if (isElectron()) {
      await window.vitroElectron!.winToggleMaximize();
      return;
    }
    if (!isTauri()) return;
    await getCurrentWindow().toggleMaximize();
  },
  async close() {
    if (isElectron()) {
      await window.vitroElectron!.winClose();
      return;
    }
    if (!isTauri()) return;
    await getCurrentWindow().close();
  },
  async toggleFullscreen() {
    if (isElectron()) {
      await window.vitroElectron!.winToggleFullscreen();
      return;
    }
    if (!isTauri()) {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen?.().catch(() => {});
      } else {
        await document.exitFullscreen?.().catch(() => {});
      }
      return;
    }
    const win = getCurrentWindow();
    const current = await win.isFullscreen();
    await win.setFullscreen(!current);
  },
  async setFullscreen(enabled: boolean) {
    if (isElectron()) {
      await window.vitroElectron!.winSetFullscreen(enabled);
      return;
    }
    if (!isTauri()) {
      if (enabled && !document.fullscreenElement) {
        await document.documentElement.requestFullscreen?.().catch(() => {});
      } else if (!enabled && document.fullscreenElement) {
        await document.exitFullscreen?.().catch(() => {});
      }
      return;
    }
    await getCurrentWindow().setFullscreen(enabled);
  },
};
