import { memo, useEffect, useRef, useState } from "react";
import { cacheArt, isDesktop, resolveMediaSrc } from "../api/backend";
import { getLibretroCoverUrl, PLATFORM_MAP } from "../data/platforms";
import type { Game } from "../types";

interface GameCoverProps {
  game: Game;
  style?: React.CSSProperties;
  className?: string;
}

export const GameCover = memo(function GameCover({ game, style, className }: GameCoverProps) {
  const [resolvedUrl, setResolvedUrl] = useState<string | undefined>(() =>
    resolveMediaSrc(game.coverPath) ?? game.coverUrl,
  );
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const prevUrlRef = useRef<string | undefined>(resolvedUrl);

  useEffect(() => {
    let cancelled = false;
    setFailed(false);

    const direct = resolveMediaSrc(game.coverPath) ?? game.coverUrl;
    if (direct) {
      setResolvedUrl((prev) => {
        if (prev !== direct) setLoaded(false);
        return direct;
      });
      return;
    }

    if (game.source === "rom") {
      const libretroUrl = getLibretroCoverUrl(game.platformId, game.rawName);
      if (libretroUrl) {
        if (isDesktop()) {
          cacheArt(libretroUrl, game.id)
            .then((localPath) => {
              if (!cancelled) {
                const nextUrl = resolveMediaSrc(localPath);
                setResolvedUrl((prev) => {
                  if (prev !== nextUrl) setLoaded(false);
                  return nextUrl;
                });
              }
            })
            .catch(() => {
              if (!cancelled) setFailed(true);
            });
        } else {
          setResolvedUrl((prev) => {
            if (prev !== libretroUrl) setLoaded(false);
            return libretroUrl;
          });
        }
        return () => {
          cancelled = true;
        };
      }
    }

    setFailed(true);
    return () => {
      cancelled = true;
    };
  }, [game.id, game.coverPath, game.coverUrl, game.platformId, game.rawName, game.source]);

  useEffect(() => {
    if (prevUrlRef.current !== resolvedUrl) {
      prevUrlRef.current = resolvedUrl;
      setLoaded(false);
    }
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      setLoaded(true);
    }
  }, [resolvedUrl]);

  const platform = PLATFORM_MAP[game.platformId];
  const [c1, c2] = platform?.gradient ?? ["#1b9ce5", "#0c4f8a"];

  if (!resolvedUrl || failed) {
    return (
      <div
        className={className}
        style={{
          width: "100%",
          height: "100%",
          background: `linear-gradient(155deg, ${c1} 0%, ${c2} 100%)`,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 12,
          color: "#ffffff",
          position: "relative",
          overflow: "hidden",
          ...style,
        }}
      >
        <div
          style={{
            position: "absolute",
            top: "-25%",
            left: "-15%",
            width: "130%",
            height: "55%",
            borderRadius: "50%",
            background:
              "linear-gradient(180deg, rgba(255,255,255,0.42) 0%, rgba(255,255,255,0) 100%)",
            pointerEvents: "none",
          }}
        />
        <span
          style={{
            alignSelf: "flex-start",
            padding: "3px 9px",
            borderRadius: 999,
            fontSize: 10,
            fontWeight: 800,
            background: "rgba(255,255,255,0.22)",
            border: "1px solid rgba(255,255,255,0.4)",
          }}
        >
          {platform?.short ?? game.platformId.toUpperCase()}
        </span>
        <div
          style={{
            fontSize: 13,
            fontWeight: 700,
            lineHeight: 1.2,
            textShadow: "0 2px 6px rgba(0,0,0,0.45)",
            overflow: "hidden",
            display: "-webkit-box",
            WebkitLineClamp: 3,
            WebkitBoxOrient: "vertical",
          }}
        >
          {game.title}
        </div>
      </div>
    );
  }

  return (
    <div
      className={className}
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        overflow: "hidden",
        ...style,
      }}
    >
      {!loaded && (
        <div
          className="vitro-cover-shimmer"
          style={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
          }}
        />
      )}
      <img
        ref={imgRef}
        src={resolvedUrl}
        alt={game.title}
        loading="lazy"
        decoding="async"
        onLoad={() => setLoaded(true)}
        onError={() => setFailed(true)}
        draggable={false}
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          display: "block",
          opacity: loaded ? 1 : 0,
          transition: "opacity 0.24s ease-out",
        }}
      />
    </div>
  );
});
