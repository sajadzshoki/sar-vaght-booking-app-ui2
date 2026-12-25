import { flushSync } from "react-dom";

export type TransitionKind = "forward" | "back" | "theme";

const root = document.documentElement;

/** View Transitions give the crossfade, the slide and the shared photo. Without them CSS fades. */
export const supportsViewTransitions = "startViewTransition" in document;

export function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Reads a duration token such as "--duration-slow" from tokens.css, in milliseconds. */
export function durationToken(name: string): number {
  const raw = getComputedStyle(root).getPropertyValue(name).trim();
  const value = Number.parseFloat(raw);
  if (Number.isNaN(value)) return 0;
  return raw.endsWith("ms") ? value : value * 1000;
}

let latest: object | null = null;

/**
 * Applies an update that changes what is on screen (another screen, the other theme).
 * `data-transition` on <html> tells tokens.css how the old and new snapshots animate.
 * `after` runs once the DOM is updated and before the new state is shown (scroll position).
 */
export function runTransition(kind: TransitionKind, update: () => void, after?: () => void): void {
  const apply = () => {
    flushSync(update);
    after?.();
  };

  if (prefersReducedMotion()) {
    apply();
    return;
  }

  if (!supportsViewTransitions) {
    if (kind === "theme") {
      root.dataset.themeFade = "true";
      window.setTimeout(() => {
        delete root.dataset.themeFade;
      }, durationToken("--duration-slow"));
    }
    apply();
    return;
  }

  root.dataset.transition = kind;
  const transition = document.startViewTransition(apply);
  latest = transition;
  const done = () => {
    if (latest === transition) delete root.dataset.transition;
  };
  transition.finished.then(done, done);
}
