import { useConfigStore } from "../stores/configStore";

export type NavDir = "up" | "down" | "left" | "right";

function isVisible(el: HTMLElement): boolean {
  if (el.hasAttribute("disabled") || el.getAttribute("aria-disabled") === "true") {
    return false;
  }
  const style = window.getComputedStyle(el);
  if (
    style.visibility === "hidden" ||
    style.pointerEvents === "none" ||
    style.opacity === "0"
  ) {
    return false;
  }
  const rect = el.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
}

export function getActiveScope(): ParentNode {
  const scopes = Array.from(
    document.querySelectorAll<HTMLElement>("[data-nav-scope]"),
  ).filter(isVisible);
  if (scopes.length > 0) {
    return scopes[scopes.length - 1];
  }
  return document;
}

export function getNavCandidates(): HTMLElement[] {
  const scope = getActiveScope();
  return Array.from(scope.querySelectorAll<HTMLElement>("[data-nav]")).filter(
    isVisible,
  );
}

export function focusElement(el: HTMLElement | null) {
  if (!el) return;
  el.focus({ preventScroll: true });
  const reduced = useConfigStore.getState().config.reducedMotion;
  el.scrollIntoView({
    block: "nearest",
    inline: "nearest",
    behavior: reduced ? "auto" : "smooth",
  });
}

export function focusFirstInScope() {
  const candidates = getNavCandidates();
  if (candidates.length > 0) {
    focusElement(candidates[0]);
  }
}

export function moveSpatialFocus(dir: NavDir): boolean {
  const candidates = getNavCandidates();
  if (candidates.length === 0) return false;

  const active = document.activeElement as HTMLElement | null;
  if (!active || !candidates.includes(active)) {
    focusElement(candidates[0]);
    return true;
  }

  const aRect = active.getBoundingClientRect();
  const ax = aRect.left + aRect.width / 2;
  const ay = aRect.top + aRect.height / 2;

  let best: HTMLElement | null = null;
  let bestScore = Number.POSITIVE_INFINITY;

  for (const cand of candidates) {
    if (cand === active) continue;
    const r = cand.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;

    const dx = cx - ax;
    const dy = cy - ay;

    let primary = 0;
    let ortho = 0;
    let valid = false;

    switch (dir) {
      case "right":
        valid = dx > 4;
        primary = dx;
        ortho = Math.abs(dy);
        break;
      case "left":
        valid = dx < -4;
        primary = -dx;
        ortho = Math.abs(dy);
        break;
      case "down":
        valid = dy > 4;
        primary = dy;
        ortho = Math.abs(dx);
        break;
      case "up":
        valid = dy < -4;
        primary = -dy;
        ortho = Math.abs(dx);
        break;
    }

    if (!valid) continue;

    const score = primary + 2 * ortho;
    if (score < bestScore) {
      bestScore = score;
      best = cand;
    }
  }

  if (best) {
    focusElement(best);
    return true;
  }
  return false;
}
