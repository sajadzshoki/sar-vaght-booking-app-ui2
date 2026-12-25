import { IconFlower } from "@tabler/icons-react";
import { cn } from "@/utils/cn";

interface BrandMarkProps {
  shape?: "tile" | "circle";
  className?: string;
}

/** Business logo placeholder on the brand gradient. The tile's radius md nests in the xl panel (32 − 16). */
export function BrandMark({ shape = "tile", className }: BrandMarkProps) {
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center bg-gradient-brand text-on-primary shadow-card",
        shape === "circle" ? "size-14 rounded-full" : "size-16 rounded-md",
        className,
      )}
    >
      <IconFlower className="icon-xl" aria-hidden="true" />
    </span>
  );
}
