import { IconCheck } from "@tabler/icons-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/base/Button";
import { Card } from "@/components/base/Card";
import { Chip } from "@/components/base/Chip";
import { Photo } from "@/components/base/Photo";
import { FormField } from "@/components/shared/FormField";
import { MapPinPicker } from "@/components/shared/MapPinPicker";
import { PageHeader } from "@/components/shared/PageHeader";
import { SelectField } from "@/components/shared/SelectField";
import { TextArea } from "@/components/shared/TextArea";
import { TextInput } from "@/components/shared/TextInput";
import { t } from "@/i18n";
import { formatPercent } from "@/lib/format";
import { mediaUrl } from "@/lib/media";
import { businessService } from "@/services/api";
import { useDb } from "@/services/store";
import type { Business, PaymentPolicy } from "@/types/domain";
import { cn } from "@/utils/cn";

const coverPresets = ["/media/businesses/aria-cover.jpg", "/media/businesses/sportlife-cover.jpg"];

interface BusinessOnboardingScreenProps {
  existingBusiness?: Business;
  onDone: (businessId: string) => void;
  onCancel?: () => void;
}

export function BusinessOnboardingScreen({ existingBusiness, onDone, onCancel }: BusinessOnboardingScreenProps) {
  const db = useDb();
  const activeProvinces = db.provinces.filter((p) => p.active);

  const [name, setName] = useState(existingBusiness?.name ?? "");
  const [categoryId, setCategoryId] = useState(
    existingBusiness?.categoryId ?? db.categories.find((c) => c.id !== "all")?.id ?? "barber",
  );
  const [about, setAbout] = useState(existingBusiness?.about ?? "");
  const [provinceId, setProvinceId] = useState(existingBusiness?.provinceId ?? activeProvinces[0]?.id ?? "");
  const [cityId, setCityId] = useState(existingBusiness?.cityId ?? "");
  const [neighborhoodId, setNeighborhoodId] = useState(existingBusiness?.neighborhoodId ?? "");
  const [address, setAddress] = useState(existingBusiness?.address ?? "");
  const [lat, setLat] = useState(existingBusiness?.lat ?? 35.701);
  const [lng, setLng] = useState(existingBusiness?.lng ?? 51.391);
  const [coverUrl, setCoverUrl] = useState(existingBusiness?.coverUrl ?? coverPresets[0]);
  const [paymentPolicy, setPaymentPolicy] = useState<PaymentPolicy>(existingBusiness?.paymentPolicy ?? "deposit");
  const [depositPercent, setDepositPercent] = useState(existingBusiness?.paymentPolicy === "deposit" ? existingBusiness.depositPercent : db.terms.defaultDeposit);
  const [error, setError] = useState("");

  const availableCities = db.cities.filter((c) => c.active && c.provinceId === provinceId);
  const resolvedCityId = availableCities.some((c) => c.id === cityId) ? cityId : availableCities[0]?.id ?? "";
  const availableNeighborhoods = db.neighborhoods.filter((n) => n.active && n.cityId === resolvedCityId);
  const resolvedNeighborhoodId = availableNeighborhoods.some((n) => n.id === neighborhoodId)
    ? neighborhoodId
    : availableNeighborhoods[0]?.id ?? "";

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !provinceId || !resolvedCityId || !resolvedNeighborhoodId || !address.trim()) {
      setError(t("manage.onboarding.requiredError"));
      return;
    }
    const saved = businessService.saveBusiness({
      id: existingBusiness?.id,
      name,
      categoryId,
      about,
      provinceId,
      cityId: resolvedCityId,
      neighborhoodId: resolvedNeighborhoodId,
      address,
      lat,
      lng,
      coverUrl,
      paymentPolicy,
      depositPercent,
    });
    onDone(saved.id);
  };

  return (
    <main className="flex flex-col gap-5 px-4 pb-safe">
      <PageHeader
        title={t(existingBusiness ? "manage.onboarding.editTitle" : "manage.onboarding.title")}
        subtitle={t("manage.onboarding.subtitle")}
        onBack={onCancel}
      />

      <form onSubmit={handleSubmit} className="flex flex-col gap-4 pb-6">
        <Card className="flex flex-col gap-3 p-4">
          <FormField label={t("manage.onboarding.nameLabel")}>
            <TextInput
              placeholder={t("manage.onboarding.namePlaceholder")}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </FormField>

          <FormField label={t("manage.onboarding.categoryLabel")}>
            <SelectField value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
              {db.categories
                .filter((c) => c.id !== "all")
                .map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
            </SelectField>
          </FormField>

          <FormField label={t("manage.onboarding.aboutLabel")}>
            <TextArea
              rows={3}
              placeholder={t("manage.onboarding.aboutPlaceholder")}
              value={about}
              onChange={(e) => setAbout(e.target.value)}
            />
          </FormField>

          <div className="grid grid-cols-2 gap-2">
            {coverPresets.map((src) => (
              <button
                key={src}
                type="button"
                onClick={() => setCoverUrl(src)}
                className={cn("pressable overflow-hidden rounded-md", coverUrl === src && "ring-2 ring-primary")}
              >
                <Photo src={mediaUrl(src)} className="aspect-3/2 w-full" />
              </button>
            ))}
          </div>
        </Card>

        <Card className="flex flex-col gap-3 p-4">
          <FormField label={t("manage.onboarding.provinceLabel")}>
            <SelectField
              value={provinceId}
              onChange={(e) => {
                setProvinceId(e.target.value);
                setCityId("");
                setNeighborhoodId("");
              }}
            >
              {activeProvinces.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </SelectField>
          </FormField>

          <div className="grid grid-cols-2 gap-2">
            <FormField label={t("manage.onboarding.cityLabel")}>
              <SelectField
                value={resolvedCityId}
                onChange={(e) => {
                  setCityId(e.target.value);
                  setNeighborhoodId("");
                }}
              >
                {availableCities.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </SelectField>
            </FormField>

            <FormField label={t("manage.onboarding.neighborhoodLabel")}>
              <SelectField value={resolvedNeighborhoodId} onChange={(e) => setNeighborhoodId(e.target.value)}>
                {availableNeighborhoods.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.name}
                  </option>
                ))}
              </SelectField>
            </FormField>
          </div>

          <FormField label={t("manage.onboarding.addressLabel")}>
            <TextInput
              placeholder={t("manage.onboarding.addressPlaceholder")}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
          </FormField>

          <MapPinPicker
            lat={lat}
            lng={lng}
            label={t("manage.onboarding.mapLabel")}
            onChange={(nextLat, nextLng) => {
              setLat(nextLat);
              setLng(nextLng);
            }}
          />
        </Card>

        <Card className="flex flex-col gap-3 p-4">
          <FormField label={t("manage.onboarding.policyLabel")}>
            <div className="flex flex-wrap gap-2">
              {(["none", "deposit", "full"] as const).map((policy) => (
                <Chip key={policy} selected={paymentPolicy === policy} onClick={() => setPaymentPolicy(policy)}>
                  {t(
                    policy === "none"
                      ? "manage.financePage.policyNone"
                      : policy === "deposit"
                        ? "manage.financePage.policyDeposit"
                        : "manage.financePage.policyFull",
                  )}
                </Chip>
              ))}
            </div>
          </FormField>
          {paymentPolicy === "deposit" && (
            <FormField label={t("manage.financePage.depositPercentLabel")}>
              <SelectField value={depositPercent} onChange={(e) => setDepositPercent(Number(e.target.value))}>
                {Array.from({length:db.terms.maxDeposit-db.terms.minDeposit+1},(_,i)=>db.terms.minDeposit+i).map((pct) => (
                  <option key={pct} value={pct}>
                    {formatPercent(pct)}
                  </option>
                ))}
              </SelectField>
            </FormField>
          )}
        </Card>

        {error && <p className="text-small font-bold text-danger">{error}</p>}

        <Button
          type="submit"
          variant="cta"
          size="lg"
          block
          iconStart={<IconCheck className="icon-md" aria-hidden="true" />}
        >
          {t(existingBusiness ? "manage.onboarding.submitSave" : "manage.onboarding.submitCreate")}
        </Button>
      </form>
    </main>
  );
}
