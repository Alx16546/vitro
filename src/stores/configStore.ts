import { create } from "zustand";
import { readJson, writeJson } from "../api/backend";
import { setSfxSettings } from "../audio/sfx";
import i18n, { detectDefaultLanguage } from "../i18n";
import { THEME_MAP } from "../data/themes";
import type {
  AppConfig,
  Collection,
  EmulatorConfig,
  FeedConfig,
  HomePanel,
  HomeWidget,
  RomDirConfig,
} from "../types";

export const DEFAULT_FEEDS: FeedConfig[] = [
  { id: "ign", name: "IGN", url: "https://feeds.feedburner.com/ign/all", enabled: true },
  {
    id: "ra",
    name: "RetroAchievements",
    url: "https://retroachievements.org/rss-news",
    enabled: true,
  },
  {
    id: "nintendolife",
    name: "Nintendo Life",
    url: "https://www.nintendolife.com/feeds/latest",
    enabled: true,
  },
];

export function createDefaultPanels(): HomePanel[] {
  return [
    {
      id: "panel-1",
      widgets: [
        { id: "w-recent", type: "recent", col: 0, row: 0, w: 2, h: 2 },
        { id: "w-fav", type: "randomFavorite", col: 2, row: 0, w: 2, h: 1 },
        { id: "w-untouched", type: "untouched", col: 2, row: 1, w: 2, h: 1 },
        {
          id: "w-deco-1",
          type: "decoration",
          col: 0,
          row: 2,
          w: 2,
          h: 1,
          emoji: "🫧",
          label: "Vitro Aero",
          color: "#42e3ff",
          iconSize: 34,
        },
        {
          id: "w-deco-2",
          type: "decoration",
          col: 2,
          row: 2,
          w: 2,
          h: 1,
          emoji: "🎮",
          label: "100% Gratis",
          color: "#48f097",
          iconSize: 30,
        },
      ],
    },
    { id: "panel-2", widgets: [] },
    { id: "panel-3", widgets: [] },
    { id: "panel-4", widgets: [] },
    { id: "panel-5", widgets: [] },
  ];
}

export const CURRENT_ONBOARDING_VERSION = 1;

export function createDefaultConfig(): AppConfig {
  return {
    language: detectDefaultLanguage(),
    uiStyle: "glass",
    themeId: "aero-sky",
    installedThemes: ["aero-sky", "eco-leaf"],
    wallpaper: undefined,
    bgAnimation: true,
    sfx: true,
    sfxVolume: 0.45,
    musicVolume: 0.55,
    minimizeOnLaunch: true,
    onboardingCompleted: false,
    onboardingVersion: 0,
    playerName: "",
    skipStartupIntro: false,
    startFullscreen: false,
    startupSection: "home",
    launchOnOsStartup: false,
    autoScanOnStartup: false,
    confirmOnExit: false,
    pauseMusicOnLaunch: true,
    showControlHints: true,
    showGameTitles: false,
    coverSize: "normal",
    clockFormat: "24h",
    showClock: true,
    uiScale: "normal",
    reducedMotion: false,
    steam: {
      enabled: true,
      pathOverride: "",
    },
    romDirs: [],
    emulators: {},
    ra: {
      username: "",
      apiKey: "",
    },
    mediaDirs: {
      music: [],
      photos: [],
      videos: [],
      screenshots: "",
    },
    feeds: DEFAULT_FEEDS,
    home: {
      panels: createDefaultPanels(),
    },
    collections: [],
  };
}

let saveTimer: ReturnType<typeof setTimeout> | null = null;
function scheduleSave(config: AppConfig) {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    void writeJson("config", config);
  }, 300);
}

function applyThemeAndStyle(config: AppConfig) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.setAttribute("data-ui-style", config.uiStyle);
  root.setAttribute("data-reduced-motion", String(config.reducedMotion));
  root.setAttribute("data-ui-scale", config.uiScale);
  const theme = THEME_MAP[config.themeId] ?? THEME_MAP["aero-sky"];
  if (theme) {
    Object.entries(theme.vars).forEach(([k, v]) => {
      root.style.setProperty(k, v);
    });
  }
  setSfxSettings(config.sfx, config.sfxVolume);
  if (i18n.language !== config.language) {
    void i18n.changeLanguage(config.language);
  }
}

interface ConfigState {
  config: AppConfig;
  loaded: boolean;
  loadConfig: () => Promise<void>;
  updateConfig: (updater: (prev: AppConfig) => AppConfig) => void;
  setLanguage: (lang: "es" | "en") => void;
  setUiStyle: (style: "glass" | "flat") => void;
  setTheme: (themeId: string) => void;
  installTheme: (themeId: string) => void;
  addRomDir: (dir: RomDirConfig) => void;
  removeRomDir: (idx: number) => void;
  setEmulator: (platformId: string, emu: EmulatorConfig) => void;
  addCollection: (col: Collection) => void;
  updateCollection: (id: string, patch: Partial<Collection>) => void;
  removeCollection: (id: string) => void;
  addWidget: (panelIndex: number, widget: HomeWidget) => void;
  updateWidget: (panelIndex: number, widgetId: string, patch: Partial<HomeWidget>) => void;
  removeWidget: (panelIndex: number, widgetId: string) => void;
  completeOnboarding: () => void;
  resetConfig: () => void;
  importConfig: (data: Partial<AppConfig>) => void;
}

export const useConfigStore = create<ConfigState>((set, get) => ({
  config: createDefaultConfig(),
  loaded: false,

  async loadConfig() {
    const saved = await readJson<Partial<AppConfig>>("config");
    const base = createDefaultConfig();
    const needsOnboarding = saved?.onboardingVersion !== CURRENT_ONBOARDING_VERSION;
    const merged: AppConfig = {
      ...base,
      ...(saved ?? {}),
      steam: { ...base.steam, ...(saved?.steam ?? {}) },
      ra: { ...base.ra, ...(saved?.ra ?? {}) },
      mediaDirs: { ...base.mediaDirs, ...(saved?.mediaDirs ?? {}) },
      home: {
        panels:
          saved?.home?.panels?.length === 5
            ? saved.home.panels
            : base.home.panels,
      },
      installedThemes: saved?.installedThemes?.length
        ? Array.from(new Set(["aero-sky", "eco-leaf", ...saved.installedThemes]))
        : base.installedThemes,
      feeds: saved?.feeds?.length ? saved.feeds : base.feeds,
      collections: saved?.collections ?? base.collections,
      romDirs: saved?.romDirs ?? base.romDirs,
      emulators: saved?.emulators ?? base.emulators,
      ...(needsOnboarding
        ? { onboardingCompleted: false, skipStartupIntro: false }
        : {}),
    };
    applyThemeAndStyle(merged);
    set({ config: merged, loaded: true });
  },

  updateConfig(updater) {
    const next = updater(get().config);
    applyThemeAndStyle(next);
    set({ config: next });
    scheduleSave(next);
  },

  setLanguage(language) {
    get().updateConfig((c) => ({ ...c, language }));
  },

  setUiStyle(uiStyle) {
    get().updateConfig((c) => ({ ...c, uiStyle }));
  },

  setTheme(themeId) {
    get().updateConfig((c) => ({ ...c, themeId }));
  },

  installTheme(themeId) {
    get().updateConfig((c) => ({
      ...c,
      installedThemes: Array.from(new Set([...c.installedThemes, themeId])),
    }));
  },

  addRomDir(dir) {
    get().updateConfig((c) => ({ ...c, romDirs: [...c.romDirs, dir] }));
  },

  removeRomDir(idx) {
    get().updateConfig((c) => ({
      ...c,
      romDirs: c.romDirs.filter((_, i) => i !== idx),
    }));
  },

  setEmulator(platformId, emu) {
    get().updateConfig((c) => ({
      ...c,
      emulators: { ...c.emulators, [platformId]: emu },
    }));
  },

  addCollection(col) {
    get().updateConfig((c) => ({
      ...c,
      collections: [...c.collections, col],
    }));
  },

  updateCollection(id, patch) {
    get().updateConfig((c) => ({
      ...c,
      collections: c.collections.map((col) =>
        col.id === id ? { ...col, ...patch } : col,
      ),
    }));
  },

  removeCollection(id) {
    get().updateConfig((c) => ({
      ...c,
      collections: c.collections.filter((col) => col.id !== id),
    }));
  },

  addWidget(panelIndex, widget) {
    get().updateConfig((c) => {
      const panels = c.home.panels.map((p, i) =>
        i === panelIndex ? { ...p, widgets: [...p.widgets, widget] } : p,
      );
      return { ...c, home: { panels } };
    });
  },

  updateWidget(panelIndex, widgetId, patch) {
    get().updateConfig((c) => {
      const panels = c.home.panels.map((p, i) =>
        i === panelIndex
          ? {
              ...p,
              widgets: p.widgets.map((w) =>
                w.id === widgetId ? { ...w, ...patch } : w,
              ),
            }
          : p,
      );
      return { ...c, home: { panels } };
    });
  },

  removeWidget(panelIndex, widgetId) {
    get().updateConfig((c) => {
      const panels = c.home.panels.map((p, i) =>
        i === panelIndex
          ? { ...p, widgets: p.widgets.filter((w) => w.id !== widgetId) }
          : p,
      );
      return { ...c, home: { panels } };
    });
  },

  completeOnboarding() {
    get().updateConfig((c) => ({
      ...c,
      onboardingCompleted: true,
      onboardingVersion: CURRENT_ONBOARDING_VERSION,
    }));
  },

  resetConfig() {
    const fresh: AppConfig = {
      ...createDefaultConfig(),
      onboardingCompleted: true,
      onboardingVersion: CURRENT_ONBOARDING_VERSION,
    };
    applyThemeAndStyle(fresh);
    set({ config: fresh });
    scheduleSave(fresh);
  },

  importConfig(data) {
    const base = createDefaultConfig();
    const merged: AppConfig = {
      ...base,
      ...(data ?? {}),
      steam: { ...base.steam, ...(data?.steam ?? {}) },
      ra: { ...base.ra, ...(data?.ra ?? {}) },
      mediaDirs: { ...base.mediaDirs, ...(data?.mediaDirs ?? {}) },
      home: {
        panels:
          data?.home?.panels?.length === 5
            ? data.home.panels
            : base.home.panels,
      },
      installedThemes: data?.installedThemes?.length
        ? Array.from(new Set(["aero-sky", "eco-leaf", ...data.installedThemes]))
        : base.installedThemes,
      feeds: data?.feeds?.length ? data.feeds : base.feeds,
      collections: data?.collections ?? base.collections,
      romDirs: data?.romDirs ?? base.romDirs,
      emulators: data?.emulators ?? base.emulators,
      onboardingCompleted: true,
      onboardingVersion: CURRENT_ONBOARDING_VERSION,
    };
    applyThemeAndStyle(merged);
    set({ config: merged });
    scheduleSave(merged);
  },
}));
