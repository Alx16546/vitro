import { memo, useEffect, useRef } from "react";
import { resolveMediaSrc } from "../api/backend";
import { useConfigStore } from "../stores/configStore";

interface Bubble {
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
  alpha: number;
  wobble: number;
}

interface Bokeh {
  x: number;
  y: number;
  r: number;
  phase: number;
  speed: number;
}

interface ThemeColors {
  r1: string;
  r2: string;
  sunbeam: string;
}

function createBubbleSprite(tintCss: string): HTMLCanvasElement {
  const size = 128;
  const off = document.createElement("canvas");
  off.width = size;
  off.height = size;
  const ctx = off.getContext("2d");
  if (!ctx) return off;

  const half = size / 2;
  const r = half - 4;
  ctx.beginPath();
  ctx.arc(half, half, r, 0, Math.PI * 2);
  const bg = ctx.createRadialGradient(
    half - r * 0.32,
    half - r * 0.32,
    r * 0.06,
    half,
    half,
    r,
  );
  bg.addColorStop(0, "rgba(255,255,255,0.68)");
  bg.addColorStop(0.55, "rgba(215,248,255,0.16)");
  bg.addColorStop(0.92, "rgba(255,255,255,0.34)");
  bg.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = bg;
  ctx.fill();

  ctx.strokeStyle = tintCss;
  ctx.globalAlpha = 0.58;
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Glossy crescent dot
  ctx.beginPath();
  ctx.ellipse(
    half - r * 0.34,
    half - r * 0.36,
    r * 0.24,
    r * 0.13,
    -Math.PI / 4,
    0,
    Math.PI * 2,
  );
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.fill();

  return off;
}

function createBokehSprite(tintCss: string): HTMLCanvasElement {
  const size = 128;
  const off = document.createElement("canvas");
  off.width = size;
  off.height = size;
  const ctx = off.getContext("2d");
  if (!ctx) return off;

  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, "rgba(255, 255, 255, 0.92)");
  grad.addColorStop(0.5, tintCss);
  grad.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(half, half, half, 0, Math.PI * 2);
  ctx.fill();
  return off;
}

export const Background = memo(function Background() {
  const wallpaper = useConfigStore((s) => s.config.wallpaper);
  const bgAnimation = useConfigStore((s) => s.config.bgAnimation);
  const configReducedMotion = useConfigStore((s) => s.config.reducedMotion);
  const uiStyle = useConfigStore((s) => s.config.uiStyle);
  const themeId = useConfigStore((s) => s.config.themeId);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const themeColorsRef = useRef<ThemeColors>({
    r1: "rgba(180,245,255,0.34)",
    r2: "rgba(110,255,210,0.22)",
    sunbeam: "rgba(195,248,255,0.9)",
  });
  const spritesRef = useRef<{
    bubble: HTMLCanvasElement | null;
    bokeh: HTMLCanvasElement | null;
  }>({ bubble: null, bokeh: null });

  // Sync theme colors & offscreen sprites only when themeId or uiStyle changes
  useEffect(() => {
    const styles = getComputedStyle(document.documentElement);
    const r1 = styles.getPropertyValue("--ribbon-1").trim() || "rgba(180,245,255,0.34)";
    const r2 = styles.getPropertyValue("--ribbon-2").trim() || "rgba(110,255,210,0.22)";
    const sunbeam =
      styles.getPropertyValue("--sunbeam-tint").trim() || "rgba(195,248,255,0.9)";
    themeColorsRef.current = { r1, r2, sunbeam };
    spritesRef.current = {
      bubble: createBubbleSprite(sunbeam),
      bokeh: createBokehSprite(r1),
    };
  }, [themeId, uiStyle]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const reducedMotion =
      configReducedMotion ||
      (typeof window !== "undefined" &&
        window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
    const animate = bgAnimation && !reducedMotion && uiStyle === "glass";

    const step = 16;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let width = window.innerWidth;
    let height = window.innerHeight;
    let pointCount = 0;
    let waveX = new Float32Array(0);
    let waveY = new Float32Array(0);
    let bandGrads: (CanvasGradient | null)[] = [null, null, null];
    let sunbeamGrad: CanvasGradient | null = null;

    const rebuildGradients = () => {
      const { r1, r2, sunbeam } = themeColorsRef.current;
      for (let band = 0; band < 3; band++) {
        const baseY = height * (0.44 + band * 0.11);
        const grad = ctx.createLinearGradient(0, baseY - 100, 0, height);
        grad.addColorStop(0, band % 2 === 0 ? r1 : r2);
        grad.addColorStop(0.6, "rgba(255,255,255,0.06)");
        grad.addColorStop(1, "rgba(255,255,255,0)");
        bandGrads[band] = grad;
      }
      const sGrad = ctx.createLinearGradient(0, 0, 240, height);
      sGrad.addColorStop(0, "rgba(255, 255, 255, 0.42)");
      sGrad.addColorStop(0.55, sunbeam);
      sGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
      sunbeamGrad = sGrad;
    };

    let initialized = false;
    let drawFrameRef: ((now: number) => void) | null = null;

    const syncSize = () => {
      if (!canvas) return;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.lineJoin = "round";
      ctx.lineCap = "round";

      pointCount = Math.floor((width + step) / step) + 1;
      if (waveX.length < pointCount) {
        waveX = new Float32Array(pointCount);
        waveY = new Float32Array(pointCount);
      }
      for (let i = 0; i < pointCount; i++) {
        waveX[i] = i * step;
      }
      rebuildGradients();
      if (initialized && !animate && drawFrameRef) {
        drawFrameRef(performance.now());
      }
    };

    syncSize();
    window.addEventListener("resize", syncSize);

    const bubbles: Bubble[] = Array.from({ length: 28 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 10 + Math.random() * 38,
      vy: 18 + Math.random() * 42, // px/sec
      vx: (Math.random() - 0.5) * 16,
      alpha: 0.18 + Math.random() * 0.32,
      wobble: Math.random() * Math.PI * 2,
    }));

    const bokehs: Bokeh[] = Array.from({ length: 12 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 42 + Math.random() * 88,
      phase: Math.random() * Math.PI * 2,
      speed: 0.45 + Math.random() * 0.55,
    }));

    let rafId = 0;
    let t = 0;
    let lastTs = performance.now();

    const drawFrame = (now: number) => {
      const dt = Math.min(0.033, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      if (animate) t += dt * 0.9;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      if (uiStyle === "glass") {
        const { bubble: bubbleSprite, bokeh: bokehSprite } = spritesRef.current;

        // Soft diagonal Frutiger Aero sunbeam caustics (zero per-frame gradient allocation)
        if (sunbeamGrad) {
          ctx.fillStyle = sunbeamGrad;
          for (let i = 0; i < 3; i++) {
            const pulse = 0.055 + 0.035 * Math.sin(t * 0.9 + i * 1.6);
            const beamX = width * (0.14 + i * 0.33) + Math.sin(t * 0.4 + i) * 32;
            ctx.save();
            ctx.translate(beamX, 0);
            ctx.globalAlpha = pulse * 3.2;
            ctx.beginPath();
            ctx.moveTo(-80, 0);
            ctx.lineTo(120, 0);
            ctx.lineTo(360, height);
            ctx.lineTo(60, height);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }
          ctx.globalAlpha = 1;
        }

        // Luminous bokeh orbs drawn from cached sprite
        if (bokehSprite) {
          for (const bk of bokehs) {
            const pulse = 0.05 + 0.05 * Math.sin(t * bk.speed + bk.phase);
            ctx.globalAlpha = pulse;
            ctx.drawImage(
              bokehSprite,
              bk.x - bk.r,
              bk.y - bk.r,
              bk.r * 2,
              bk.r * 2,
            );
          }
          ctx.globalAlpha = 1;
        }

        // 3 smooth XMB wave ribbons (16px sampling + quadraticCurveTo, zero allocations)
        for (let band = 0; band < 3; band++) {
          const baseY = height * (0.44 + band * 0.11);
          const tBand = t * (0.75 + band * 0.28) + band * 1.5;
          const tCos = -t * 0.55 + band;
          for (let i = 0; i < pointCount; i++) {
            const x = waveX[i];
            const wave =
              Math.sin(x * 0.003 + tBand) * 60 +
              Math.cos(x * 0.0017 + tCos) * 32;
            waveY[i] = baseY + wave;
          }

          ctx.beginPath();
          ctx.moveTo(0, height);
          ctx.lineTo(waveX[0], waveY[0]);
          for (let i = 1; i < pointCount - 1; i++) {
            const xc = (waveX[i] + waveX[i + 1]) * 0.5;
            const yc = (waveY[i] + waveY[i + 1]) * 0.5;
            ctx.quadraticCurveTo(waveX[i], waveY[i], xc, yc);
          }
          const lastX = waveX[pointCount - 1];
          const lastY = waveY[pointCount - 1];
          ctx.lineTo(lastX, lastY);
          ctx.lineTo(width, height);
          ctx.closePath();

          if (bandGrads[band]) {
            ctx.fillStyle = bandGrads[band]!;
            ctx.fill();
          }

          // Smooth specular top rim
          ctx.beginPath();
          ctx.moveTo(waveX[0], waveY[0]);
          for (let i = 1; i < pointCount - 1; i++) {
            const xc = (waveX[i] + waveX[i + 1]) * 0.5;
            const yc = (waveY[i] + waveY[i + 1]) * 0.5;
            ctx.quadraticCurveTo(waveX[i], waveY[i], xc, yc);
          }
          ctx.lineTo(lastX, lastY);
          ctx.strokeStyle = `rgba(255, 255, 255, ${0.32 - band * 0.07})`;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }

        // Crystal bubbles drawn from cached HiDPI sprite
        if (bubbleSprite) {
          for (const b of bubbles) {
            if (animate) {
              b.y -= b.vy * dt;
              b.x += (b.vx + Math.sin(t * 1.4 + b.wobble) * 12) * dt;
              if (b.y + b.r < -24) {
                b.y = height + b.r + 12;
                b.x = Math.random() * width;
              }
            }
            ctx.globalAlpha = b.alpha;
            ctx.drawImage(bubbleSprite, b.x - b.r, b.y - b.r, b.r * 2, b.r * 2);
          }
          ctx.globalAlpha = 1;
        }
      }

      if (animate && !document.hidden) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    const onVisibility = () => {
      if (document.hidden) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else if (animate) {
        if (rafId) cancelAnimationFrame(rafId);
        lastTs = performance.now();
        rafId = requestAnimationFrame(drawFrame);
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    drawFrameRef = drawFrame;
    initialized = true;
    drawFrame(lastTs);

    return () => {
      window.removeEventListener("resize", syncSize);
      document.removeEventListener("visibilitychange", onVisibility);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [bgAnimation, configReducedMotion, uiStyle, themeId]);

  const wallpaperSrc = resolveMediaSrc(wallpaper);

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 0,
        pointerEvents: "none",
        background:
          "linear-gradient(145deg, var(--bg-start) 0%, var(--bg-mid) 52%, var(--bg-end) 100%)",
        transition: "background 0.35s ease",
      }}
    >
      {wallpaperSrc && (
        <img
          src={wallpaperSrc}
          alt=""
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            objectFit: "cover",
            opacity: 0.72,
          }}
        />
      )}
      <canvas
        ref={canvasRef}
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
      />
    </div>
  );
});
