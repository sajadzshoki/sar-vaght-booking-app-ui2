import type { ReactNode } from "react";
import { useScrolledPast } from "@/lib/useScrolledPast";
import { cn } from "@/utils/cn";

interface StickyHeaderProps {
  children: ReactNode;
  /** Extends past the parent's horizontal padding so the glass band is full-bleed. */
  className?: string;
  /** `full` adds the 12px base inset, `edge` only the device notch, `none` for desktop bars. */
  safe?: "full" | "edge" | "none";
  /** Trigger line sits where content starts sliding under the bar (56px app, 68px desktop). */
  trigger?: "app" | "bar";
}

/**
 * The one page header behaviour: sticky, transparent while it sits over empty space,
 * then a translucent blurred glass band once content scrolls underneath it.
 * The trigger line is measured against the document, so it must not sit inside a
 * positioned ancestor. Opacity animates; the blur itself never changes.
 */
export function StickyHeader({ children, className, safe = "full", trigger = "app" }: StickyHeaderProps) {
  const [triggerRef, scrolled] = useScrolledPast<HTMLSpanElement>();

  return (
    <>
      <span
        ref={triggerRef}
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-x-0 h-px",
          trigger === "bar" ? "top-17" : "top-14",
        )}
      />
      <header
        className={cn(
          "sticky top-0 z-30",
          safe === "full" && "pt-safe",
          safe === "edge" && "pt-notch",
          className,
        )}
      >
        <div
          aria-hidden="true"
          className={cn(
            "absolute inset-0 -z-10 border-b border-border bg-glass backdrop-blur-glass transition-motion",
            !scrolled && "opacity-0",
          )}
        />
        {children}
      </header>
    </>
  );
}
