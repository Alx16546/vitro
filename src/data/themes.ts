export interface VitroTheme {
  id: string;
  name: string;
  author: string;
  builtIn: boolean;
  vars: {
    "--bg-start": string;
    "--bg-mid": string;
    "--bg-end": string;
    "--accent": string;
    "--accent-2": string;
    "--accent-glow": string;
    "--glass-tint": string;
    "--glass-border": string;
    "--glass-caustic": string;
    "--glass-caustic-soft": string;
    "--glass-shadow": string;
    "--text-primary": string;
    "--text-muted": string;
    "--text-glow": string;
    "--ribbon-1": string;
    "--ribbon-2": string;
    "--sunbeam-tint": string;
    "--flat-card": string;
    "--flat-panel": string;
  };
}

export const THEMES: VitroTheme[] = [
  {
    id: "aero-sky",
    name: "Aero Sky",
    author: "Equipo Vitro",
    builtIn: true,
    vars: {
      "--bg-start": "#073b78",
      "--bg-mid": "#117cc9",
      "--bg-end": "#47c4f2",
      "--accent": "#28d7ff",
      "--accent-2": "#48f097",
      "--accent-glow": "rgba(40, 215, 255, 0.54)",
      "--glass-tint": "rgba(8, 42, 86, 0.28)",
      "--glass-border": "rgba(255, 255, 255, 0.52)",
      "--glass-caustic": "rgba(130, 234, 255, 0.42)",
      "--glass-caustic-soft": "rgba(18, 86, 150, 0.22)",
      "--glass-shadow": "rgba(3, 18, 42, 0.44)",
      "--text-primary": "#ffffff",
      "--text-muted": "rgba(232, 248, 255, 0.86)",
      "--text-glow": "rgba(135, 235, 255, 0.45)",
      "--ribbon-1": "rgba(165, 240, 255, 0.30)",
      "--ribbon-2": "rgba(95, 245, 210, 0.20)",
      "--sunbeam-tint": "rgba(195, 248, 255, 0.88)",
      "--flat-card": "#124c88",
      "--flat-panel": "#0b3564",
    },
  },
  {
    id: "eco-leaf",
    name: "Eco Leaf",
    author: "Equipo Vitro",
    builtIn: true,
    vars: {
      "--bg-start": "#053324",
      "--bg-mid": "#0d6e4a",
      "--bg-end": "#38b873",
      "--accent": "#4ef293",
      "--accent-2": "#3fe3ff",
      "--accent-glow": "rgba(78, 242, 147, 0.48)",
      "--glass-tint": "rgba(6, 46, 30, 0.30)",
      "--glass-border": "rgba(220, 255, 236, 0.48)",
      "--glass-caustic": "rgba(125, 250, 185, 0.38)",
      "--glass-caustic-soft": "rgba(12, 84, 54, 0.22)",
      "--glass-shadow": "rgba(2, 24, 16, 0.46)",
      "--text-primary": "#ffffff",
      "--text-muted": "rgba(228, 255, 240, 0.86)",
      "--text-glow": "rgba(135, 255, 190, 0.42)",
      "--ribbon-1": "rgba(165, 255, 200, 0.28)",
      "--ribbon-2": "rgba(95, 235, 245, 0.18)",
      "--sunbeam-tint": "rgba(185, 255, 218, 0.86)",
      "--flat-card": "#135841",
      "--flat-panel": "#0a3a2b",
    },
  },
  {
    id: "aqua-lagoon",
    name: "Aqua Lagoon",
    author: "AquaStudio",
    builtIn: false,
    vars: {
      "--bg-start": "#032645",
      "--bg-mid": "#006d8c",
      "--bg-end": "#27c9be",
      "--accent": "#2ef2e2",
      "--accent-2": "#78c8ff",
      "--accent-glow": "rgba(46, 242, 226, 0.5)",
      "--glass-tint": "rgba(4, 38, 62, 0.30)",
      "--glass-border": "rgba(210, 255, 250, 0.5)",
      "--glass-caustic": "rgba(110, 248, 238, 0.40)",
      "--glass-caustic-soft": "rgba(8, 86, 108, 0.22)",
      "--glass-shadow": "rgba(2, 20, 38, 0.48)",
      "--text-primary": "#ffffff",
      "--text-muted": "rgba(220, 252, 255, 0.86)",
      "--text-glow": "rgba(135, 252, 244, 0.45)",
      "--ribbon-1": "rgba(150, 255, 245, 0.28)",
      "--ribbon-2": "rgba(105, 195, 255, 0.20)",
      "--sunbeam-tint": "rgba(175, 255, 248, 0.86)",
      "--flat-card": "#0b5478",
      "--flat-panel": "#06334d",
    },
  },
  {
    id: "aurora-night",
    name: "Aurora Night",
    author: "Equipo Vitro",
    builtIn: false,
    vars: {
      "--bg-start": "#070d1f",
      "--bg-mid": "#132c59",
      "--bg-end": "#159982",
      "--accent": "#3ef7c9",
      "--accent-2": "#8a9aff",
      "--accent-glow": "rgba(62, 247, 201, 0.48)",
      "--glass-tint": "rgba(14, 30, 62, 0.38)",
      "--glass-border": "rgba(175, 240, 255, 0.42)",
      "--glass-caustic": "rgba(88, 245, 205, 0.38)",
      "--glass-caustic-soft": "rgba(24, 58, 108, 0.24)",
      "--glass-shadow": "rgba(2, 6, 18, 0.60)",
      "--text-primary": "#f5fbff",
      "--text-muted": "rgba(210, 232, 255, 0.84)",
      "--text-glow": "rgba(110, 255, 218, 0.40)",
      "--ribbon-1": "rgba(95, 255, 210, 0.24)",
      "--ribbon-2": "rgba(145, 160, 255, 0.22)",
      "--sunbeam-tint": "rgba(140, 255, 225, 0.82)",
      "--flat-card": "#162a4d",
      "--flat-panel": "#0d1a33",
    },
  },
  {
    id: "sakura-glass",
    name: "Sakura Glass",
    author: "MomoAero",
    builtIn: false,
    vars: {
      "--bg-start": "#43103b",
      "--bg-mid": "#9e2c68",
      "--bg-end": "#db7aad",
      "--accent": "#ff8ec9",
      "--accent-2": "#80e5ff",
      "--accent-glow": "rgba(255, 142, 201, 0.50)",
      "--glass-tint": "rgba(62, 12, 46, 0.32)",
      "--glass-border": "rgba(255, 225, 242, 0.5)",
      "--glass-caustic": "rgba(255, 175, 218, 0.40)",
      "--glass-caustic-soft": "rgba(124, 32, 82, 0.24)",
      "--glass-shadow": "rgba(38, 6, 30, 0.48)",
      "--text-primary": "#ffffff",
      "--text-muted": "rgba(255, 235, 246, 0.88)",
      "--text-glow": "rgba(255, 185, 222, 0.44)",
      "--ribbon-1": "rgba(255, 198, 228, 0.28)",
      "--ribbon-2": "rgba(165, 230, 255, 0.18)",
      "--sunbeam-tint": "rgba(255, 210, 234, 0.86)",
      "--flat-card": "#7a2c64",
      "--flat-panel": "#4f1a41",
    },
  },
];

export const THEME_MAP: Record<string, VitroTheme> = Object.fromEntries(
  THEMES.map((t) => [t.id, t]),
);
