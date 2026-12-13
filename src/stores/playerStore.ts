import { create } from "zustand";
import { resolveMediaSrc } from "../api/backend";
import type { MediaFile } from "../types";

interface PlayerState {
  tracks: MediaFile[];
  currentIndex: number;
  playing: boolean;
  shuffle: boolean;
  volume: number;
  pausedByGame: boolean;
  muted: boolean;
  setTracks: (tracks: MediaFile[]) => void;
  playTrack: (index: number) => void;
  togglePlay: () => void;
  next: () => void;
  prev: () => void;
  toggleShuffle: () => void;
  setVolume: (vol: number) => void;
  pauseForGame: () => void;
  resumeAfterGame: () => void;
  setMuted: (muted: boolean) => void;
}

let audioEl: HTMLAudioElement | null = null;

function ensureAudio(): HTMLAudioElement | null {
  if (typeof window === "undefined") return null;
  if (!audioEl) {
    audioEl = new Audio();
    audioEl.addEventListener("ended", () => {
      usePlayerStore.getState().next();
    });
  }
  return audioEl;
}

export const usePlayerStore = create<PlayerState>((set, get) => ({
  tracks: [],
  currentIndex: -1,
  playing: false,
  shuffle: false,
  volume: 0.55,
  pausedByGame: false,
  muted: false,

  setTracks(tracks) {
    set({ tracks });
  },

  playTrack(index) {
    const { tracks, volume } = get();
    if (index < 0 || index >= tracks.length) return;
    const el = ensureAudio();
    if (!el) return;
    const src = resolveMediaSrc(tracks[index].path);
    if (!src) return;
    el.src = src;
    el.volume = volume;
    el.muted = get().muted;
    void el.play().catch(() => {});
    set({ currentIndex: index, playing: true, pausedByGame: false });
  },

  togglePlay() {
    const el = ensureAudio();
    const { playing, tracks, currentIndex } = get();
    if (!el) return;
    if (currentIndex === -1 && tracks.length > 0) {
      get().playTrack(0);
      return;
    }
    if (playing) {
      el.pause();
      set({ playing: false });
    } else {
      void el.play().catch(() => {});
      set({ playing: true });
    }
  },

  next() {
    const { tracks, currentIndex, shuffle } = get();
    if (tracks.length === 0) return;
    const nextIdx = shuffle
      ? Math.floor(Math.random() * tracks.length)
      : (currentIndex + 1) % tracks.length;
    get().playTrack(nextIdx);
  },

  prev() {
    const { tracks, currentIndex } = get();
    if (tracks.length === 0) return;
    const prevIdx = (currentIndex - 1 + tracks.length) % tracks.length;
    get().playTrack(prevIdx);
  },

  toggleShuffle() {
    set((s) => ({ shuffle: !s.shuffle }));
  },

  setVolume(volume) {
    const clamped = Math.max(0, Math.min(1, volume));
    const el = ensureAudio();
    if (el) el.volume = clamped;
    set({ volume: clamped });
  },

  pauseForGame() {
    const el = ensureAudio();
    const { playing } = get();
    if (!el || !playing) return;
    el.pause();
    set({ playing: false, pausedByGame: true });
  },

  resumeAfterGame() {
    const el = ensureAudio();
    const { pausedByGame } = get();
    if (!el || !pausedByGame) return;
    void el.play().catch(() => {});
    set({ playing: true, pausedByGame: false });
  },

  setMuted(muted) {
    const el = ensureAudio();
    if (el) el.muted = muted;
    set({ muted });
  },
}));
