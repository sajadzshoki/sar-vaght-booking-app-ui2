import { t, type MessageKey } from "@/i18n";
import { formatDecimal, formatNumber, normalizeSearchText, toTehranDateKey } from "@/lib/format";
import { getBusinessRatingAndCount, getDayTimeSlots, isBusinessOpenAt } from "@/services/queries";
import type { AmenityKey, Business, SarVaghtDb } from "@/types/domain";

export type SortKey = "nearest" | "rating" | "reviews" | "cheapest";
export type DepositFilter = "any" | "required" | "free";

/** Every constraint is off in the neutral state; `defaultFilters` starts from the user's city. */
export interface SearchFilterState {
  categoryId: string;
  cityId: string;
  neighborhoodId: string;
  maxDistance: number;
  minRating: number;
  minPrice: number;
  maxPrice: number;
  openNow: boolean;
  availableDate: string;
  onlineBooking: boolean;
  deposit: DepositFilter;
  amenities: AmenityKey[];
  sort: SortKey;
}

export function defaultFilters(cityId: string, neighborhoodId?: string | null): SearchFilterState {
  return {
    categoryId: "",
    cityId,
    neighborhoodId: neighborhoodId ?? "",
    maxDistance: 0,
    minRating: 0,
    minPrice: 0,
    maxPrice: 0,
    openNow: false,
    availableDate: "",
    onlineBooking: false,
    deposit: "any",
    amenities: [],
    sort: "nearest",
  };
}

/** Cheapest active service of a business, or null when it sells nothing yet. */
export function cheapestService(db: SarVaghtDb, businessId: string): number | null {
  const prices = db.services.filter((s) => s.businessId === businessId && s.active).map((s) => s.price);
  return prices.length ? Math.min(...prices) : null;
}

/** Any free slot on the chosen day, judged with the shortest service so it is fair to every business. */
export function hasAvailability(db: SarVaghtDb, business: Business, dateKey: string): boolean {
  const services = db.services.filter((s) => s.businessId === business.id && s.active);
  if (!services.length) return false;
  const shortest = services.reduce((m, s) => (s.durationMinutes < m.durationMinutes ? s : m), services[0]);
  return getDayTimeSlots(db, business.id, dateKey, shortest.durationMinutes, shortest.id).some(
    (slot) => slot.available,
  );
}

export function matchFilters(db: SarVaghtDb, business: Business, f: SearchFilterState): boolean {
  if (business.status !== "active") return false;
  if (f.categoryId && business.categoryId !== f.categoryId) return false;
  if (f.cityId && business.cityId !== f.cityId) return false;
  if (f.neighborhoodId && business.neighborhoodId !== f.neighborhoodId) return false;
  if (f.maxDistance && business.distanceKm > f.maxDistance) return false;
  if (f.minRating && getBusinessRatingAndCount(db, business).rating < f.minRating) return false;
  if (f.openNow && !isBusinessOpenAt(business, db.serverTime)) return false;
  if (f.onlineBooking && !business.amenities.includes("online_booking")) return false;
  if (f.deposit === "required" && business.paymentPolicy !== "deposit") return false;
  if (f.deposit === "free" && business.paymentPolicy === "deposit") return false;
  for (const amenity of f.amenities) if (!business.amenities.includes(amenity)) return false;
  const price = cheapestService(db, business.id);
  if (f.minPrice && (price === null || price < f.minPrice)) return false;
  if (f.maxPrice && (price === null || price > f.maxPrice)) return false;
  if (f.availableDate && !hasAvailability(db, business, f.availableDate)) return false;
  return true;
}

/** Free-text match across name, category, neighborhood, address and service titles. */
export function matchesQuery(db: SarVaghtDb, business: Business, raw: string): boolean {
  const query = normalizeSearchText(raw);
  if (!query) return true;
  const area = db.neighborhoods.find((n) => n.id === business.neighborhoodId)?.name ?? "";
  const services = db.services
    .filter((s) => s.businessId === business.id)
    .map((s) => s.name)
    .join(" ");
  return normalizeSearchText([business.name, business.category, area, business.address, services].join(" ")).includes(
    query,
  );
}

/** Applies every constraint and the requested ordering; "most reviewed" is the platform's review count. */
export function filterBusinesses(db: SarVaghtDb, list: Business[], f: SearchFilterState): Business[] {
  const rows = list.filter((business) => matchFilters(db, business, f));
  const byRating = (a: Business, b: Business) =>
    getBusinessRatingAndCount(db, b).rating - getBusinessRatingAndCount(db, a).rating;
  const byReviews = (a: Business, b: Business) =>
    getBusinessRatingAndCount(db, b).reviewCount - getBusinessRatingAndCount(db, a).reviewCount;
  const byPrice = (a: Business, b: Business) => {
    const pa = cheapestService(db, a.id);
    const pb = cheapestService(db, b.id);
    if (pa === null) return 1;
    if (pb === null) return -1;
    return pa - pb;
  };
  const byDistance = (a: Business, b: Business) => a.distanceKm - b.distanceKm;
  const sorters: Record<SortKey, (a: Business, b: Business) => number> = {
    nearest: byDistance,
    rating: byRating,
    reviews: byReviews,
    cheapest: byPrice,
  };
  return [...rows].sort((a, b) => {
    const primary = sorters[f.sort](a, b);
    return primary || byDistance(a, b);
  });
}

export interface FilterChip {
  key: string;
  label: string;
  patch: Partial<SearchFilterState>;
}

const dateLabel = (dateKey: string) => {
  const today = toTehranDateKey(new Date().toISOString());
  const tomorrow = toTehranDateKey(new Date(Date.now() + 86_400_000).toISOString());
  if (dateKey === today) return t("common.today");
  if (dateKey === tomorrow) return t("common.tomorrow");
  return new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
    day: "numeric",
    month: "long",
    timeZone: "Asia/Tehran",
  }).format(new Date(`${dateKey}T12:00:00+03:30`));
};

export const sortLabels: Record<SortKey, string> = {
  nearest: t("search.sortNearest"),
  rating: t("search.sortTopRated"),
  reviews: t("search.sortReviews"),
  cheapest: t("search.sortCheapest"),
};

/** Active constraints as removable chips; each patch returns exactly that filter to neutral. */
export function activeChips(db: SarVaghtDb, f: SearchFilterState): FilterChip[] {
  const chips: FilterChip[] = [];
  const category = db.categories.find((c) => c.id === f.categoryId);
  const city = db.cities.find((c) => c.id === f.cityId);
  const neighborhood = db.neighborhoods.find((n) => n.id === f.neighborhoodId);

  if (f.categoryId) chips.push({ key: "category", label: category?.name ?? "", patch: { categoryId: "" } });
  if (f.cityId) chips.push({ key: "city", label: city?.name ?? "", patch: { cityId: "" } });
  if (f.neighborhoodId)
    chips.push({ key: "neighborhood", label: neighborhood?.name ?? "", patch: { neighborhoodId: "" } });
  if (f.maxDistance)
    chips.push({
      key: "distance",
      label: t("search.chipDistance", { value: formatDecimal(f.maxDistance) }),
      patch: { maxDistance: 0 },
    });
  if (f.minRating)
    chips.push({
      key: "rating",
      label: t("search.chipRating", { value: formatDecimal(f.minRating) }),
      patch: { minRating: 0 },
    });
  if (f.minPrice || f.maxPrice)
    chips.push({
      key: "price",
      label:
        f.minPrice && f.maxPrice
          ? t("search.chipPrice", {
              min: t("common.price", { amount: formatNumber(f.minPrice) }),
              max: t("common.price", { amount: formatNumber(f.maxPrice) }),
            })
          : f.minPrice
            ? t("search.chipPriceMin", { amount: t("common.price", { amount: formatNumber(f.minPrice) }) })
            : t("search.chipPriceMax", { amount: t("common.price", { amount: formatNumber(f.maxPrice) }) }),
      patch: { minPrice: 0, maxPrice: 0 },
    });
  if (f.openNow) chips.push({ key: "open", label: t("search.openNow"), patch: { openNow: false } });
  if (f.availableDate)
    chips.push({
      key: "date",
      label: t("search.chipAvailable", { date: dateLabel(f.availableDate) }),
      patch: { availableDate: "" },
    });
  if (f.onlineBooking)
    chips.push({ key: "online", label: t("search.onlineBooking"), patch: { onlineBooking: false } });
  if (f.deposit !== "any")
    chips.push({
      key: "deposit",
      label: t(f.deposit === "required" ? "search.depositRequired" : "search.depositFree"),
      patch: { deposit: "any" },
    });
  for (const amenity of f.amenities)
    chips.push({
      key: `amenity-${amenity}`,
      label: t(`business.amenities.${amenity}` as MessageKey),
      patch: { amenities: f.amenities.filter((a) => a !== amenity) },
    });
  if (f.sort !== "nearest") chips.push({ key: "sort", label: sortLabels[f.sort], patch: { sort: "nearest" } });
  return chips;
}
