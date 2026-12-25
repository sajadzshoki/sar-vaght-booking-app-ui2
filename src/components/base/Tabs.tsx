import type { CSSProperties } from "react";
import { cn } from "@/utils/cn";

export interface TabItem {
  id: string;
  label: string;
}

interface TabsProps {
  label: string;
  items: TabItem[];
  value: string;
  onChange: (id: string) => void;
}

/** Equal-width tabs. One underline slides to the active tab. */
export function Tabs({ label, items, value, onChange }: TabsProps) {
  const activeIndex = Math.max(
    items.findIndex((item) => item.id === value),
    0,
  );
  const slideVars = { "--slide-count": items.length, "--slide-index": activeIndex } as CSSProperties;

  return (
    <div
      role="tablist"
      aria-label={label}
      style={slideVars}
      className="relative flex rounded-lg border border-border bg-gradient-card shadow-card"
    >
      {items.map((item) => {
        const active = item.id === value;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.id)}
            className={cn(
              "pressable min-h-12 flex-1 rounded-lg text-body",
              active ? "font-bold text-primary" : "text-text-muted",
            )}
          >
            {item.label}
          </button>
        );
      })}
      <span aria-hidden="true" className="slide-indicator pointer-events-none absolute bottom-0 start-0 px-4">
        <span className="block h-1 rounded-full bg-primary" />
      </span>
    </div>
  );
}
