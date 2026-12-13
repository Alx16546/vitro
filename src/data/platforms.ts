import steamLogo from "../assets/steam-logo.jpg";

export interface PlatformDef {
  id: string;
  name: string;
  short: string;
  libretroSystem: string | null;
  extensions: string[];
  raConsoleId: number | null;
  gradient: [string, string];
  glyph: string;
  icon?: string;
  retroarchCore?: string;
}

export const PLATFORMS: PlatformDef[] = [
  {
    id: "nes",
    name: "Nintendo Entertainment System",
    short: "NES",
    libretroSystem: "Nintendo - Nintendo Entertainment System",
    extensions: ["nes", "fds", "unf"],
    raConsoleId: 7,
    gradient: ["#d9383a", "#7a1622"],
    glyph: "8B",
    retroarchCore: "mesen",
  },
  {
    id: "snes",
    name: "Super Nintendo",
    short: "SNES",
    libretroSystem: "Nintendo - Super Nintendo Entertainment System",
    extensions: ["sfc", "smc"],
    raConsoleId: 3,
    gradient: ["#7b61ff", "#382c8f"],
    glyph: "16",
    retroarchCore: "snes9x",
  },
  {
    id: "n64",
    name: "Nintendo 64",
    short: "N64",
    libretroSystem: "Nintendo - Nintendo 64",
    extensions: ["n64", "z64", "v64"],
    raConsoleId: 2,
    gradient: ["#20b26b", "#0e5e46"],
    glyph: "64",
    retroarchCore: "mupen64plus_next",
  },
  {
    id: "gb",
    name: "Game Boy",
    short: "GB",
    libretroSystem: "Nintendo - Game Boy",
    extensions: ["gb"],
    raConsoleId: 4,
    gradient: ["#8aa64e", "#445a28"],
    glyph: "GB",
    retroarchCore: "gambatte",
  },
  {
    id: "gbc",
    name: "Game Boy Color",
    short: "GBC",
    libretroSystem: "Nintendo - Game Boy Color",
    extensions: ["gbc"],
    raConsoleId: 6,
    gradient: ["#3fb9d9", "#7b4397"],
    glyph: "GC",
    retroarchCore: "gambatte",
  },
  {
    id: "gba",
    name: "Game Boy Advance",
    short: "GBA",
    libretroSystem: "Nintendo - Game Boy Advance",
    extensions: ["gba"],
    raConsoleId: 5,
    gradient: ["#4b5ee4", "#272d85"],
    glyph: "GA",
    retroarchCore: "mgba",
  },
  {
    id: "nds",
    name: "Nintendo DS",
    short: "NDS",
    libretroSystem: "Nintendo - Nintendo DS",
    extensions: ["nds"],
    raConsoleId: 18,
    gradient: ["#4db8ff", "#1f6ca6"],
    glyph: "DS",
    retroarchCore: "melonds",
  },
  {
    id: "3ds",
    name: "Nintendo 3DS",
    short: "3DS",
    libretroSystem: "Nintendo - Nintendo 3DS",
    extensions: ["3ds", "cci", "cia"],
    raConsoleId: null,
    gradient: ["#ff4b6e", "#94183d"],
    glyph: "3D",
  },
  {
    id: "gc",
    name: "GameCube",
    short: "GC",
    libretroSystem: "Nintendo - GameCube",
    extensions: ["iso", "gcm", "rvz", "ciso"],
    raConsoleId: 16,
    gradient: ["#6852d6", "#31237a"],
    glyph: "CB",
  },
  {
    id: "wii",
    name: "Nintendo Wii",
    short: "Wii",
    libretroSystem: "Nintendo - Wii",
    extensions: ["wbfs", "rvz", "iso"],
    raConsoleId: 19,
    gradient: ["#4ecbf5", "#1c80b8"],
    glyph: "WI",
  },
  {
    id: "switch",
    name: "Hybrid Console",
    short: "NX",
    libretroSystem: null,
    extensions: ["nsp", "xci"],
    raConsoleId: null,
    gradient: ["#ff4040", "#00a6d6"],
    glyph: "NX",
  },
  {
    id: "genesis",
    name: "Sega Mega Drive / Genesis",
    short: "MD",
    libretroSystem: "Sega - Mega Drive - Genesis",
    extensions: ["md", "gen", "smd", "bin"],
    raConsoleId: 1,
    gradient: ["#2e53b8", "#111b47"],
    glyph: "MD",
    retroarchCore: "genesis_plus_gx",
  },
  {
    id: "sms",
    name: "Sega Master System",
    short: "SMS",
    libretroSystem: "Sega - Master System - Mark III",
    extensions: ["sms"],
    raConsoleId: 11,
    gradient: ["#e04646", "#2c3e80"],
    glyph: "MS",
    retroarchCore: "genesis_plus_gx",
  },
  {
    id: "saturn",
    name: "Sega Saturn",
    short: "SAT",
    libretroSystem: "Sega - Saturn",
    extensions: ["cue", "chd"],
    raConsoleId: 39,
    gradient: ["#3866c9", "#172b63"],
    glyph: "ST",
    retroarchCore: "mednafen_saturn",
  },
  {
    id: "dreamcast",
    name: "Sega Dreamcast",
    short: "DC",
    libretroSystem: "Sega - Dreamcast",
    extensions: ["gdi", "cdi", "chd"],
    raConsoleId: 40,
    gradient: ["#ff7838", "#b33512"],
    glyph: "DC",
    retroarchCore: "flycast",
  },
  {
    id: "psx",
    name: "PlayStation",
    short: "PS1",
    libretroSystem: "Sony - PlayStation",
    extensions: ["cue", "chd", "pbp", "m3u"],
    raConsoleId: 12,
    gradient: ["#4f7de8", "#1d3170"],
    glyph: "P1",
    retroarchCore: "swanstation",
  },
  {
    id: "ps2",
    name: "PlayStation 2",
    short: "PS2",
    libretroSystem: "Sony - PlayStation 2",
    extensions: ["iso", "chd"],
    raConsoleId: 21,
    gradient: ["#2c63d4", "#0b1a4d"],
    glyph: "P2",
  },
  {
    id: "psp",
    name: "PlayStation Portable",
    short: "PSP",
    libretroSystem: "Sony - PlayStation Portable",
    extensions: ["iso", "cso", "pbp"],
    raConsoleId: 41,
    gradient: ["#1ea3db", "#0d3b66"],
    glyph: "PP",
    retroarchCore: "ppsspp",
  },
  {
    id: "arcade",
    name: "Arcade / MAME",
    short: "ARC",
    libretroSystem: "MAME",
    extensions: ["zip"],
    raConsoleId: 27,
    gradient: ["#f59e0b", "#92400e"],
    glyph: "AC",
    retroarchCore: "fbneo",
  },
  {
    id: "steam",
    name: "Steam",
    short: "STM",
    libretroSystem: null,
    extensions: [],
    raConsoleId: null,
    gradient: ["#2a475e", "#101b29"],
    glyph: "ST",
    icon: steamLogo,
  },
  {
    id: "pc",
    name: "PC (.exe)",
    short: "PC",
    libretroSystem: null,
    extensions: [],
    raConsoleId: null,
    gradient: ["#00b4d8", "#0353a4"],
    glyph: "PC",
  },
];

export const PLATFORM_MAP: Record<string, PlatformDef> = Object.fromEntries(
  PLATFORMS.map((p) => [p.id, p]),
);

export const ROM_PLATFORMS = PLATFORMS.filter(
  (p) => p.id !== "steam" && p.id !== "pc",
);

export function getLibretroCoverUrl(
  platformId: string,
  rawName: string,
): string | null {
  const platform = PLATFORM_MAP[platformId];
  if (!platform?.libretroSystem) return null;
  const sanitized = rawName.replace(/[&*/:`<>?\\|"]/g, "_");
  return `https://thumbnails.libretro.com/${encodeURIComponent(
    platform.libretroSystem,
  )}/Named_Boxarts/${encodeURIComponent(sanitized)}.png`;
}

export interface EmulatorPreset {
  id: string;
  name: string;
  argsFor: (platformId: string) => string;
}

export const EMULATOR_PRESETS: EmulatorPreset[] = [
  {
    id: "retroarch",
    name: "RetroArch",
    argsFor: (platformId) => {
      const core = PLATFORM_MAP[platformId]?.retroarchCore ?? "core";
      return `-L "cores\\${core}_libretro.dll" "{rom}"`;
    },
  },
  {
    id: "dolphin",
    name: "Dolphin",
    argsFor: () => `-b -e "{rom}"`,
  },
  {
    id: "pcsx2",
    name: "PCSX2 / DuckStation",
    argsFor: () => `-batch "{rom}"`,
  },
  {
    id: "ppsspp",
    name: "PPSSPP / melonDS / Azahar / Ryujinx / Flycast",
    argsFor: () => `"{rom}"`,
  },
];
