export type GameSource = "steam" | "rom" | "exe";

export interface GameMedia {
  screenshots: string[];
  art: string[];
  youtube: string[];
}

export interface Game {
  id: string;
  title: string;
  customTitle?: boolean;
  rawName: string;
  platformId: string;
  source: GameSource;
  path?: string;
  steamAppId?: string;
  coverPath?: string;
  coverUrl?: string;
  favorite: boolean;
  lastPlayed?: number;
  playtimeSec: number;
  addedAt: number;
  manual?: boolean;
  collections: string[];
  media: GameMedia;
  notes?: string;
}

export interface RomDirConfig {
  path: string;
  platformId: string;
}

export interface EmulatorConfig {
  exePath: string;
  args: string;
}

export type WidgetType =
  | "shortcut"
  | "decoration"
  | "recent"
  | "randomFavorite"
  | "untouched"
  | "collection";

export interface HomeWidget {
  id: string;
  type: WidgetType;
  col: number; // 0..3
  row: number; // 0..2
  w: number;   // 1..4
  h: number;   // 1..3
  gameId?: string;
  collectionId?: string;
  imagePath?: string;
  emoji?: string;
  label?: string;
  color?: string;
  iconSize?: number;
}

export interface HomePanel {
  id: string;
  name?: string;
  widgets: HomeWidget[];
}

export interface Collection {
  id: string;
  name: string;
  franchise?: string;
  pinned: boolean;
}

export interface FeedConfig {
  id: string;
  name: string;
  url: string;
  enabled: boolean;
}

export interface AppConfig {
  language: "es" | "en";
  uiStyle: "glass" | "flat";
  themeId: string;
  installedThemes: string[];
  wallpaper?: string;
  bgAnimation: boolean;
  sfx: boolean;
  sfxVolume: number;
  musicVolume: number;
  minimizeOnLaunch: boolean;
  onboardingCompleted: boolean;
  onboardingVersion?: number;
  playerName: string;
  skipStartupIntro: boolean;
  startFullscreen: boolean;
  startupSection: "home" | "library" | "achievements" | "media";
  launchOnOsStartup: boolean;
  autoScanOnStartup: boolean;
  confirmOnExit: boolean;
  pauseMusicOnLaunch: boolean;
  showControlHints: boolean;
  showGameTitles: boolean;
  coverSize: "compact" | "normal" | "large";
  clockFormat: "24h" | "12h";
  showClock: boolean;
  uiScale: "compact" | "normal" | "large";
  reducedMotion: boolean;
  steam: {
    enabled: boolean;
    pathOverride?: string;
  };
  romDirs: RomDirConfig[];
  emulators: Record<string, EmulatorConfig>;
  ra: {
    username: string;
    apiKey: string;
  };
  mediaDirs: {
    music: string[];
    photos: string[];
    videos: string[];
    screenshots: string;
  };
  feeds: FeedConfig[];
  home: {
    panels: HomePanel[];
  };
  collections: Collection[];
}

export interface MediaFile {
  path: string;
  name: string;
  modified: number;
}

export type SectionId =
  | "home"
  | "library"
  | "achievements"
  | "media"
  | "network"
  | "hub"
  | "news"
  | "settings";

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  timestamp: number;
  read: boolean;
  kind: "achievement" | "system" | "network" | "hub";
  iconUrl?: string;
}

export interface ToastItem {
  id: string;
  title: string;
  body?: string;
  kind?: "info" | "success" | "warning" | "error";
}

export type DetailsTarget =
  | { kind: "game"; gameId: string }
  | { kind: "platform"; platformId: string }
  | {
      kind: "achievement";
      gameId: number;
      title: string;
      consoleName: string;
      imageIcon: string;
      maxPossible: number;
      numAwarded: number;
      numAwardedHardcore: number;
      highestAwardKind?: string;
      mostRecentAwardedDate?: string;
    }
  | null;
