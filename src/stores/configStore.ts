import { create } from "zustand";
import { getAutoLaunch, isElectron, readJson, writeJson } from "../api/backend";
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

function clampUnit(val: unknown, fallback: number): number {
  if (typeof val !== "number" || !Number.isFinite(val)) return fallback;
  return Math.max(0, Math.min(1, val));
}

function pickEnum<T extends string>(
  val: unknown,
  allowed: readonly T[],
  fallback: T,
): T {
  return typeof val === "string" && (allowed as readonly string[]).includes(val)
    ? (val as T)
    : fallback;
}

function sanitizeConfig(
  raw: Partial<AppConfig> | null | undefined,
  base: AppConfig,
): AppConfig {
  const data = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  const rawTheme = typeof data.themeId === "string" ? data.themeId : base.themeId;
  const themeId = THEME_MAP[rawTheme] ? rawTheme : "aero-sky";
  const rawMedia: Partial<AppConfig["mediaDirs"]> =
    data.mediaDirs && typeof data.mediaDirs === "object" && !Array.isArray(data.mediaDirs)
      ? data.mediaDirs
      : {};
  const rawPanels = Array.isArray(data.home?.panels) ? data.home!.panels : [];
  const panels: HomePanel[] =
    rawPanels.length === 5
      ? rawPanels.map((p, idx) => ({
          id: typeof p?.id === "string" && p.id ? p.id : `panel-${idx + 1}`,
          name: typeof p?.name === "string" ? p.name : undefined,
          widgets: Array.isArray(p?.widgets)
            ? p.widgets.filter((w) => w && typeof w === "object" && typeof w.id === "string")
            : [],
        }))
      : base.home.panels;

  const installedThemesRaw = Array.isArray(data.installedThemes)
    ? data.installedThemes.filter((t): t is string => typeof t === "string" && Boolean(THEME_MAP[t]))
    : [];

  return {
    ...base,
    ...data,
    language: pickEnum(data.language, ["es", "en"] as const, base.language),
    uiStyle: pickEnum(data.uiStyle, ["glass", "flat"] as const, base.uiStyle),
    coverSize: pickEnum(data.coverSize, ["compact", "normal", "large"] as const, base.coverSize),
    clockFormat: pickEnum(data.clockFormat, ["24h", "12h"] as const, base.clockFormat),
    uiScale: pickEnum(data.uiScale, ["compact", "normal", "large"] as const, base.uiScale),
    startupSection: pickEnum(
      data.startupSection,
      ["home", "library", "achievements", "media"] as const,
      base.startupSection,
    ),
    themeId,
    sfxVolume: clampUnit(data.sfxVolume, base.sfxVolume),
    musicVolume: clampUnit(data.musicVolume, base.musicVolume),
    steam: {
      enabled:
        typeof data.steam?.enabled === "boolean" ? data.steam.enabled : base.steam.enabled,
      pathOverride:
        typeof data.steam?.pathOverride === "string"
          ? data.steam.pathOverride
          : base.steam.pathOverride,
    },
    ra: {
      username: typeof data.ra?.username === "string" ? data.ra.username : base.ra.username,
      apiKey: typeof data.ra?.apiKey === "string" ? data.ra.apiKey : base.ra.apiKey,
    },
    mediaDirs: {
      music: Array.isArray(rawMedia.music)
        ? rawMedia.music.filter((x): x is string => typeof x === "string")
        : base.mediaDirs.music,
      photos: Array.isArray(rawMedia.photos)
        ? rawMedia.photos.filter((x): x is string => typeof x === "string")
        : base.mediaDirs.photos,
      videos: Array.isArray(rawMedia.videos)
        ? rawMedia.videos.filter((x): x is string => typeof x === "string")
        : base.mediaDirs.videos,
      screenshots:
        typeof rawMedia.screenshots === "string"
          ? rawMedia.screenshots
          : base.mediaDirs.screenshots,
    },
    home: { panels },
    installedThemes: Array.from(new Set(["aero-sky", "eco-leaf", ...installedThemesRaw])),
    feeds:
      Array.isArray(data.feeds) && data.feeds.length > 0
        ? data.feeds.filter(
            (f): f is FeedConfig =>
              Boolean(f) &&
              typeof f === "object" &&
              typeof f.id === "string" &&
              typeof f.url === "string",
          )
        : base.feeds,
    collections: Array.isArray(data.collections)
      ? data.collections.filter(
          (c): c is Collection =>
            Boolean(c) && typeof c === "object" && typeof c.id === "string",
        )
      : base.collections,
    romDirs: Array.isArray(data.romDirs)
      ? data.romDirs.filter(
          (d): d is RomDirConfig =>
            Boolean(d) && typeof d === "object" && typeof d.path === "string",
        )
      : base.romDirs,
    emulators:
      data.emulators && typeof data.emulators === "object" && !Array.isArray(data.emulators)
        ? data.emulators
        : base.emulators,
  };
}

let saveTimer: ReturnType<typeof setTimeout> | null = null;
let pendingSave: AppConfig | null = null;

function flushSave() {
  if (saveTimer) {
    clearTimeout(saveTimer);
    saveTimer = null;
  }
  if (pendingSave) {
    const snapshot = pendingSave;
    pendingSave = null;
    void writeJson("config", snapshot);
  }
}

function scheduleSave(config: AppConfig) {
  pendingSave = config;
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(flushSave, 300);
}

if (typeof window !== "undefined") {
  window.addEventListener("beforeunload", flushSave);
  window.addEventListener("pagehide", flushSave);
}

function applyThemeAndStyle(config: AppConfig) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.lang = config.language;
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
    let saved: Partial<AppConfig> | null = null;
    try {
      saved = await readJson<Partial<AppConfig>>("config");
    } catch {
      saved = null;
    }
    const base = createDefaultConfig();
    const needsOnboarding = saved?.onboardingVersion !== CURRENT_ONBOARDING_VERSION;
    let merged = sanitizeConfig(saved, base);
    if (needsOnboarding) {
      merged = { ...merged, onboardingCompleted: false, skipStartupIntro: false };
    }
    if (isElectron()) {
      try {
        const autoLaunch = await getAutoLaunch();
        merged = { ...merged, launchOnOsStartup: autoLaunch };
      } catch {
        // Ignore auto-launch probe failure
      }
    }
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
    const normPath = dir.path.trim().toLowerCase();
    get().updateConfig((c) => {
      const exists = c.romDirs.some(
        (d) => d.path.trim().toLowerCase() === normPath && d.platformId === dir.platformId,
      );
      if (exists) return c;
      return { ...c, romDirs: [...c.romDirs, { ...dir, path: dir.path.trim() }] };
    });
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
    flushSave();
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
    flushSave();
  },

  importConfig(data) {
    const base = createDefaultConfig();
    const merged: AppConfig = {
      ...sanitizeConfig(data, base),
      onboardingCompleted: true,
      onboardingVersion: CURRENT_ONBOARDING_VERSION,
    };
    applyThemeAndStyle(merged);
    set({ config: merged });
    scheduleSave(merged);
    flushSave();
  },
}));
