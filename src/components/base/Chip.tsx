import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/utils/cn";

interface ChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon?: ReactNode;
  trailing?: ReactNode;
  tone?: "default" | "success";
  selected?: boolean;
}

export function Chip({ icon, trailing, tone = "default", selected = false, className, children, ...rest }: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={selected || undefined}
      className={cn(
        "pressable inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full",
        "border px-2.5 text-small shadow-card xs:px-3",
        selected
          ? "border-primary bg-surface-2 font-bold text-primary"
          : "border-border bg-gradient-card",
        !selected && (tone === "success" ? "font-bold text-success" : "text-text"),
        className,
      )}
      {...rest}
    >
      {icon}
      <span>{children}</span>
      {trailing}
    </button>
  );
}
