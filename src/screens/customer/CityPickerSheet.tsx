import { IconCheck, IconMapPin } from "@tabler/icons-react";
import { useState } from "react";
import { Button } from "@/components/base/Button";
import { Chip } from "@/components/base/Chip";
import { FormField } from "@/components/shared/FormField";
import { Sheet } from "@/components/shared/Sheet";
import { t } from "@/i18n";
import { customerService } from "@/services/api";
import { useDb } from "@/services/store";

interface CityPickerSheetProps {
  open: boolean;
  onClose: () => void;
}

export function CityPickerSheet({ open, onClose }: CityPickerSheetProps) {
  const db = useDb();
  const [cityId, setCityId] = useState(db.selectedCityId);
  const [neighborhoodId, setNeighborhoodId] = useState<string | null>(db.selectedNeighborhoodId);

  const activeCities = db.cities.filter((c) => c.active);
  const currentCity = activeCities.find((c) => c.id === cityId) ?? activeCities[0];
  const neighborhoods = db.neighborhoods.filter((n) => n.active && n.cityId === currentCity?.id);

  const handleApply = () => {
    if (currentCity) {
      customerService.setLocation(currentCity.id, neighborhoodId);
    }
    onClose();
  };

  return (
    <Sheet open={open} onClose={onClose} title={t("cityPicker.title")} subtitle={t("cityPicker.subtitle")}>
      <div className="flex flex-col gap-4 pb-4">
        <FormField label={t("cityPicker.cityLabel")}>
          <div className="flex flex-wrap gap-2">
            {activeCities.map((city) => (
              <Chip
                key={city.id}
                selected={city.id === currentCity?.id}
                icon={<IconMapPin className="icon-sm text-primary" aria-hidden="true" />}
                onClick={() => {
                  setCityId(city.id);
                  setNeighborhoodId(null);
                }}
              >
                {city.name}
              </Chip>
            ))}
          </div>
        </FormField>

        <FormField label={t("cityPicker.neighborhoodLabel")}>
          <div className="flex flex-wrap gap-2">
            <Chip selected={neighborhoodId === null} onClick={() => setNeighborhoodId(null)}>
              {t("cityPicker.allNeighborhoods", { city: currentCity?.name ?? "" })}
            </Chip>
            {neighborhoods.map((nb) => (
              <Chip key={nb.id} selected={neighborhoodId === nb.id} onClick={() => setNeighborhoodId(nb.id)}>
                {nb.name}
              </Chip>
            ))}
          </div>
        </FormField>

        <Button
          variant="cta"
          size="lg"
          block
          onClick={handleApply}
          iconStart={<IconCheck className="icon-md" aria-hidden="true" />}
        >
          {t("cityPicker.apply")}
        </Button>
      </div>
    </Sheet>
  );
}
