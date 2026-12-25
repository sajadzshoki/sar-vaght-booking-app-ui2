import type { Icon } from "@tabler/icons-react";
import { cn } from "@/utils/cn";

type Tone = "primary" | "info" | "success" | "danger";

const toneClass: Record<Tone, string> = {
  primary: "text-primary",
  info: "text-info",
  success: "text-success",
  danger: "text-danger",
};

interface StatTileProps {
  icon: Icon;
  value: string;
  label: string;
  tone?: Tone;
}

export function StatTile({ icon: TileIcon, value, label, tone = "primary" }: StatTileProps) {
  return (
    <div className="flex flex-col items-center rounded-md border border-border bg-gradient-card px-1 py-3 text-center shadow-card">
      <TileIcon className={cn("icon-lg", toneClass[tone])} aria-hidden="true" />
      <span className="mt-1 text-section font-extrabold text-text">{value}</span>
      <span className="whitespace-nowrap text-small text-text-muted">{label}</span>
    </div>
  );
}
