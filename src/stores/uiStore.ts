import { create } from "zustand";
import { setSfxMuted, sfx } from "../audio/sfx";
import { detectDefaultLanguage } from "../i18n";
import { APP_VERSION } from "../version";
import { usePlayerStore } from "./playerStore";
import type {
  DetailsTarget,
  Game,
  NotificationItem,
  SectionId,
  ToastItem,
} from "../types";

export const SECTIONS: SectionId[] = [
  "home",
  "library",
  "achievements",
  "media",
  "network",
  "hub",
  "news",
  "settings",
];

interface UiState {
  section: SectionId;
  navDirection: -1 | 0 | 1;
  universalBarExpanded: boolean;
  pauseOpen: boolean;
  detailsOpen: boolean;
  notificationsOpen: boolean;
  quickChatOpen: boolean;
  bootSplashVisible: boolean;
  startupWizardOpen: boolean;
  quickSearchOpen: boolean;
  shortcutsOpen: boolean;
  confirmExitOpen: boolean;
  gamepadConnected: boolean;
  audioMuted: boolean;
  focusedDetails: DetailsTarget;
  launchingGame: Game | null;
  homePanel: number;
  pendingCollectionId: string | null;
  notifications: NotificationItem[];
  toasts: ToastItem[];

  setSection: (section: SectionId, expandBar?: boolean, explicitDirection?: -1 | 0 | 1) => void;
  cycleSection: (delta: -1 | 1) => void;
  openLibraryCollection: (collectionId: string) => void;
  clearPendingCollection: () => void;
  setUniversalBarExpanded: (expanded: boolean) => void;
  setPauseOpen: (open: boolean) => void;
  setDetailsOpen: (open: boolean) => void;
  setNotificationsOpen: (open: boolean) => void;
  setQuickChatOpen: (open: boolean) => void;
  setBootSplashVisible: (visible: boolean) => void;
  setStartupWizardOpen: (open: boolean) => void;
  setQuickSearchOpen: (open: boolean) => void;
  setShortcutsOpen: (open: boolean) => void;
  setConfirmExitOpen: (open: boolean) => void;
  setGamepadConnected: (connected: boolean) => void;
  setAudioMuted: (muted: boolean) => void;
  toggleAudioMute: () => void;
  setFocusedDetails: (target: DetailsTarget) => void;
  setLaunchingGame: (game: Game | null) => void;
  setHomePanel: (panel: number) => void;
  cycleHomePanel: (delta: -1 | 1) => void;
  addNotification: (item: Omit<NotificationItem, "read">) => void;
  markAllNotificationsRead: () => void;
  clearNotifications: () => void;
  pushToast: (toast: Omit<ToastItem, "id">) => void;
  dismissToast: (id: string) => void;
}

let barCollapseTimer: ReturnType<typeof setTimeout> | null = null;
const toastTimers = new Map<string, ReturnType<typeof setTimeout>>();

const defaultLang = detectDefaultLanguage();

export const useUiStore = create<UiState>((set, get) => ({
  section: "home",
  navDirection: 0,
  universalBarExpanded: false,
  pauseOpen: false,
  detailsOpen: false,
  notificationsOpen: false,
  quickChatOpen: false,
  bootSplashVisible: true,
  startupWizardOpen: false,
  quickSearchOpen: false,
  shortcutsOpen: false,
  confirmExitOpen: false,
  gamepadConnected: false,
  audioMuted: false,
  focusedDetails: null,
  launchingGame: null,
  homePanel: 0,
  pendingCollectionId: null,
  notifications: [
    {
      id: `welcome-${APP_VERSION}`,
      title: `Vitro ${APP_VERSION}`,
      body:
        defaultLang === "en"
          ? "Welcome to Vitro — 100% free, zero locked features."
          : "Bienvenido a Vitro — 100% gratis, sin funciones bloqueadas.",
      timestamp: Date.now() - 60000,
      read: false,
      kind: "system",
    },
  ],
  toasts: [],

  setSection(section, expandBar = false, explicitDirection) {
    const prevIdx = SECTIONS.indexOf(get().section);
    const nextIdx = SECTIONS.indexOf(section);
    const computedDir: -1 | 0 | 1 =
      explicitDirection ??
      (nextIdx > prevIdx ? 1 : nextIdx < prevIdx ? -1 : 0);

    set({
      section,
      navDirection: computedDir,
      pauseOpen: false,
      detailsOpen: false,
      notificationsOpen: false,
      quickSearchOpen: false,
      shortcutsOpen: false,
      confirmExitOpen: false,
      quickChatOpen: false,
    });
    if (expandBar) {
      set({ universalBarExpanded: true });
      if (barCollapseTimer) clearTimeout(barCollapseTimer);
      barCollapseTimer = setTimeout(() => {
        barCollapseTimer = null;
        set({ universalBarExpanded: false });
      }, 1500);
    }
  },

  cycleSection(delta) {
    const cur = get().section;
    const idx = SECTIONS.indexOf(cur);
    const nextIdx = (idx + delta + SECTIONS.length) % SECTIONS.length;
    get().setSection(SECTIONS[nextIdx], true, delta);
  },

  openLibraryCollection(collectionId) {
    set({ pendingCollectionId: collectionId });
    get().setSection("library", false);
  },

  clearPendingCollection() {
    set({ pendingCollectionId: null });
  },

  setUniversalBarExpanded(expanded) {
    if (barCollapseTimer) {
      clearTimeout(barCollapseTimer);
      barCollapseTimer = null;
    }
    set({ universalBarExpanded: expanded });
  },

  setPauseOpen(pauseOpen) {
    if (pauseOpen) {
      set({
        pauseOpen: true,
        notificationsOpen: false,
        detailsOpen: false,
        quickSearchOpen: false,
        shortcutsOpen: false,
        quickChatOpen: false,
        confirmExitOpen: false,
      });
    } else {
      set({ pauseOpen: false });
    }
  },

  setDetailsOpen(detailsOpen) {
    if (detailsOpen) {
      set({
        detailsOpen: true,
        notificationsOpen: false,
        pauseOpen: false,
        quickSearchOpen: false,
        shortcutsOpen: false,
        quickChatOpen: false,
        confirmExitOpen: false,
      });
    } else {
      set({ detailsOpen: false });
    }
  },

  setNotificationsOpen(notificationsOpen) {
    set({ notificationsOpen });
  },

  setQuickChatOpen(quickChatOpen) {
    if (quickChatOpen) {
      set({
        quickChatOpen: true,
        pauseOpen: false,
        detailsOpen: false,
        notificationsOpen: false,
        quickSearchOpen: false,
        shortcutsOpen: false,
        confirmExitOpen: false,
      });
    } else {
      set({ quickChatOpen: false });
    }
  },

  setBootSplashVisible(bootSplashVisible) {
    set({ bootSplashVisible });
  },

  setStartupWizardOpen(startupWizardOpen) {
    set({ startupWizardOpen });
  },

  setQuickSearchOpen(quickSearchOpen) {
    if (quickSearchOpen) {
      set({
        quickSearchOpen: true,
        pauseOpen: false,
        detailsOpen: false,
        notificationsOpen: false,
        shortcutsOpen: false,
        quickChatOpen: false,
        confirmExitOpen: false,
      });
    } else {
      set({ quickSearchOpen: false });
    }
  },

  setShortcutsOpen(shortcutsOpen) {
    if (shortcutsOpen) {
      set({
        shortcutsOpen: true,
        pauseOpen: false,
        detailsOpen: false,
        notificationsOpen: false,
        quickSearchOpen: false,
        quickChatOpen: false,
        confirmExitOpen: false,
      });
    } else {
      set({ shortcutsOpen: false });
    }
  },

  setConfirmExitOpen(confirmExitOpen) {
    if (confirmExitOpen) {
      set({
        confirmExitOpen: true,
        pauseOpen: false,
        detailsOpen: false,
        notificationsOpen: false,
        quickSearchOpen: false,
        shortcutsOpen: false,
        quickChatOpen: false,
      });
    } else {
      set({ confirmExitOpen: false });
    }
  },

  setGamepadConnected(gamepadConnected) {
    set({ gamepadConnected });
  },

  setAudioMuted(audioMuted) {
    setSfxMuted(audioMuted);
    usePlayerStore.getState().setMuted(audioMuted);
    set({ audioMuted });
  },

  toggleAudioMute() {
    const nextMuted = !get().audioMuted;
    get().setAudioMuted(nextMuted);
    if (!nextMuted) sfx.toggle();
  },

  setFocusedDetails(focusedDetails) {
    set({ focusedDetails });
  },

  setLaunchingGame(launchingGame) {
    set({ launchingGame });
  },

  setHomePanel(homePanel) {
    const clamped = ((homePanel % 5) + 5) % 5;
    set({ homePanel: clamped });
  },

  cycleHomePanel(delta) {
    get().setHomePanel(get().homePanel + delta);
  },

  addNotification(item) {
    set((s) => {
      if (s.notifications.some((n) => n.id === item.id)) return s;
      return {
        notifications: [{ ...item, read: false }, ...s.notifications].slice(0, 40),
      };
    });
  },

  markAllNotificationsRead() {
    set((s) => ({
      notifications: s.notifications.map((n) => ({ ...n, read: true })),
    }));
  },

  clearNotifications() {
    set({ notifications: [] });
  },

  pushToast(toast) {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    set((s) => {
      const next = [...s.toasts, { ...toast, id }];
      const overflow = next.length > 4 ? next.slice(0, next.length - 4) : [];
      for (const old of overflow) {
        const oldTimer = toastTimers.get(old.id);
        if (oldTimer) {
          clearTimeout(oldTimer);
          toastTimers.delete(old.id);
        }
      }
      return { toasts: next.slice(-4) };
    });
    const timer = setTimeout(() => {
      toastTimers.delete(id);
      get().dismissToast(id);
    }, 4000);
    toastTimers.set(id, timer);
  },

  dismissToast(id) {
    const timer = toastTimers.get(id);
    if (timer) {
      clearTimeout(timer);
      toastTimers.delete(id);
    }
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
  },
}));
