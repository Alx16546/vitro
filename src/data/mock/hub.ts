export type HubCategory = "theme" | "asset" | "music";
export type VerifiedBadge = "vitro" | "creator" | null;

export interface HubItem {
  id: string;
  category: HubCategory;
  title: string;
  author: string;
  badge: VerifiedBadge;
  descriptionEs: string;
  descriptionEn: string;
  previewGradient: [string, string];
  themeId?: string;
}

export const INITIAL_HUB_ITEMS: HubItem[] = [
  {
    id: "hub-theme-aqua-lagoon",
    category: "theme",
    title: "Aqua Lagoon",
    author: "Equipo Vitro",
    badge: "vitro",
    descriptionEs: "Tema Frutiger Aero con tonos turquesa profundos y burbujas luminosas.",
    descriptionEn: "Frutiger Aero theme with deep turquoise tones and luminous bubbles.",
    previewGradient: ["#0088aa", "#66f7e8"],
    themeId: "aqua-lagoon",
  },
  {
    id: "hub-theme-aurora-night",
    category: "theme",
    title: "Aurora Night",
    author: "Equipo Vitro",
    badge: "vitro",
    descriptionEs: "Tema nocturno oficial con destellos esmeralda e índigo suave.",
    descriptionEn: "Official night theme with emerald glows and soft indigo.",
    previewGradient: ["#1c3b6f", "#1fc8a9"],
    themeId: "aurora-night",
  },
  {
    id: "hub-theme-sakura-glass",
    category: "theme",
    title: "Sakura Glass",
    author: "Equipo Vitro",
    badge: "vitro",
    descriptionEs: "Acabado cristal rosado con reflejos suaves y ondas primaverales.",
    descriptionEn: "Pink glass finish with soft specular reflections and spring waves.",
    previewGradient: ["#c94b8c", "#ffd1e8"],
    themeId: "sakura-glass",
  },
];
