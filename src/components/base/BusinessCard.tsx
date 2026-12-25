import { IconMapPin, IconStarFilled } from "@tabler/icons-react";
import { cn } from "@/utils/cn";
import { FavoriteButton } from "./FavoriteButton";
import { Photo } from "./Photo";

interface BusinessCardProps {
  name: string;
  imageUrl: string;
  /** Already formatted, e.g. «۴٫۹». */
  rating: string;
  ratingLabel: string;
  /** Already formatted, e.g. «۱٫۶ کیلومتر». */
  distance: string;
  favorite: boolean;
  onToggleFavorite: () => void;
  onOpen: () => void;
  /** This card's photo is the shared element that grows into the business cover. */
  sharedCover?: boolean;
}

/**
 * The whole card opens the business; the name is a real button for keyboard and screen readers
 * (its click bubbles to the card). The heart stops propagation.
 */
export function BusinessCard({
  name,
  imageUrl,
  rating,
  ratingLabel,
  distance,
  favorite,
  onToggleFavorite,
  onOpen,
  sharedCover = false,
}: BusinessCardProps) {
  return (
    <article
      onClick={onOpen}
      className="cursor-pointer overflow-hidden rounded-lg border border-border bg-gradient-card shadow-card"
    >
      <div className={cn("relative aspect-3/2", sharedCover && "vt-cover")}>
        <Photo src={imageUrl} eager={sharedCover} className="size-full" />
        {/* Same shade on every photo, so the rating reads the same on a bright salon and a dark gym. */}
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-photo" />
        <span
          role="img"
          aria-label={ratingLabel}
          className="absolute bottom-2 end-2 inline-flex items-center gap-1 rounded-full bg-scrim px-2 py-0.5 text-small font-bold text-on-primary"
        >
          <IconStarFilled className="icon-sm text-rating" aria-hidden="true" />
          {rating}
        </span>
        <div className="absolute end-2 top-2">
          <FavoriteButton active={favorite} onToggle={onToggleFavorite} size="sm" />
        </div>
      </div>
      <div className="relative p-3">
        <h3 className="truncate text-body font-bold text-text">
          {/* The ::after stretches the button over the text block (44px+ target). */}
          <button type="button" className="after:absolute after:inset-0">
            {name}
          </button>
        </h3>
        <p className="flex items-center gap-1 text-small text-text-muted">
          <IconMapPin className="icon-sm text-primary" aria-hidden="true" />
          {distance}
        </p>
      </div>
    </article>
  );
}
