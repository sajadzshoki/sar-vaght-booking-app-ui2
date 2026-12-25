import {
  IconBarbellFilled,
  IconCarFilled,
  IconChevronDown,
  IconFilter,
  IconHeartFilled,
  IconLayoutGridFilled,
  IconMapPin,
  IconScissors,
  IconX,
} from "@tabler/icons-react";
import type { Icon } from "@tabler/icons-react";
import { useMemo, useState } from "react";
import { BusinessCard } from "@/components/base/BusinessCard";
import { CategoryTile } from "@/components/base/CategoryTile";
import { Chip } from "@/components/base/Chip";
import { IconButton } from "@/components/base/IconButton";
import { SearchField } from "@/components/base/SearchField";
import { FilterSheet } from "@/components/customer/FilterSheet";
import { ListState } from "@/components/shared/ListState";
import { PageHeader } from "@/components/shared/PageHeader";
import { t } from "@/i18n";
import { formatDecimal, formatNumber } from "@/lib/format";
import { mediaUrl } from "@/lib/media";
import { activeChips, defaultFilters, filterBusinesses, matchesQuery } from "@/lib/searchFilter";
import { getBusinessRatingAndCount } from "@/services/queries";
import { useDb } from "@/services/store";
import type { CategoryIcon } from "@/types/domain";

const categoryIcons: Record<CategoryIcon, Icon> = {
  grid: IconLayoutGridFilled,
  barbell: IconBarbellFilled,
  scissors: IconScissors,
  heart: IconHeartFilled,
  car: IconCarFilled,
};

interface SearchScreenProps {
  initialCategoryId?: string;
  initialSort?: "nearest" | "topRated";
  onOpenBusiness: (businessId: string) => void;
  onToggleFavorite: (businessId: string) => void;
  onOpenCityPicker: () => void;
}

export function SearchScreen({
  initialCategoryId,
  initialSort,
  onOpenBusiness,
  onToggleFavorite,
  onOpenCityPicker,
}: SearchScreenProps) {
  const db = useDb();
  const [query, setQuery] = useState("");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [filters, setFilters] = useState(() => {
    const initial = defaultFilters(db.selectedCityId, db.selectedNeighborhoodId);
    if (initialCategoryId && initialCategoryId !== "all") initial.categoryId = initialCategoryId;
    if (initialSort === "topRated") initial.sort = "rating";
    return initial;
  });

  const results = useMemo(
    () => filterBusinesses(db, db.businesses, filters).filter((business) => matchesQuery(db, business, query)),
    [db, filters, query],
  );
  const chips = activeChips(db, filters);
  const city = db.cities.find((c) => c.id === filters.cityId);
  const categories = db.categories.filter((c) => c.id === "all" || c.active !== false);
  const favorites = new Set(db.favoriteBusinessIds);
  const filtered = chips.length > 0;

  const clearAll = () => {
    setFilters({ ...defaultFilters("", ""), sort: "nearest" });
    setQuery("");
  };

  return (
    <main className="flex flex-col gap-5 px-4 pb-nav">
      <PageHeader
        title={t("search.title")}
        trailing={
          <div className="flex items-center gap-1.5">
            <Chip
              onClick={onOpenCityPicker}
              icon={<IconMapPin className="icon-sm text-primary" aria-hidden="true" />}
              trailing={<IconChevronDown className="icon-sm" aria-hidden="true" />}
            >
              {db.cities.find((c) => c.id === db.selectedCityId)?.name}
            </Chip>
            <IconButton
              label={t("search.filter")}
              dot={filtered}
              onClick={() => setSheetOpen(true)}
              className={filtered ? "bg-surface-2 text-primary" : undefined}
            >
              <IconFilter className="icon-lg" aria-hidden="true" />
            </IconButton>
          </div>
        }
      />

      <SearchField
        placeholder={t("search.placeholder")}
        value={query}
        onChange={setQuery}
        onSubmit={() => undefined}
      />

      <ul aria-label={t("home.categories")} className="grid grid-cols-5 gap-2">
        {categories.map((category) => {
          const id = category.id === "all" ? "" : category.id;
          return (
            <li key={category.id}>
              <CategoryTile
                icon={categoryIcons[category.icon]}
                image={category.imageUrl ? mediaUrl(category.imageUrl) : undefined}
                label={category.name}
                tone={category.icon === "heart" ? "health" : "violet"}
                selected={filters.categoryId === id}
                onClick={() =>
                  setFilters((current) => ({ ...current, categoryId: current.categoryId === id ? "" : id }))
                }
              />
            </li>
          );
        })}
      </ul>

      {(filtered || query) && (
        <section className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <h2 className="text-small font-bold text-text-muted">{t("search.activeFilters")}</h2>
            <button
              type="button"
              onClick={clearAll}
              className="pressable inline-flex min-h-11 items-center gap-1.5 text-small font-bold text-primary"
            >
              <IconX className="icon-sm" aria-hidden="true" />
              {t("search.clearAll")}
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {chips.map((chip) => (
              <Chip
                key={chip.key}
                selected
                trailing={<IconX className="icon-sm" aria-hidden="true" />}
                onClick={() => setFilters((current) => ({ ...current, ...chip.patch }))}
              >
                {chip.label}
              </Chip>
            ))}
          </div>
        </section>
      )}

      <p className="text-small text-text-muted">
        {city
          ? t("search.resultsCount", { count: formatNumber(results.length), city: city.name })
          : t("search.resultsAll", { count: formatNumber(results.length) })}
      </p>

      <ListState
        isEmpty={results.length === 0}
        skeleton="grid"
        emptyIcon={IconMapPin}
        emptyTitle={t("search.noResults")}
        emptySubtitle={t("search.noResultsHint")}
        emptyActionLabel={filtered || query ? t("search.clearAll") : undefined}
        onEmptyAction={filtered || query ? clearAll : undefined}
      >
        <ul className="grid grid-cols-2 gap-3">
          {results.map((business) => {
            const { rating } = getBusinessRatingAndCount(db, business);
            return (
              <li key={business.id}>
                <BusinessCard
                  name={business.name}
                  imageUrl={mediaUrl(business.coverUrl)}
                  rating={formatDecimal(rating)}
                  ratingLabel={t("common.ratingLabel", { rating: formatDecimal(rating) })}
                  distance={t("common.distance", { value: formatDecimal(business.distanceKm) })}
                  favorite={favorites.has(business.id)}
                  onToggleFavorite={() => onToggleFavorite(business.id)}
                  onOpen={() => onOpenBusiness(business.id)}
                />
              </li>
            );
          })}
        </ul>
      </ListState>

      <FilterSheet
        open={sheetOpen}
        value={filters}
        onApply={(next) => {
          setFilters(next);
          setSheetOpen(false);
        }}
        onClose={() => setSheetOpen(false)}
      />
    </main>
  );
}
