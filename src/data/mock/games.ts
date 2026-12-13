import type { Game } from "../../types";
import { PLATFORM_MAP } from "../platforms";

function makeSvgCover(title: string, platformId: string): string {
  const p = PLATFORM_MAP[platformId];
  const c1 = p?.gradient[0] ?? "#1b9ce5";
  const c2 = p?.gradient[1] ?? "#0c4f8a";
  const short = p?.short ?? platformId.toUpperCase();
  const safeTitle = title
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  const words = safeTitle.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    if ((line + " " + w).trim().length > 16) {
      if (line) lines.push(line);
      line = w;
    } else {
      line = (line + " " + w).trim();
    }
  }
  if (line) lines.push(line);
  const titleSvg = lines
    .slice(0, 4)
    .map(
      (ln, idx) =>
        `<text x="150" y="${215 + idx * 30}" text-anchor="middle" font-family="Segoe UI, sans-serif" font-weight="700" font-size="22" fill="#ffffff">${ln}</text>`,
    )
    .join("");

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 420">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${c1}"/>
        <stop offset="100%" stop-color="${c2}"/>
      </linearGradient>
      <linearGradient id="shine" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="0.48"/>
        <stop offset="50%" stop-color="#ffffff" stop-opacity="0.06"/>
        <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
      </linearGradient>
    </defs>
    <rect width="300" height="420" rx="18" fill="url(#g)"/>
    <ellipse cx="150" cy="80" rx="180" ry="95" fill="url(#shine)"/>
    <circle cx="240" cy="340" r="55" fill="#ffffff" fill-opacity="0.09"/>
    <circle cx="52" cy="295" r="28" fill="#ffffff" fill-opacity="0.11"/>
    <rect x="20" y="20" width="70" height="30" rx="15" fill="#ffffff" fill-opacity="0.24"/>
    <text x="55" y="40" text-anchor="middle" font-family="Segoe UI, sans-serif" font-weight="800" font-size="14" fill="#ffffff">${short}</text>
    ${titleSvg}
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const now = Date.now();
const day = 86400_000;

interface SeedItem {
  id: string;
  title: string;
  platformId: string;
  source: "steam" | "rom" | "exe";
  favorite?: boolean;
  lastPlayedDaysAgo?: number;
  playtimeSec?: number;
}

const SEEDS: SeedItem[] = [
  { id: "steam:620", title: "Portal 2", platformId: "steam", source: "steam", favorite: true, lastPlayedDaysAgo: 1, playtimeSec: 18400 },
  { id: "steam:413150", title: "Stardew Valley", platformId: "steam", source: "steam", favorite: true, lastPlayedDaysAgo: 2, playtimeSec: 42300 },
  { id: "steam:367520", title: "Hollow Knight", platformId: "steam", source: "steam", favorite: true, lastPlayedDaysAgo: 6, playtimeSec: 31200 },
  { id: "steam:504230", title: "Celeste", platformId: "steam", source: "steam", lastPlayedDaysAgo: 40, playtimeSec: 9600 },
  { id: "steam:1145360", title: "Hades", platformId: "steam", source: "steam", lastPlayedDaysAgo: 4, playtimeSec: 25400 },
  { id: "steam:250900", title: "The Binding of Isaac", platformId: "steam", source: "steam", lastPlayedDaysAgo: 55, playtimeSec: 14100 },
  { id: "rom:snes-1", title: "Super Metroid", platformId: "snes", source: "rom", favorite: true, lastPlayedDaysAgo: 1, playtimeSec: 12900 },
  { id: "rom:snes-2", title: "Chrono Trigger", platformId: "snes", source: "rom", favorite: true, lastPlayedDaysAgo: 3, playtimeSec: 21500 },
  { id: "rom:snes-3", title: "Super Mario World", platformId: "snes", source: "rom", lastPlayedDaysAgo: 45, playtimeSec: 7200 },
  { id: "rom:snes-4", title: "The Legend of Zelda: A Link to the Past", platformId: "snes", source: "rom", playtimeSec: 0 },
  { id: "rom:gba-1", title: "Metroid Fusion", platformId: "gba", source: "rom", favorite: true, lastPlayedDaysAgo: 5, playtimeSec: 10800 },
  { id: "rom:gba-2", title: "Golden Sun", platformId: "gba", source: "rom", lastPlayedDaysAgo: 62, playtimeSec: 8400 },
  { id: "rom:gba-3", title: "Mario & Luigi: Superstar Saga", platformId: "gba", source: "rom", playtimeSec: 0 },
  { id: "rom:n64-1", title: "Super Mario 64", platformId: "n64", source: "rom", favorite: true, lastPlayedDaysAgo: 7, playtimeSec: 16200 },
  { id: "rom:n64-2", title: "The Legend of Zelda: Ocarina of Time", platformId: "n64", source: "rom", lastPlayedDaysAgo: 90, playtimeSec: 29400 },
  { id: "rom:n64-3", title: "Paper Mario", platformId: "n64", source: "rom", playtimeSec: 0 },
  { id: "rom:nds-1", title: "Mario Kart DS", platformId: "nds", source: "rom", favorite: true, lastPlayedDaysAgo: 2, playtimeSec: 15100 },
  { id: "rom:nds-2", title: "Pokemon Platinum", platformId: "nds", source: "rom", lastPlayedDaysAgo: 35, playtimeSec: 36400 },
  { id: "rom:nds-3", title: "Castlevania: Order of Ecclesia", platformId: "nds", source: "rom", playtimeSec: 0 },
  { id: "rom:gc-1", title: "Super Mario Sunshine", platformId: "gc", source: "rom", favorite: true, lastPlayedDaysAgo: 4, playtimeSec: 19800 },
  { id: "rom:gc-2", title: "Metroid Prime", platformId: "gc", source: "rom", lastPlayedDaysAgo: 50, playtimeSec: 14700 },
  { id: "rom:gc-3", title: "F-Zero GX", platformId: "gc", source: "rom", playtimeSec: 0 },
  { id: "rom:psx-1", title: "Castlevania: Symphony of the Night", platformId: "psx", source: "rom", favorite: true, lastPlayedDaysAgo: 3, playtimeSec: 22100 },
  { id: "rom:psx-2", title: "Metal Gear Solid", platformId: "psx", source: "rom", lastPlayedDaysAgo: 48, playtimeSec: 11300 },
  { id: "rom:psp-1", title: "Ridge Racer", platformId: "psp", source: "rom", lastPlayedDaysAgo: 8, playtimeSec: 6800 },
  { id: "rom:psp-2", title: "Patapon 2", platformId: "psp", source: "rom", playtimeSec: 0 },
  { id: "rom:dc-1", title: "Jet Set Radio", platformId: "dreamcast", source: "rom", lastPlayedDaysAgo: 38, playtimeSec: 5400 },
  { id: "rom:ps2-1", title: "Shadow of the Colossus", platformId: "ps2", source: "rom", favorite: true, lastPlayedDaysAgo: 10, playtimeSec: 13200 },
  { id: "rom:nes-1", title: "Super Mario Bros. 3", platformId: "nes", source: "rom", playtimeSec: 0 },
  { id: "exe:pc-1", title: "AM2R", platformId: "pc", source: "exe", favorite: true, lastPlayedDaysAgo: 12, playtimeSec: 9300 },
];

export const MOCK_GAMES: Game[] = SEEDS.map((s, idx) => ({
  id: s.id,
  title: s.title,
  rawName: `${s.title} (USA)`,
  platformId: s.platformId,
  source: s.source,
  path:
    s.source === "steam"
      ? `C:\\Program Files (x86)\\Steam\\steamapps\\common\\${s.title}`
      : `C:\\Games\\${s.platformId}\\${s.title}`,
  steamAppId: s.source === "steam" ? s.id.replace("steam:", "") : undefined,
  coverUrl: makeSvgCover(s.title, s.platformId),
  favorite: Boolean(s.favorite),
  lastPlayed: s.lastPlayedDaysAgo
    ? now - s.lastPlayedDaysAgo * day
    : undefined,
  playtimeSec: s.playtimeSec ?? 0,
  addedAt: now - (30 - idx) * day,
  collections: [],
  media: {
    screenshots: [],
    art: [],
    youtube: [],
  },
}));
