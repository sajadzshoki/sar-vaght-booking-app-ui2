import { IconHeart, IconHeartFilled } from "@tabler/icons-react";
import { useState, type MouseEvent } from "react";
import { t } from "@/i18n";
import { cn } from "@/utils/cn";
import { IconButton } from "./IconButton";

interface FavoriteButtonProps {
  active: boolean;
  onToggle: () => void;
  size?: "sm" | "md";
  /** See IconButton: true when the button sits on a glass bar instead of a photo. */
  onSurface?: boolean;
}

/** Heart over a photo. Favouriting fills it orange with one small pop. Position it with a wrapper. */
export function FavoriteButton({ active, onToggle, size = "md", onSurface = false }: FavoriteButtonProps) {
  // The pop answers a tap; it never plays when the button appears already active.
  const [tapped, setTapped] = useState(false);
  const iconSize = size === "sm" ? "icon-md" : "icon-lg";

  const handleClick = (event: MouseEvent) => {
    event.stopPropagation();
    setTapped(true);
    onToggle();
  };

  return (
    <IconButton
      variant="scrim"
      size={size}
      onSurface={onSurface}
      label={t(active ? "common.removeFavorite" : "common.addFavorite")}
      aria-pressed={active}
      onClick={handleClick}
    >
      <span className={cn("relative grid place-items-center", tapped && active && "animate-pop")}>
        <IconHeart className={cn(iconSize, "transition-motion", active && "opacity-0")} aria-hidden="true" />
        <IconHeartFilled
          className={cn(
            iconSize,
            "absolute inset-0 m-auto text-accent transition-motion",
            !active && "scale-50 opacity-0",
          )}
          aria-hidden="true"
        />
      </span>
    </IconButton>
  );
}
