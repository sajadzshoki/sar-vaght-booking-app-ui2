import { useEffect, useState } from "react";
import { durationToken, prefersReducedMotion } from "./motion";

/** Matches the feel of the --ease-out token. */
const easeOut = (progress: number) => 1 - (1 - progress) ** 5;

/**
 * Counts from 0 to `target` once, when `animate` is true on mount.
 * Timing comes from the --duration-draw / --draw-delay tokens, so it stays in step with the chart line.
 */
export function useCountUp(target: number, animate: boolean): number {
  const [run] = useState(() => animate && !prefersReducedMotion());
  const [value, setValue] = useState(run ? 0 : target);

  useEffect(() => {
    if (!run) return;
    const duration = durationToken("--duration-draw");
    const delay = durationToken("--draw-delay");
    let frame = 0;
    let start: number | null = null;

    const tick = (now: number) => {
      start ??= now + delay;
      const progress = duration > 0 ? Math.min(Math.max((now - start) / duration, 0), 1) : 1;
      setValue(Math.round(target * easeOut(progress)));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [run, target]);

  return run ? value : target;
}
