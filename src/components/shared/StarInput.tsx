import { IconStar, IconStarFilled } from "@tabler/icons-react";
import { formatNumber } from "@/lib/format";
import { t } from "@/i18n";

interface StarInputProps {
  value: number;
  onChange: (rating: number) => void;
}

export function StarInput({ value, onChange }: StarInputProps) {
  return (
    <div role="radiogroup" aria-label={t("business.reviews.ratingLabel")} className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((star) => {
        const active = star <= value;
        return (
          <button
            key={star}
            type="button"
            role="radio"
            aria-checked={value === star}
            aria-label={t("common.ratingLabel", { rating: formatNumber(star) })}
            onClick={() => onChange(star)}
            className="pressable flex size-11 items-center justify-center rounded-full"
          >
            {active ? (
              <IconStarFilled className="icon-lg text-rating" aria-hidden="true" />
            ) : (
              <IconStar className="icon-lg text-text-muted" aria-hidden="true" />
            )}
          </button>
        );
      })}
    </div>
  );
}
