import { memo, useId } from "react";
import { useConfigStore } from "../stores/configStore";

export type LiquidIconName =
  | "home"
  | "library"
  | "achievements"
  | "media"
  | "network"
  | "hub"
  | "news"
  | "settings"
  | "bell"
  | "recent"
  | "random"
  | "untouched"
  | "collection"
  | "photos"
  | "videos"
  | "spark";

interface LiquidIconProps {
  name: LiquidIconName;
  size?: number;
  active?: boolean;
}

interface ThemeIconPalette {
  top: string;
  mid: string;
  bot: string;
  rim1: string;
  rim2: string;
  innerGlow: string;
  flat: string;
}

const THEME_PALETTES: Record<string, ThemeIconPalette> = {
  "aero-sky": {
    top: "#8cf0ff",
    mid: "#1b9ce5",
    bot: "#074285",
    rim1: "#ffffff",
    rim2: "#5ce4ff",
    innerGlow: "rgba(185, 248, 255, 0.72)",
    flat: "#117cc9",
  },
  "eco-leaf": {
    top: "#a8ffcb",
    mid: "#19a86c",
    bot: "#06442f",
    rim1: "#ffffff",
    rim2: "#63f5a5",
    innerGlow: "rgba(185, 255, 215, 0.68)",
    flat: "#0d6e4a",
  },
  "aqua-lagoon": {
    top: "#94fff4",
    mid: "#0098b5",
    bot: "#033457",
    rim1: "#ffffff",
    rim2: "#3ef7e8",
    innerGlow: "rgba(170, 255, 246, 0.72)",
    flat: "#006d8c",
  },
  "aurora-night": {
    top: "#55f7d0",
    mid: "#1a3c78",
    bot: "#080f26",
    rim1: "#8effe4",
    rim2: "#9b9cff",
    innerGlow: "rgba(120, 255, 222, 0.65)",
    flat: "#132c59",
  },
  "sakura-glass": {
    top: "#ffd4eb",
    mid: "#d64d94",
    bot: "#581349",
    rim1: "#ffffff",
    rim2: "#ff9ed4",
    innerGlow: "rgba(255, 214, 238, 0.72)",
    flat: "#9e2c68",
  },
};

function renderGlyph(name: LiquidIconName, glyphFill: string) {
  switch (name) {
    case "home":
      return (
        <path
          d="M11 21.5 L20 13.5 L29 21.5 V28.5 C29 29.6 28.1 30.5 27 30.5 H23 V24.5 H17 V30.5 H13 C11.9 30.5 11 29.6 11 28.5 Z"
          fill={glyphFill}
        />
      );
    case "library":
      return (
        <path
          d="M12.5 18.5 C12.5 16.5 14.1 15 16.1 15 H23.9 C25.9 15 27.5 16.5 27.5 18.5 L29.2 25.5 C29.6 27.5 28 29.2 26 28.7 L23.5 27.2 H16.5 L14 28.7 C12 29.2 10.4 27.5 10.8 25.5 Z M15 20.5 H18.5 M16.75 18.75 V22.25 M23.5 19.5 A1.1 1.1 0 1 0 23.5 21.7 A1.1 1.1 0 1 0 23.5 19.5 M25.5 21.8 A1.1 1.1 0 1 0 25.5 24 A1.1 1.1 0 1 0 25.5 21.8"
          fill="none"
          stroke={glyphFill}
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );
    case "achievements":
      return (
        <path
          d="M15 13 H25 V19.5 C25 22.3 22.8 24.5 20 24.5 C17.2 24.5 15 22.3 15 19.5 Z M15 15 H11.8 C11.8 18.5 13.2 20.2 15 20.5 M25 15 H28.2 C28.2 18.5 26.8 20.2 25 20.5 M20 24.5 V28 M15.5 29.5 H24.5"
          fill="none"
          stroke={glyphFill}
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );
    case "media":
      return (
        <path
          d="M16.5 26.5 V15.2 L26.5 13.2 V24.5 M16.5 19.2 L26.5 17.2 M14 29 A2.6 2.6 0 1 0 14 23.8 A2.6 2.6 0 1 0 14 29 Z M24 27 A2.6 2.6 0 1 0 24 21.8 A2.6 2.6 0 1 0 24 27 Z"
          fill="none"
          stroke={glyphFill}
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );
    case "network":
      return (
        <g
          fill="none"
          stroke={glyphFill}
          strokeWidth="1.9"
          strokeLinecap="round"
        >
          <circle cx="20" cy="20" r="8.2" />
          <ellipse cx="20" cy="20" rx="3.8" ry="8.2" />
          <path d="M12.2 17.5 H27.8 M12.2 22.5 H27.8" />
        </g>
      );
    case "hub":
      return (
        <path
          d="M20 11 L22.3 17.7 L29 20 L22.3 22.3 L20 29 L17.7 22.3 L11 20 L17.7 17.7 Z M27.5 12.5 L28.4 14.8 L30.7 15.7 L28.4 16.6 L27.5 18.9 L26.6 16.6 L24.3 15.7 L26.6 14.8 Z"
          fill={glyphFill}
        />
      );
    case "news":
      return (
        <path
          d="M12.5 13.5 H25.5 V26.5 C25.5 27.6 24.6 28.5 23.5 28.5 H14.5 C13.4 28.5 12.5 27.6 12.5 26.5 Z M25.5 17.5 H28.2 V26.2 C28.2 27.5 27.2 28.5 25.9 28.5 H24.2 M15.5 17.5 H22.5 M15.5 21 H22.5 M15.5 24.5 H20"
          fill="none"
          stroke={glyphFill}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );
    case "settings":
      return (
        <g fill="none" stroke={glyphFill} strokeWidth="2" strokeLinecap="round">
          <circle cx="20" cy="20" r="3.6" />
          <path d="M20 11.8 V14.2 M20 25.8 V28.2 M11.8 20 H14.2 M25.8 20 H28.2 M14.2 14.2 L15.9 15.9 M24.1 24.1 L25.8 25.8 M25.8 14.2 L24.1 15.9 M15.9 24.1 L14.2 25.8" />
        </g>
      );
    case "bell":
      return (
        <path
          d="M20 12 C16.6 12 14.5 14.4 14.5 17.8 V22 L12.5 25 H27.5 L25.5 22 V17.8 C25.5 14.4 23.4 12 20 12 Z M17.8 26.8 C18.3 28 19.1 28.6 20 28.6 C20.9 28.6 21.7 28 22.2 26.8"
          fill="none"
          stroke={glyphFill}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );
    case "recent":
      return (
        <g fill="none" stroke={glyphFill} strokeWidth="2.1" strokeLinecap="round">
          <circle cx="20" cy="20" r="7.8" />
          <path d="M20 15.5 V20.3 L23.5 22.4" />
        </g>
      );
    case "random":
      return (
        <g fill={glyphFill}>
          <rect
            x="12.5"
            y="12.5"
            width="15"
            height="15"
            rx="4"
            fill="none"
            stroke={glyphFill}
            strokeWidth="2"
          />
          <circle cx="16.5" cy="16.5" r="1.4" />
          <circle cx="20" cy="20" r="1.4" />
          <circle cx="23.5" cy="23.5" r="1.4" />
          <circle cx="23.5" cy="16.5" r="1.4" />
          <circle cx="16.5" cy="23.5" r="1.4" />
        </g>
      );
    case "untouched":
      return (
        <path
          d="M14 12.5 H26 M14 27.5 H26 M15.5 12.5 C15.5 17 20 19 20 20 C20 21 15.5 23 15.5 27.5 M24.5 12.5 C24.5 17 20 19 20 20 C20 21 24.5 23 24.5 27.5"
          fill="none"
          stroke={glyphFill}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );
    case "collection":
      return (
        <path
          d="M11.8 14.8 H18 L20 17.2 H28.2 V26.8 C28.2 27.6 27.5 28.2 26.7 28.2 H13.3 C12.5 28.2 11.8 27.6 11.8 26.8 Z"
          fill="none"
          stroke={glyphFill}
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
      );
    case "photos":
      return (
        <g fill="none" stroke={glyphFill} strokeWidth="2" strokeLinejoin="round">
          <rect x="12" y="13.5" width="16" height="13" rx="2.5" />
          <circle cx="16.5" cy="18" r="1.5" fill={glyphFill} />
          <path d="M13.5 25 L18.5 20.5 L21.8 23.2 L24.5 20.8 L27 25" />
        </g>
      );
    case "videos":
      return (
        <g fill="none" stroke={glyphFill} strokeWidth="2" strokeLinejoin="round">
          <rect x="11.8" y="13.8" width="16.4" height="12.4" rx="2.8" />
          <path d="M18 17.4 L23.4 20 L18 22.6 Z" fill={glyphFill} />
        </g>
      );
    case "spark":
      return (
        <path
          d="M20 11.5 L22.5 17.5 L28.5 20 L22.5 22.5 L20 28.5 L17.5 22.5 L11.5 20 L17.5 17.5 Z"
          fill={glyphFill}
        />
      );
  }
}

export const LiquidIcon = memo(function LiquidIcon({
  name,
  size = 22,
  active = false,
}: LiquidIconProps) {
  const uid = useId().replace(/:/g, "");
  const themeId = useConfigStore((s) => s.config.themeId);
  const uiStyle = useConfigStore((s) => s.config.uiStyle);

  const palette = THEME_PALETTES[themeId] ?? THEME_PALETTES["aero-sky"];

  // Unique capsule silhouette per theme
  const renderShellPath = () => {
    if (themeId === "eco-leaf") {
      // Organic leaf-curved capsule
      return "M3 16 C3 6.8 9.2 3 19.5 3 H33 C35.5 3 37 4.5 37 7 V20.5 C37 30.8 30.8 37 20.5 37 H7 C4.5 37 3 35.5 3 33 Z";
    }
    if (themeId === "aqua-lagoon") {
      // Rounded ocean pearl
      return "M20 2.5 C30.2 2.5 37.5 9.8 37.5 20 C37.5 30.2 30.2 37.5 20 37.5 C9.8 37.5 2.5 30.2 2.5 20 C2.5 9.8 9.8 2.5 20 2.5 Z";
    }
    if (themeId === "aurora-night") {
      // Chamfered aurora crystal
      return "M13 3 H27 C32.5 3 37 7.5 37 13 V27 C37 32.5 32.5 37 27 37 H13 C7.5 37 3 32.5 3 27 V13 C3 7.5 7.5 3 13 3 Z";
    }
    if (themeId === "sakura-glass") {
      // Soft squircle petal crystal
      return "M20 3 C31.5 3 37 8.5 37 20 C37 31.5 31.5 37 20 37 C8.5 37 3 31.5 3 20 C3 8.5 8.5 3 20 3 Z";
    }
    // aero-sky: classic Frutiger Aero glossy bubble pill
    return "M12 3 H28 C33 3 37 7 37 12 V28 C37 33 33 37 28 37 H12 C7 37 3 33 3 28 V12 C3 7 7 3 12 3 Z";
  };

  const shellPath = renderShellPath();

  if (uiStyle === "flat") {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        style={{ display: "block", flexShrink: 0 }}
        aria-hidden="true"
      >
        <path
          d={shellPath}
          fill={palette.flat}
          stroke={active ? "#ffffff" : "rgba(255,255,255,0.38)"}
          strokeWidth={active ? 2 : 1.4}
        />
        {renderGlyph(name, "#ffffff")}
      </svg>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      style={{ display: "block", flexShrink: 0 }}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`bg-${uid}`} x1="15%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stopColor={palette.top} stopOpacity={active ? 0.96 : 0.84} />
          <stop offset="48%" stopColor={palette.mid} stopOpacity={0.92} />
          <stop offset="100%" stopColor={palette.bot} stopOpacity={0.98} />
        </linearGradient>

        <linearGradient id={`rim-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={palette.rim1} stopOpacity="0.95" />
          <stop offset="50%" stopColor={palette.rim2} stopOpacity="0.55" />
          <stop offset="100%" stopColor={palette.rim1} stopOpacity="0.88" />
        </linearGradient>

        <linearGradient id={`dome-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.72" />
          <stop offset="55%" stopColor="#ffffff" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>

        <linearGradient id={`glyph-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor={palette.top} />
        </linearGradient>

        <clipPath id={`clip-${uid}`}>
          <path d={shellPath} />
        </clipPath>
      </defs>

      {/* Main refractive glass capsule */}
      <path
        d={shellPath}
        fill={`url(#bg-${uid})`}
        stroke={`url(#rim-${uid})`}
        strokeWidth={active ? 1.9 : 1.35}
      />

      {/* Clipped inner liquid highlights & theme-unique motif */}
      <g clipPath={`url(#clip-${uid})`}>
        {/* Upper glass dome reflection */}
        <ellipse cx="20" cy="9.5" rx="15" ry="8.5" fill={`url(#dome-${uid})`} />

        {/* Lower caustic bounce */}
        <ellipse
          cx="20"
          cy="35.5"
          rx="12"
          ry="4.5"
          fill={palette.innerGlow}
          opacity="0.48"
        />

        {/* Theme-specific specular detail */}
        {themeId === "aero-sky" && (
          <circle cx="30.5" cy="9.5" r="2.2" fill="#ffffff" opacity="0.55" />
        )}
        {themeId === "eco-leaf" && (
          <path
            d="M8 31 Q19 25 32 10"
            fill="none"
            stroke="rgba(220,255,235,0.34)"
            strokeWidth="1.4"
          />
        )}
        {themeId === "aqua-lagoon" && (
          <path
            d="M2 27 Q11 23 20 27 T38 27"
            fill="none"
            stroke="rgba(205,255,250,0.42)"
            strokeWidth="1.5"
          />
        )}
        {themeId === "aurora-night" && (
          <>
            <path
              d="M3 16 Q18 7 37 13"
              fill="none"
              stroke="rgba(110,255,220,0.42)"
              strokeWidth="1.6"
            />
            <circle cx="31" cy="8.5" r="1.3" fill="#ffffff" opacity="0.85" />
            <circle cx="27" cy="11.5" r="0.9" fill="#9b9cff" opacity="0.9" />
          </>
        )}
        {themeId === "sakura-glass" && (
          <>
            <ellipse
              cx="30.5"
              cy="9.5"
              rx="3.4"
              ry="1.8"
              transform="rotate(-32 30.5 9.5)"
              fill="#ffffff"
              opacity="0.55"
            />
            <ellipse
              cx="9.5"
              cy="30.5"
              rx="3.2"
              ry="1.6"
              transform="rotate(-32 9.5 30.5)"
              fill="#ffd6ec"
              opacity="0.45"
            />
          </>
        )}
      </g>

      {/* Subtle shadow behind glyph for legibility */}
      <g transform="translate(0, 0.9)" opacity="0.32">
        {renderGlyph(name, "#031024")}
      </g>

      {/* Main glossy glyph */}
      {renderGlyph(name, `url(#glyph-${uid})`)}
    </svg>
  );
});
