import type { ReactNode } from "react";
import { cn } from "@/utils/cn";

export type StatusTone = "success" | "info" | "danger" | "primary" | "muted";

const toneClass: Record<StatusTone, string> = {
  success: "bg-success-bg text-success",
  info: "bg-info-bg text-info",
  danger: "bg-danger-bg text-danger",
  primary: "bg-surface-2 text-primary",
  muted: "bg-surface-2 text-text-muted",
};

interface StatusBadgeProps {
  tone: StatusTone;
  dot?: boolean;
  children: ReactNode;
}

export function StatusBadge({ tone, dot = false, children }: StatusBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-small font-bold",
        toneClass[tone],
      )}
    >
      {dot && <span className="size-2 rounded-full bg-current" />}
      {children}
    </span>
  );
}
