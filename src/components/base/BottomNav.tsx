import type { Icon } from "@tabler/icons-react";
import type { CSSProperties } from "react";
import { cn } from "@/utils/cn";

export interface NavItem {
  id: string;
  label: string;
  icon: Icon;
  /** Filled version shown on the violet circle when active; falls back to `icon`. */
  activeIcon?: Icon;
}

interface BottomNavProps {
  label: string;
  items: NavItem[];
  value: string;
  onChange: (id: string) => void;
}

/**
 * Floating glass bar (depth level 2, the only blurred layer on its screen).
 * One violet circle slides to the active item and the icons crossfade over it;
 * the circle stays inside the bar and every label sits on the same line.
 * Items change the active state only — they open no pages.
 */
export function BottomNav({ label, items, value, onChange }: BottomNavProps) {
  const activeIndex = Math.max(
    items.findIndex((item) => item.id === value),
    0,
  );
  const slideVars = { "--slide-count": items.length, "--slide-index": activeIndex } as CSSProperties;

  return (
    <nav
      aria-label={label}
      className="enter enter-7 pointer-events-none fixed inset-x-0 bottom-0 z-20 mx-auto w-full max-w-app px-2 pb-safe xs:px-3"
    >
      <div className="pointer-events-auto rounded-xl border border-border bg-glass px-1 shadow-float backdrop-blur-glass">
        <div className="relative" style={slideVars}>
          <span
            aria-hidden="true"
            className="slide-indicator pointer-events-none absolute start-0 top-2 flex h-9 items-center justify-center"
          >
            <span className="size-10 shrink-0 -translate-y-0.5 rounded-full bg-gradient-promo shadow-raised" />
          </span>
          <ul className="relative flex">
            {items.map((item) => {
              const active = item.id === value;
              const ItemIcon = item.icon;
              const ActiveIcon = item.activeIcon ?? item.icon;
              return (
                <li key={item.id} className="min-w-0 flex-1">
                  <button
                    type="button"
                    aria-current={active ? "page" : undefined}
                    onClick={() => onChange(item.id)}
                    className="pressable flex w-full flex-col items-center gap-0.5 pb-1.5 pt-2"
                  >
                    <span
                      className={cn(
                        "relative grid h-9 w-10 place-items-center transition-motion",
                        active && "-translate-y-0.5",
                      )}
                    >
                      <ItemIcon
                        className={cn("icon-lg text-text-muted transition-motion", active && "opacity-0")}
                        aria-hidden="true"
                      />
                      <ActiveIcon
                        className={cn(
                          "icon-lg absolute inset-0 m-auto text-on-primary transition-motion",
                          !active && "opacity-0",
                        )}
                        aria-hidden="true"
                      />
                    </span>
                    <span
                      className={cn("whitespace-nowrap text-small", active ? "text-nav-active" : "text-text-muted")}
                    >
                      {item.label}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </nav>
  );
}
