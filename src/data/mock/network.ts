export interface MockFriend {
  id: string;
  name: string;
  avatarColor: string;
  initials: string;
  status: "online" | "ingame" | "offline";
  game?: string;
}

export interface ChatMessage {
  id: string;
  friendId: string;
  sender: "me" | "friend";
  text?: string;
  drawingDataUrl?: string;
  timestamp: number;
}

export interface NetworkIntegration {
  id: string;
  name: string;
  descEs: string;
  descEn: string;
  accent: string;
  status: "connected" | "preview";
}

export const MOCK_FRIENDS: MockFriend[] = [
  {
    id: "f1",
    name: "SoraAero",
    avatarColor: "#28d7ff",
    initials: "SA",
    status: "ingame",
    game: "Mario Kart DS",
  },
  {
    id: "f2",
    name: "LuciaWave",
    avatarColor: "#48f097",
    initials: "LW",
    status: "online",
  },
  {
    id: "f3",
    name: "KaitoXMB",
    avatarColor: "#8b7bff",
    initials: "KX",
    status: "ingame",
    game: "Super Metroid",
  },
  {
    id: "f4",
    name: "MomoGlass",
    avatarColor: "#ff7eb6",
    initials: "MG",
    status: "offline",
  },
];

export const INITIAL_CHAT_MESSAGES: ChatMessage[] = [
  {
    id: "m1",
    friendId: "f1",
    sender: "friend",
    text: "¡Listo para unas carreras en Mario Kart DS por Netplay!",
    timestamp: Date.now() - 1000 * 60 * 14,
  },
  {
    id: "m2",
    friendId: "f2",
    sender: "friend",
    text: "Acabo de probar el tema Eco Leaf, el acabado cristal queda genial.",
    timestamp: Date.now() - 1000 * 60 * 42,
  },
];

export const CANNED_REPLIES_ES = [
  "¡Genial! Ahora me conecto al lobby.",
  "¡Qué buen dibujo! Me encanta el estilo Pictoverse.",
  "Dame 2 minutos que termino este nivel.",
  "¡Recibido! Invitación lista.",
];

export const CANNED_REPLIES_EN = [
  "Awesome! Joining the lobby right now.",
  "Nice drawing! Love the Pictoverse vibe.",
  "Give me 2 mins to finish this stage.",
  "Got it! Ready when you are.",
];

export const INTEGRATIONS: NetworkIntegration[] = [
  {
    id: "pictoverse",
    name: "Pictoverse",
    descEs: "Comunidad de dibujos y mensajes inspirada en consolas portátiles.",
    descEn: "Drawing & community feed inspired by classic handheld consoles.",
    accent: "#42d9ff",
    status: "preview",
  },
  {
    id: "pretendo",
    name: "Pretendo",
    descEs: "Servicios en línea comunitarios y listas de amigos retro.",
    descEn: "Community-run online services & retro friends list.",
    accent: "#9a6bff",
    status: "preview",
  },
  {
    id: "ra",
    name: "RetroAchievements",
    descEs: "Logros hardcore, perfiles y actividad en tiempo real.",
    descEn: "Hardcore achievements, profiles & live activity.",
    accent: "#fbbf24",
    status: "connected",
  },
];
