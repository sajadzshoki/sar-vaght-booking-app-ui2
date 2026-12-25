import {
  IconArrowLeft,
  IconBarbellFilled,
  IconBell,
  IconCarFilled,
  IconChevronDown,
  IconHeartFilled,
  IconLayoutGridFilled,
  IconMapPin,
  IconScissors,
  IconStar,
  type Icon,
} from "@tabler/icons-react";
import calendarIllustration from "@/assets/media/illustrations/calendar.webp";
import { BusinessCard } from "@/components/base/BusinessCard";
import { Button } from "@/components/base/Button";
import { CategoryTile } from "@/components/base/CategoryTile";
import { Chip } from "@/components/base/Chip";
import { CloudBackdrop } from "@/components/base/CloudBackdrop";
import { IconButton } from "@/components/base/IconButton";
import { Logo } from "@/components/base/Logo";
import { PromoBanner } from "@/components/base/PromoBanner";
import { SearchField } from "@/components/base/SearchField";
import { SectionHeader } from "@/components/base/SectionHeader";
import { ListState } from "@/components/shared/ListState";
import { StickyHeader } from "@/components/shared/StickyHeader";
import { t } from "@/i18n";
import { formatDecimal, formatPercent } from "@/lib/format";
import { mediaUrl } from "@/lib/media";
import { getBusinessRatingAndCount, getUnreadNotificationCount } from "@/services/queries";
import { getCurrentUser, useDb } from "@/services/store";
import type { CategoryIcon } from "@/types/domain";

const categoryIcons: Record<CategoryIcon, Icon> = {
  grid: IconLayoutGridFilled,
  barbell: IconBarbellFilled,
  scissors: IconScissors,
  heart: IconHeartFilled,
  car: IconCarFilled,
};

interface HomeScreenProps {
  onOpenBusiness: (businessId: string) => void;
  onOpenSearch: (options?: { categoryId?: string; sort?: "nearest" | "topRated" }) => void;
  onOpenCityPicker: () => void;
  onOpenOffers: () => void;
  onOpenNotifications: () => void;
  onToggleFavorite: (businessId: string) => void;
  detailBusinessId: string | null;
}

export function HomeScreen({
  onOpenBusiness,
  onOpenSearch,
  onOpenCityPicker,
  onOpenOffers,
  onOpenNotifications,
  onToggleFavorite,
  detailBusinessId,
}: HomeScreenProps) {
  const db = useDb();
  const user = getCurrentUser(db);
  const activeCity =
    db.cities.find((c) => c.id === db.selectedCityId && c.active) ?? db.cities.find((c) => c.active) ?? db.cities[0];
  const activeNeighborhood = db.selectedNeighborhoodId
    ? db.neighborhoods.find((n) => n.id === db.selectedNeighborhoodId && n.active)
    : null;
  const locationChipLabel = activeNeighborhood
    ? `${activeCity?.name ?? ""}${t("common.separator")}${activeNeighborhood.name}`
    : activeCity?.name ?? "";

  const unreadCount = getUnreadNotificationCount(db, "customer", user);
  const favorites = new Set(db.favoriteBusinessIds);

  const cityBusinesses = db.businesses.filter((b) => {
    if (b.status !== "active") return false;
    if (b.cityId !== activeCity?.id) return false;
    if (activeNeighborhood && b.neighborhoodId !== activeNeighborhood.id) return false;
    return true;
  });

  const nearbyBusinesses = cityBusinesses.slice(0, 2);
  const topRatedBusinesses = [...cityBusinesses]
    .sort((a, b) => Number(!!b.entitlements?.featured && b.packageStatus === "active") - Number(!!a.entitlements?.featured && a.packageStatus === "active") || getBusinessRatingAndCount(db, b).rating - getBusinessRatingAndCount(db, a).rating)
    .slice(0, 2);

  const activeCampaign = db.campaigns.find((c) => c.active && c.usedCount < c.maxRedemptions) ?? db.campaigns[0];

  return (
    <main className="flex flex-col gap-5 px-4 pb-nav">
      <StickyHeader className="enter enter-0 -mx-4 flex items-center px-4">
        <div className="flex flex-1 justify-start">
          <IconButton
            label={t("common.notifications")}
            dot={unreadCount > 0}
            onClick={onOpenNotifications}
            className="-ms-2.5"
          >
            <IconBell className="icon-lg" aria-hidden="true" />
          </IconButton>
        </div>
        <Logo />
        <div className="flex flex-1 justify-end">
          <Chip
            aria-label={t("home.city", { city: locationChipLabel })}
            onClick={onOpenCityPicker}
            icon={<IconMapPin className="icon-sm text-primary" aria-hidden="true" />}
            trailing={<IconChevronDown className="icon-sm" aria-hidden="true" />}
          >
            {activeCity?.name ?? ""}
          </Chip>
        </div>
      </StickyHeader>

      {/* As in the reference: illustration on the right, headline hugging the left edge. */}
      <section className="enter enter-1 relative isolate flex flex-row-reverse items-center gap-2">
        <div className="min-w-0 flex-1 text-end">
          <h1 className="text-hero text-text">
            {t("home.hero.line1")}
            <br />
            <span className="text-accent">{t("home.hero.accent")}</span> {t("home.hero.rest")}
          </h1>
          <p className="mt-1 text-body text-text-muted">{t("home.hero.subtitle")}</p>
        </div>
        <div className="relative shrink-0">
          <CloudBackdrop />
          <img
            src={calendarIllustration}
            alt=""
            width={340}
            height={350}
            className="animate-float relative h-auto w-36 xs:w-40"
          />
        </div>
      </section>

      <div className="enter enter-2">
        <SearchField
          placeholder={t("home.searchPlaceholder")}
          readOnly
          onClick={() => onOpenSearch()}
          onFocus={() => onOpenSearch()}
        />
      </div>

      <ul aria-label={t("home.categories")} className="enter enter-3 grid grid-cols-5 gap-2">
        {db.categories.map((category) => (
          <li key={category.id}>
              <CategoryTile
                icon={categoryIcons[category.icon]}
                image={category.imageUrl ? mediaUrl(category.imageUrl) : undefined}
                label={category.name}
                tone={category.icon === "heart" ? "health" : "violet"}
                onClick={() => onOpenSearch({ categoryId: category.id })}
              />
          </li>
        ))}
      </ul>

      {activeCampaign && (
        <div className="enter enter-4">
          <PromoBanner
            layout="stack"
            accentTitle
            title={t("home.promo.title", { percent: formatPercent(activeCampaign.discountPercent) })}
            subtitle={activeCampaign.subtitle}
            imageUrl={mediaUrl(activeCampaign.imageUrl)}
            action={
              <Button
                variant="accent"
                size="sm"
                onClick={onOpenOffers}
                iconEnd={<IconArrowLeft className="icon-sm" aria-hidden="true" />}
              >
                {t("home.promo.action")}
              </Button>
            }
          />
        </div>
      )}

      <section className="enter enter-5 flex flex-col gap-3">
        <SectionHeader
          title={t("home.nearby")}
          icon={IconMapPin}
          actionLabel={t("common.viewAll")}
          onAction={() => onOpenSearch({ sort: "nearest" })}
        />
        <ListState
          isEmpty={nearbyBusinesses.length === 0}
          skeleton="grid"
          emptyIcon={IconMapPin}
          emptyTitle={t("home.emptyCityTitle")}
          emptySubtitle={t("home.emptyCitySubtitle")}
          emptyActionLabel={t("home.changeLocation")}
          onEmptyAction={onOpenCityPicker}
        >
          <ul className="grid grid-cols-2 gap-3">
            {nearbyBusinesses.map((item) => {
              const { rating } = getBusinessRatingAndCount(db, item);
              return (
                <li key={item.id}>
                  <BusinessCard
                    name={item.name}
                    imageUrl={mediaUrl(item.coverUrl)}
                    rating={formatDecimal(rating)}
                    ratingLabel={t("common.ratingLabel", { rating: formatDecimal(rating) })}
                    distance={t("common.distance", { value: formatDecimal(item.distanceKm) })}
                    favorite={favorites.has(item.id)}
                    onToggleFavorite={() => onToggleFavorite(item.id)}
                    onOpen={() => onOpenBusiness(item.id)}
                    sharedCover={item.id === detailBusinessId}
                  />
                </li>
              );
            })}
          </ul>
        </ListState>
      </section>

      {topRatedBusinesses.length > 0 && (
        <section className="enter enter-6 flex flex-col gap-3">
          <SectionHeader
            title={t("home.topRated", { city: activeCity?.name ?? "" })}
            icon={IconStar}
            actionLabel={t("common.viewAll")}
            onAction={() => onOpenSearch({ sort: "topRated" })}
          />
          <ul className="grid grid-cols-2 gap-3">
            {topRatedBusinesses.map((item) => {
              const { rating } = getBusinessRatingAndCount(db, item);
              return (
                <li key={item.id}>
                  <BusinessCard
                    name={item.name}
                    imageUrl={mediaUrl(item.coverUrl)}
                    rating={formatDecimal(rating)}
                    ratingLabel={t("common.ratingLabel", { rating: formatDecimal(rating) })}
                    distance={t("common.distance", { value: formatDecimal(item.distanceKm) })}
                    favorite={favorites.has(item.id)}
                    onToggleFavorite={() => onToggleFavorite(item.id)}
                    onOpen={() => onOpenBusiness(item.id)}
                  />
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </main>
  );
}
