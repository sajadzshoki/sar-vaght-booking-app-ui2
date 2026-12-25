import { useState, type ChangeEvent } from "react";
import { Button } from "@/components/base/Button";
import { Chip } from "@/components/base/Chip";
import { FormField } from "@/components/shared/FormField";
import { SelectField } from "@/components/shared/SelectField";
import { Sheet } from "@/components/shared/Sheet";
import { TextInput } from "@/components/shared/TextInput";
import { ToggleSwitch } from "@/components/shared/ToggleSwitch";
import { t } from "@/i18n";
import { formatDigits, formatDecimal, formatNumber, getUpcomingDateKeys, toAsciiDigits } from "@/lib/format";
import {
  activeChips,
  defaultFilters,
  filterBusinesses,
  sortLabels,
  type SearchFilterState,
  type SortKey,
} from "@/lib/searchFilter";
import { useDb } from "@/services/store";

interface FilterSheetProps {
  open: boolean;
  value: SearchFilterState;
  onApply: (next: SearchFilterState) => void;
  onClose: () => void;
}

const distances = [0, 0.5, 1, 2, 5, 10];
const ratings = [0, 3, 4, 4.5];
const sorts: SortKey[] = ["nearest", "rating", "reviews", "cheapest"];
const amenityKeys = ["online_booking", "card_payment", "refreshments", "wifi", "parking"] as const;

/**
 * Bottom sheet holding every search constraint. It stays closed by returning null,
 * so the draft below always mounts from the applied filters — no state reset in an effect.
 */
export function FilterSheet(props: FilterSheetProps) {
  if (!props.open) return null;
  return <FilterForm {...props} />;
}

function FilterForm({ value, onApply, onClose }: Omit<FilterSheetProps, "open">) {
  const db = useDb();
  const [pending, setPending] = useState<SearchFilterState>(value);

  const patch = (next: Partial<SearchFilterState>) => setPending((current) => ({ ...current, ...next }));
  const count = filterBusinesses(db, db.businesses, pending).length;
  const chips = activeChips(db, pending);
  const days = getUpcomingDateKeys(db.serverTime, 7);
  const cities = db.cities.filter((c) => c.active);
  const neighborhoods = db.neighborhoods.filter(
    (n) => n.active && (!pending.cityId || n.cityId === pending.cityId),
  );
  const categories = db.categories.filter((c) => c.id === "all" || c.active !== false);
  const deposits: { id: SearchFilterState["deposit"]; label: string }[] = [
    { id: "any", label: t("search.depositAny") },
    { id: "required", label: t("search.depositRequired") },
    { id: "free", label: t("search.depositFree") },
  ];
  const priceField = (key: "minPrice" | "maxPrice") => ({
    value: pending[key] ? formatDigits(String(pending[key])) : "",
    onChange: (event: ChangeEvent<HTMLInputElement>) =>
      patch({ [key]: Number(toAsciiDigits(event.target.value).replace(/\D/g, "")) || 0 }),
  });

  return (
    <Sheet
      open
      onClose={onClose}
      title={t("search.filterTitle")}
      subtitle={t("search.resultsAll", { count: formatNumber(count) })}
      footer={
        <>
          <Button
            variant="soft"
            onClick={() => setPending({ ...defaultFilters("", ""), sort: pending.sort })}
            disabled={!chips.length}
          >
            {t("search.clearAll")}
          </Button>
          <Button variant="cta" className="flex-1" onClick={() => onApply(pending)}>
            {t("search.apply", { count: formatNumber(count) })}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-5 pb-4">
        <FormField label={t("home.categories")}>
          <div className="flex flex-wrap gap-2">
            {categories.map((category) => (
              <Chip
                key={category.id}
                selected={pending.categoryId === (category.id === "all" ? "" : category.id)}
                onClick={() => patch({ categoryId: category.id === "all" ? "" : category.id })}
              >
                {category.name}
              </Chip>
            ))}
          </div>
        </FormField>

        <div className="grid gap-3 sm:grid-cols-2">
          <FormField label={t("cityPicker.cityLabel")}>
            <SelectField
              aria-label={t("cityPicker.cityLabel")}
              value={pending.cityId}
              onChange={(event) => patch({ cityId: event.target.value, neighborhoodId: "" })}
            >
              <option value="">{t("search.anyCity")}</option>
              {cities.map((city) => (
                <option key={city.id} value={city.id}>
                  {city.name}
                </option>
              ))}
            </SelectField>
          </FormField>
          <FormField label={t("cityPicker.neighborhoodLabel")}>
            <SelectField
              aria-label={t("cityPicker.neighborhoodLabel")}
              value={pending.neighborhoodId}
              disabled={!neighborhoods.length}
              onChange={(event) => patch({ neighborhoodId: event.target.value })}
            >
              <option value="">{t("search.anyNeighborhood")}</option>
              {neighborhoods.map((area) => (
                <option key={area.id} value={area.id}>
                  {area.name}
                </option>
              ))}
            </SelectField>
          </FormField>
        </div>

        <FormField label={t("search.distance")}>
          <div className="flex flex-wrap gap-2">
            {distances.map((distance) => (
              <Chip
                key={distance}
                selected={pending.maxDistance === distance}
                onClick={() => patch({ maxDistance: distance })}
              >
                {distance ? t("search.chipDistance", { value: formatDecimal(distance) }) : t("search.any")}
              </Chip>
            ))}
          </div>
        </FormField>

        <FormField label={t("search.minRating")}>
          <div className="flex flex-wrap gap-2">
            {ratings.map((rating) => (
              <Chip
                key={rating}
                selected={pending.minRating === rating}
                onClick={() => patch({ minRating: rating })}
              >
                {rating ? t("search.chipRating", { value: formatDecimal(rating) }) : t("search.any")}
              </Chip>
            ))}
          </div>
        </FormField>

        <div className="grid gap-3 sm:grid-cols-2">
          <FormField label={t("search.priceMin")}>
            <TextInput inputMode="numeric" dir="ltr" placeholder="0" {...priceField("minPrice")} />
          </FormField>
          <FormField label={t("search.priceMax")}>
            <TextInput inputMode="numeric" dir="ltr" placeholder="0" {...priceField("maxPrice")} />
          </FormField>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md bg-surface-2 px-3.5 py-3">
          <span className="text-body font-bold text-text">{t("search.openNow")}</span>
          <ToggleSwitch
            label={t("search.openNow")}
            checked={pending.openNow}
            onChange={(openNow) => patch({ openNow })}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md bg-surface-2 px-3.5 py-3">
          <span className="text-body font-bold text-text">{t("search.onlineBooking")}</span>
          <ToggleSwitch
            label={t("search.onlineBooking")}
            checked={pending.onlineBooking}
            onChange={(onlineBooking) => patch({ onlineBooking })}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-body font-bold text-text">{t("search.availability")}</span>
          <ToggleSwitch
            label={t("search.availability")}
            checked={!!pending.availableDate}
            onChange={(on) => patch({ availableDate: on ? days[0].dateKey : "" })}
          />
        </div>
        {pending.availableDate && (
          <FormField label={t("search.availabilityDay")}>
            <SelectField
              aria-label={t("search.availabilityDay")}
              value={pending.availableDate}
              onChange={(event) => patch({ availableDate: event.target.value })}
            >
              {days.map((day, index) => (
                <option key={day.dateKey} value={day.dateKey}>
                  {index === 0 ? t("common.today") : index === 1 ? t("common.tomorrow") : day.dateKey}
                </option>
              ))}
            </SelectField>
          </FormField>
        )}

        <FormField label={t("search.depositLabel")}>
          <div className="flex flex-wrap gap-2">
            {deposits.map((option) => (
              <Chip
                key={option.id}
                selected={pending.deposit === option.id}
                onClick={() => patch({ deposit: option.id })}
              >
                {option.label}
              </Chip>
            ))}
          </div>
        </FormField>

        <FormField label={t("search.amenitiesLabel")}>
          <div className="flex flex-wrap gap-2">
            {amenityKeys.map((amenity) => {
              const active = pending.amenities.includes(amenity);
              return (
                <Chip
                  key={amenity}
                  selected={active}
                  onClick={() =>
                    patch({
                      amenities: active
                        ? pending.amenities.filter((a) => a !== amenity)
                        : [...pending.amenities, amenity],
                    })
                  }
                >
                  {t(`business.amenities.${amenity}`)}
                </Chip>
              );
            })}
          </div>
        </FormField>

        <FormField label={t("search.sortLabel")}>
          <div className="flex flex-wrap gap-2">
            {sorts.map((sort) => (
              <Chip key={sort} selected={pending.sort === sort} onClick={() => patch({ sort })}>
                {sortLabels[sort]}
              </Chip>
            ))}
          </div>
        </FormField>
      </div>
    </Sheet>
  );
}
