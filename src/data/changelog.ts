export interface ChangelogEntry {
  version: string;
  date: string;
  titleEs: string;
  titleEn: string;
  highlightsEs: string[];
  highlightsEn: string[];
}

export const CHANGELOG: ChangelogEntry[] = [
  {
    version: "1.1.0",
    date: "2026-12-27",
    titleEs: "Vitro 1.1 — Corrección de errores",
    titleEn: "Vitro 1.1 — Bug Fixes",
    highlightsEs: [
      "Estabilidad reforzada en Electron y Tauri: bloqueo real de instancia única, manejo seguro de errores al lanzar juegos, escrituras atómicas de configuración/caché y validación de URLs y Steam AppID.",
      "Corrección de hash UTF-8 para rutas con acentos/caracteres internacionales y preservación de notas y títulos personalizados al reescanear la biblioteca.",
      "Eliminación de diálogos window.prompt en colecciones y adición de juegos (ahora con edición inline y modales nativos de Vitro).",
      "Mejoras de navegación por teclado/mando: cierre limpio de modales con Esc, bloqueo de atajos detrás de ventanas abiertas, respeto a movimiento reducido y scroll automático en Búsqueda rápida.",
      "Correcciones en reproductor de música, RetroAchievements, colecciones fijadas, detector de franquicias, lector RSS/Atom, silencio global independiente y carga garantizada de carátulas."
    ],
    highlightsEn: [
      "Hardened Electron and Tauri backends: true single-instance lock, safe spawn error handling, atomic config/cache writes, and URL/Steam AppID validation.",
      "Fixed UTF-8 hashing for paths with accents/international characters and preserved personal notes and custom titles during library rescans.",
      "Removed window.prompt dialogs for collection renaming and adding games in favor of inline inputs and native Vitro modals.",
      "Improved keyboard/gamepad navigation: clean Esc modal dismissal, modal shortcut blocking, reduced-motion awareness, and Quick Search auto-scroll.",
      "Fixed music player state sync, RetroAchievements stale fetches, pinned collection links, franchise detection, RSS/Atom parsing, independent global mute, and cached cover visibility."
    ]
  },
  {
    version: "1.0.0",
    date: "2026-12-11",
    titleEs: "Vitro 1.0 — Lanzamiento oficial",
    titleEn: "Vitro 1.0 — Official Launch",
    highlightsEs: [
      "Transiciones direccionales tipo XMB entre secciones con respeto global a movimiento reducido.",
      "Transición de lanzamiento cinematográfica con anillos de cristal y notificaciones Toast animadas.",
      "Carga suave de carátulas con efecto shimmer vítreo y barra universal desplegable fluida.",
      "Fondo animado optimizado sin asignaciones por frame y carga diferida de secciones para un inicio más rápido.",
      "Bloqueo de instancia única y arranque limpio sin parpadeos en Windows."
    ],
    highlightsEn: [
      "Directional XMB-style section transitions with global reduced-motion support.",
      "Cinematic game launch transition with crystal ripple rings and animated Toast notifications.",
      "Smooth game cover loading with glass shimmer and fluid Universal Bar label transitions.",
      "Zero-allocation animated backdrop and lazy-loaded sections for faster startup.",
      "Single-instance lock and flicker-free window startup on Windows."
    ]
  },
  {
    version: "0.1.0",
    date: "2026-12-06",
    titleEs: "Lanzamiento inicial de Vitro — Frutiger Aero Edition",
    titleEn: "Vitro Initial Release — Frutiger Aero Edition",
    highlightsEs: [
      "Shell completo con estilos Vitro Glass y Flat UI, 100% gratis sin funciones bloqueadas.",
      "Barra Universal activada con gatillos L/R (o Q/E) y Menú de Pausa con Start/Esc.",
      "Home con 5 paneles personalizables y widgets (accesos directos, decoraciones, recientes, aleatorio de favoritos, olvidados y colecciones).",
      "Escaneo automático de juegos de Steam, ROMs por plataforma con carátulas de Libretro y ejecutables PC (.exe).",
      "Integración real con RetroAchievements (tarjetas 2x2, lista, filtros y borde dorado en modo Hardcore).",
      "Reproductor multimedia local (MP3/WAV en segundo plano, fotos y vídeos) y stack multimedia por juego.",
      "Vitro Network y Hub Comunitario en vista previa junto con lector real de feeds RSS."
    ],
    highlightsEn: [
      "Full shell with Vitro Glass and Flat UI styles, 100% free with zero paywalled features.",
      "Universal Bar triggered with L/R bumpers (or Q/E) and Pause Menu on Start/Esc.",
      "Home with 5 customizable panels and widgets (shortcuts, decorations, recent, random favorite, untouched, and collections).",
      "Automatic scanning for Steam games, platform ROMs with Libretro boxart, and standalone PC executables (.exe).",
      "Live RetroAchievements integration (2x2 cards, list view, filters, and Hardcore mastery gold border).",
      "Local media player (background MP3/WAV, photos, and videos) plus per-game media stack.",
      "Vitro Network and Community Hub previews alongside a live RSS feed reader."
    ]
  }
];
