import type { Icon } from "@tabler/icons-react";
import { cn } from "@/utils/cn";

interface CategoryTileProps {
  icon: Icon;
  label: string;
  /** Soft 3D category object; falls back to the gradient icon when absent. */
  image?: string;
  /** `health` is the one pink-red tile: icon and a faint tint of the surface. */
  tone?: "violet" | "health";
  selected?: boolean;
  onClick?: () => void;
}

/** 3D object (or gradient icon) over a label. Home categories and management quick access. */
export function CategoryTile({
  icon: TileIcon,
  label,
  image,
  tone = "violet",
  selected = false,
  onClick,
}: CategoryTileProps) {
  const health = tone === "health";

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected || undefined}
      className={cn(
        "pressable flex min-h-20 w-full flex-col items-center justify-center gap-1.5 rounded-md border px-1 py-3 shadow-card",
        selected ? "border-primary bg-surface-2" : "border-border",
        !selected && (health ? "bg-gradient-card-health" : "bg-gradient-card"),
      )}
    >
      {image ? (
        <img src={image} alt="" loading="lazy" className="icon-xl object-contain" />
      ) : (
        <TileIcon className={cn("icon-xl", health ? "icon-gradient-health" : "icon-gradient")} aria-hidden="true" />
      )}
      <span className={cn("whitespace-nowrap text-small", selected ? "font-bold text-primary" : "text-text")}>
        {label}
      </span>
    </button>
  );
}
