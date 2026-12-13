import { windowControls } from "../api/backend";
import { setSfxSettings, sfx } from "../audio/sfx";
import { useConfigStore } from "../stores/configStore";
import { useLibraryStore } from "../stores/libraryStore";
import { usePlayerStore } from "../stores/playerStore";
import { useUiStore } from "../stores/uiStore";
import { focusFirstInScope, moveSpatialFocus, type NavDir } from "./spatial";

function isTextInput(el: Element | null): boolean {
  if (!el) return false;
  const tag = el.tagName;
  if (tag === "TEXTAREA" || tag === "SELECT") return true;
  if (tag === "INPUT") {
    const type = (el as HTMLInputElement).type;
    return !["button", "submit", "checkbox", "radio", "range"].includes(type);
  }
  return (el as HTMLElement).isContentEditable;
}

function handleConfirm() {
  const active = document.activeElement as HTMLElement | null;
  if (active && active.hasAttribute("data-nav")) {
    sfx.select();
    active.click();
  } else {
    focusFirstInScope();
  }
}

function handleBack() {
  const ui = useUiStore.getState();
  if (ui.confirmExitOpen) {
    sfx.back();
    ui.setConfirmExitOpen(false);
    return;
  }
  if (ui.quickSearchOpen) {
    sfx.back();
    ui.setQuickSearchOpen(false);
    return;
  }
  if (ui.shortcutsOpen) {
    sfx.back();
    ui.setShortcutsOpen(false);
    return;
  }
  if (ui.quickChatOpen) {
    sfx.back();
    ui.setQuickChatOpen(false);
    return;
  }
  if (ui.notificationsOpen) {
    sfx.back();
    ui.setNotificationsOpen(false);
    return;
  }
  if (ui.detailsOpen) {
    sfx.back();
    ui.setDetailsOpen(false);
    return;
  }
  if (ui.pauseOpen) {
    sfx.back();
    ui.setPauseOpen(false);
    return;
  }
  if (ui.startupWizardOpen) return;
  sfx.back();
  window.dispatchEvent(new CustomEvent("vitro-back"));
}

function toggleGlobalMute() {
  const ui = useUiStore.getState();
  const cfg = useConfigStore.getState().config;
  const nextMuted = !ui.audioMuted;
  ui.setAudioMuted(nextMuted);
  setSfxSettings(!nextMuted && cfg.sfx, cfg.sfxVolume);
  usePlayerStore.getState().setMuted(nextMuted);
  if (!nextMuted) sfx.toggle();
}

function handleFavorite() {
  const ui = useUiStore.getState();
  if (ui.focusedDetails?.kind === "game") {
    sfx.select();
    useLibraryStore.getState().toggleFavorite(ui.focusedDetails.gameId);
  }
}

function handleDetails() {
  const ui = useUiStore.getState();
  if (ui.pauseOpen) return;
  if (ui.detailsOpen) {
    sfx.back();
    ui.setDetailsOpen(false);
  } else if (ui.focusedDetails) {
    sfx.select();
    ui.setDetailsOpen(true);
  }
}

function handlePanelStep(delta: -1 | 1) {
  const ui = useUiStore.getState();
  sfx.move();
  if (ui.section === "home") {
    ui.cycleHomePanel(delta);
  } else {
    window.dispatchEvent(new CustomEvent("vitro-subtab", { detail: delta }));
  }
}

function moveDir(dir: NavDir) {
  if (moveSpatialFocus(dir)) {
    sfx.move();
  }
}

export function attachGlobalInput(): () => void {
  const onKeyDown = (e: KeyboardEvent) => {
    const uiState = useUiStore.getState();
    if (uiState.bootSplashVisible) {
      e.preventDefault();
      uiState.setBootSplashVisible(false);
      return;
    }

    const typing = isTextInput(document.activeElement);

    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      if (uiState.startupWizardOpen || uiState.confirmExitOpen) return;
      e.preventDefault();
      sfx.select();
      uiState.setQuickSearchOpen(!uiState.quickSearchOpen);
      return;
    }

    if (e.key === "F1") {
      if (uiState.startupWizardOpen) return;
      e.preventDefault();
      sfx.select();
      uiState.setShortcutsOpen(!uiState.shortcutsOpen);
      return;
    }

    if (e.key === "F11") {
      e.preventDefault();
      void windowControls.toggleFullscreen();
      return;
    }

    if (e.key === "Escape") {
      e.preventDefault();
      const ui = useUiStore.getState();
      if (ui.confirmExitOpen) {
        sfx.back();
        ui.setConfirmExitOpen(false);
      } else if (ui.quickSearchOpen) {
        sfx.back();
        ui.setQuickSearchOpen(false);
      } else if (ui.shortcutsOpen) {
        sfx.back();
        ui.setShortcutsOpen(false);
      } else if (ui.quickChatOpen) {
        sfx.back();
        ui.setQuickChatOpen(false);
      } else if (ui.detailsOpen) {
        sfx.back();
        ui.setDetailsOpen(false);
      } else if (ui.notificationsOpen) {
        sfx.back();
        ui.setNotificationsOpen(false);
      } else if (!ui.startupWizardOpen) {
        if (ui.pauseOpen) sfx.back();
        else sfx.select();
        ui.setPauseOpen(!ui.pauseOpen);
      }
      return;
    }

    if (typing) {
      // Allow left/right/Enter/Backspace inside text inputs
      if (e.key === "ArrowUp") {
        e.preventDefault();
        moveDir("up");
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        moveDir("down");
      }
      return;
    }

    switch (e.key) {
      case "ArrowUp":
        e.preventDefault();
        moveDir("up");
        break;
      case "ArrowDown":
        e.preventDefault();
        moveDir("down");
        break;
      case "ArrowLeft":
        e.preventDefault();
        moveDir("left");
        break;
      case "ArrowRight":
        e.preventDefault();
        moveDir("right");
        break;
      case "Enter":
        if (
          document.activeElement &&
          document.activeElement.tagName !== "BUTTON" &&
          document.activeElement.tagName !== "A"
        ) {
          e.preventDefault();
          handleConfirm();
        }
        break;
      case "Backspace":
        e.preventDefault();
        handleBack();
        break;
      case "q":
      case "Q":
        e.preventDefault();
        sfx.move();
        useUiStore.getState().cycleSection(-1);
        break;
      case "e":
      case "E":
        e.preventDefault();
        sfx.move();
        useUiStore.getState().cycleSection(1);
        break;
      case "z":
      case "Z":
      case "PageUp":
        e.preventDefault();
        handlePanelStep(-1);
        break;
      case "c":
      case "C":
      case "PageDown":
        e.preventDefault();
        handlePanelStep(1);
        break;
      case "i":
      case "I":
      case "Tab":
        e.preventDefault();
        handleDetails();
        break;
      case "f":
      case "F":
        e.preventDefault();
        handleFavorite();
        break;
      case "n":
      case "N": {
        e.preventDefault();
        const ui = useUiStore.getState();
        sfx.select();
        ui.setNotificationsOpen(!ui.notificationsOpen);
        break;
      }
      case "/": {
        if (!uiState.startupWizardOpen && !uiState.confirmExitOpen) {
          e.preventDefault();
          sfx.select();
          uiState.setQuickSearchOpen(true);
        }
        break;
      }
      case "?": {
        if (!uiState.startupWizardOpen) {
          e.preventDefault();
          sfx.select();
          uiState.setShortcutsOpen(!uiState.shortcutsOpen);
        }
        break;
      }
      case "m":
      case "M": {
        e.preventDefault();
        toggleGlobalMute();
        break;
      }
    }
  };

  window.addEventListener("keydown", onKeyDown);

  // Gamepad API polling via requestAnimationFrame
  let rafId = 0;
  let prevButtons: boolean[] = [];
  let stickHeldDir: NavDir | null = null;
  let stickDownSince = 0;
  let stickLastRepeat = 0;

  const pollGamepad = (now: number) => {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const pad = Array.from(pads).find((p) => p && p.connected);

    if (pad) {
      const pressed = pad.buttons.map((b) => b.pressed || b.value > 0.55);
      const justPressed = (idx: number) => pressed[idx] && !prevButtons[idx];

      if (useUiStore.getState().bootSplashVisible) {
        if (pressed.some((p, i) => p && !prevButtons[i])) {
          useUiStore.getState().setBootSplashVisible(false);
        }
        prevButtons = pressed;
        rafId = requestAnimationFrame(pollGamepad);
        return;
      }

      if (justPressed(0)) handleConfirm();
      if (justPressed(1)) handleBack();
      if (justPressed(2)) handleFavorite();
      if (justPressed(3)) handleDetails();
      if (justPressed(4)) {
        sfx.move();
        useUiStore.getState().cycleSection(-1);
      }
      if (justPressed(5)) {
        sfx.move();
        useUiStore.getState().cycleSection(1);
      }
      if (justPressed(6)) handlePanelStep(-1);
      if (justPressed(7)) handlePanelStep(1);
      if (justPressed(8)) {
        const ui = useUiStore.getState();
        sfx.select();
        ui.setNotificationsOpen(!ui.notificationsOpen);
      }
      if (justPressed(9)) {
        const ui = useUiStore.getState();
        if (ui.pauseOpen) sfx.back();
        else sfx.select();
        ui.setPauseOpen(!ui.pauseOpen);
      }
      if (justPressed(12)) moveDir("up");
      if (justPressed(13)) moveDir("down");
      if (justPressed(14)) moveDir("left");
      if (justPressed(15)) moveDir("right");

      prevButtons = pressed;

      // Left stick with 0.5 deadzone, 350ms initial delay, 120ms repeat
      const ax = pad.axes[0] ?? 0;
      const ay = pad.axes[1] ?? 0;
      let dir: NavDir | null = null;
      if (Math.abs(ax) > 0.5 || Math.abs(ay) > 0.5) {
        if (Math.abs(ax) > Math.abs(ay)) {
          dir = ax > 0 ? "right" : "left";
        } else {
          dir = ay > 0 ? "down" : "up";
        }
      }

      if (dir) {
        if (dir !== stickHeldDir) {
          stickHeldDir = dir;
          stickDownSince = now;
          stickLastRepeat = now;
          moveDir(dir);
        } else if (now - stickDownSince > 350 && now - stickLastRepeat > 120) {
          stickLastRepeat = now;
          moveDir(dir);
        }
      } else {
        stickHeldDir = null;
      }
    } else {
      prevButtons = [];
      stickHeldDir = null;
    }

    rafId = requestAnimationFrame(pollGamepad);
  };

  const hasConnectedGamepad = () => {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    return Array.from(pads).some((p) => p && p.connected);
  };

  const startPolling = () => {
    if (!rafId) {
      rafId = requestAnimationFrame(pollGamepad);
    }
  };

  const stopPolling = () => {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };

  const onGamepadConnected = () => {
    useUiStore.getState().setGamepadConnected(true);
    startPolling();
  };
  const onGamepadDisconnected = () => {
    const any = hasConnectedGamepad();
    useUiStore.getState().setGamepadConnected(any);
    if (!any) stopPolling();
  };

  window.addEventListener("gamepadconnected", onGamepadConnected);
  window.addEventListener("gamepaddisconnected", onGamepadDisconnected);
  if (hasConnectedGamepad()) {
    useUiStore.getState().setGamepadConnected(true);
    startPolling();
  }

  return () => {
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("gamepadconnected", onGamepadConnected);
    window.removeEventListener("gamepaddisconnected", onGamepadDisconnected);
    stopPolling();
  };
}
