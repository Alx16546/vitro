let ctx: AudioContext | null = null;
let enabled = true;
let muted = false;
let volume = 0.45;

export function setSfxSettings(nextEnabled: boolean, nextVolume: number) {
  enabled = nextEnabled;
  volume = Math.max(0, Math.min(1, nextVolume));
}

export function setSfxMuted(nextMuted: boolean) {
  muted = nextMuted;
}

function getCtx(): AudioContext | null {
  if (!enabled || muted || volume <= 0.001) return null;
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      ctx = new AudioCtx();
    } catch {
      return null;
    }
  }
  if (ctx.state === "suspended") {
    try {
      void ctx.resume().catch(() => {});
    } catch {
      // Ignore autoplay resume errors
    }
  }
  return ctx;
}

function tone(
  freq: number,
  duration: number,
  type: OscillatorType = "sine",
  delay = 0,
  gainScale = 0.22,
  endFreq?: number,
) {
  const c = getCtx();
  if (!c) return;
  const safeDuration = Math.max(0.025, duration);
  const now = c.currentTime + delay;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq && endFreq > 0) {
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + safeDuration);
  }
  const peak = Math.max(0.0001, volume * gainScale);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(peak, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + safeDuration);
  osc.connect(gain);
  gain.connect(c.destination);
  osc.onended = () => {
    osc.disconnect();
    gain.disconnect();
  };
  osc.start(now);
  osc.stop(now + safeDuration + 0.02);
}

export const sfx = {
  move() {
    tone(740, 0.055, "sine", 0, 0.14, 880);
  },
  select() {
    tone(660, 0.09, "sine", 0, 0.18);
    tone(990, 0.13, "triangle", 0.045, 0.16);
  },
  back() {
    tone(520, 0.08, "sine", 0, 0.16, 340);
  },
  launch() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, i) => tone(n, 0.22, "sine", i * 0.055, 0.16));
  },
  notify() {
    tone(1174.66, 0.18, "sine", 0, 0.18);
    tone(1567.98, 0.28, "triangle", 0.08, 0.15);
  },
  startup() {
    const chord = [523.25, 659.25, 783.99, 987.77, 1174.66, 1567.98];
    chord.forEach((freq, i) => {
      tone(freq, 0.42 + i * 0.06, i % 2 === 0 ? "sine" : "triangle", i * 0.085, 0.13);
    });
  },
  toggle() {
    tone(880, 0.07, "sine", 0, 0.13, 1100);
  },
};
