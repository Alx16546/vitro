import { create } from "zustand";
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
  notifications: NotificationItem[];
  toasts: ToastItem[];

  setSection: (section: SectionId, expandBar?: boolean, explicitDirection?: -1 | 0 | 1) => void;
  cycleSection: (delta: -1 | 1) => void;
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
  notifications: [
    {
      id: "welcome-1",
      title: "Vitro 1.0.0",
      body: "Bienvenido a Vitro — 100% gratis, sin funciones bloqueadas.",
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
    });
    if (expandBar) {
      set({ universalBarExpanded: true });
      if (barCollapseTimer) clearTimeout(barCollapseTimer);
      barCollapseTimer = setTimeout(() => {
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

  setUniversalBarExpanded(expanded) {
    set({ universalBarExpanded: expanded });
  },

  setPauseOpen(pauseOpen) {
    set({
      pauseOpen,
      notificationsOpen: false,
      detailsOpen: pauseOpen ? false : get().detailsOpen,
    });
  },

  setDetailsOpen(detailsOpen) {
    set({
      detailsOpen,
      notificationsOpen: false,
      pauseOpen: detailsOpen ? false : get().pauseOpen,
    });
  },

  setNotificationsOpen(notificationsOpen) {
    set({ notificationsOpen });
  },

  setQuickChatOpen(quickChatOpen) {
    set({ quickChatOpen });
  },

  setBootSplashVisible(bootSplashVisible) {
    set({ bootSplashVisible });
  },

  setStartupWizardOpen(startupWizardOpen) {
    set({ startupWizardOpen });
  },

  setQuickSearchOpen(quickSearchOpen) {
    set({
      quickSearchOpen,
      pauseOpen: quickSearchOpen ? false : get().pauseOpen,
      notificationsOpen: false,
    });
  },

  setShortcutsOpen(shortcutsOpen) {
    set({
      shortcutsOpen,
      pauseOpen: shortcutsOpen ? false : get().pauseOpen,
      notificationsOpen: false,
    });
  },

  setConfirmExitOpen(confirmExitOpen) {
    set({ confirmExitOpen });
  },

  setGamepadConnected(gamepadConnected) {
    set({ gamepadConnected });
  },

  setAudioMuted(audioMuted) {
    set({ audioMuted });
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
    set((s) => ({ toasts: [...s.toasts, { ...toast, id }] }));
    setTimeout(() => {
      get().dismissToast(id);
    }, 4000);
  },

  dismissToast(id) {
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
  },
}));
