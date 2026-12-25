import { IconHeart } from "@tabler/icons-react";
import { BusinessCard } from "@/components/base/BusinessCard";
import { ListState } from "@/components/shared/ListState";
import { PageHeader } from "@/components/shared/PageHeader";
import { t } from "@/i18n";
import { formatDecimal } from "@/lib/format";
import { mediaUrl } from "@/lib/media";
import { getBusinessRatingAndCount } from "@/services/queries";
import { useDb } from "@/services/store";

interface FavoritesScreenProps {
  onOpenBusiness: (businessId: string) => void;
  onToggleFavorite: (businessId: string) => void;
  onExplore: () => void;
}

export function FavoritesScreen({ onOpenBusiness, onToggleFavorite, onExplore }: FavoritesScreenProps) {
  const db = useDb();
  const favSet = new Set(db.favoriteBusinessIds);
  const items = db.businesses.filter((b) => favSet.has(b.id));

  return (
    <main className="flex flex-col gap-5 px-4 pb-nav">
      <PageHeader title={t("favorites.title")} />

      <ListState
        isEmpty={items.length === 0}
        skeleton="grid"
        emptyIcon={IconHeart}
        emptyTitle={t("favorites.emptyTitle")}
        emptySubtitle={t("favorites.emptySubtitle")}
        emptyActionLabel={t("favorites.explore")}
        onEmptyAction={onExplore}
      >
        <ul className="grid grid-cols-2 gap-3">
          {items.map((item) => {
            const { rating } = getBusinessRatingAndCount(db, item);
            return (
              <li key={item.id}>
                <BusinessCard
                  name={item.name}
                  imageUrl={mediaUrl(item.coverUrl)}
                  rating={formatDecimal(rating)}
                  ratingLabel={t("common.ratingLabel", { rating: formatDecimal(rating) })}
                  distance={t("common.distance", { value: formatDecimal(item.distanceKm) })}
                  favorite
                  onToggleFavorite={() => onToggleFavorite(item.id)}
                  onOpen={() => onOpenBusiness(item.id)}
                />
              </li>
            );
          })}
        </ul>
      </ListState>
    </main>
  );
}
