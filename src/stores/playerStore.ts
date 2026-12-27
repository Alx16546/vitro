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
    audioEl.addEventListener("error", () => {
      usePlayerStore.setState({ playing: false });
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
    const { tracks: prevTracks, currentIndex } = get();
    if (tracks.length === 0) {
      const el = ensureAudio();
      if (el) {
        el.pause();
        el.removeAttribute("src");
        el.load?.();
      }
      set({ tracks: [], currentIndex: -1, playing: false, pausedByGame: false });
      return;
    }

    if (currentIndex >= 0 && currentIndex < prevTracks.length) {
      const prevPath = prevTracks[currentIndex].path;
      const mapped = tracks.findIndex((tr) => tr.path === prevPath);
      if (mapped >= 0) {
        set({ tracks, currentIndex: mapped });
        return;
      }
      const el = ensureAudio();
      if (el) {
        el.pause();
        el.removeAttribute("src");
        el.load?.();
      }
      set({ tracks, currentIndex: -1, playing: false, pausedByGame: false });
      return;
    }

    set({ tracks, currentIndex: -1 });
  },

  playTrack(index) {
    const { tracks, volume, muted } = get();
    if (index < 0 || index >= tracks.length) return;
    const el = ensureAudio();
    if (!el) return;
    const src = resolveMediaSrc(tracks[index].path);
    if (!src) return;
    el.src = src;
    el.volume = volume;
    el.muted = muted;
    set({ currentIndex: index, playing: true, pausedByGame: false });
    const playPromise = el.play();
    if (playPromise && typeof playPromise.catch === "function") {
      void playPromise.catch(() => {
        set({ playing: false });
      });
    }
  },

  togglePlay() {
    const el = ensureAudio();
    const { playing, tracks, currentIndex } = get();
    if (!el || tracks.length === 0) return;
    if (currentIndex < 0 || currentIndex >= tracks.length) {
      get().playTrack(0);
      return;
    }
    if (playing) {
      el.pause();
      set({ playing: false });
    } else {
      set({ playing: true, pausedByGame: false });
      const playPromise = el.play();
      if (playPromise && typeof playPromise.catch === "function") {
        void playPromise.catch(() => {
          set({ playing: false });
        });
      }
    }
  },

  next() {
    const { tracks, currentIndex, shuffle } = get();
    if (tracks.length === 0) return;
    let nextIdx: number;
    if (shuffle && tracks.length > 1) {
      nextIdx = currentIndex;
      while (nextIdx === currentIndex) {
        nextIdx = Math.floor(Math.random() * tracks.length);
      }
    } else {
      nextIdx = (currentIndex + 1) % tracks.length;
    }
    get().playTrack(nextIdx);
  },

  prev() {
    const { tracks, currentIndex } = get();
    if (tracks.length === 0) return;
    const prevIdx =
      currentIndex <= 0
        ? tracks.length - 1
        : (currentIndex - 1 + tracks.length) % tracks.length;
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
    const { pausedByGame, tracks, currentIndex } = get();
    if (!el || !pausedByGame || tracks.length === 0 || currentIndex < 0) return;
    set({ playing: true, pausedByGame: false });
    const playPromise = el.play();
    if (playPromise && typeof playPromise.catch === "function") {
      void playPromise.catch(() => {
        set({ playing: false });
      });
    }
  },

  setMuted(muted) {
    const el = ensureAudio();
    if (el) el.muted = muted;
    set({ muted });
  },
}));
