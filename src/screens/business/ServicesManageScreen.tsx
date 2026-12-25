import { IconBriefcase, IconEdit, IconPlus, IconTrash } from "@tabler/icons-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/base/Button";
import { Card } from "@/components/base/Card";
import { StatusBadge } from "@/components/base/StatusBadge";
import { Thumb } from "@/components/base/Thumb";
import { FormField } from "@/components/shared/FormField";
import { ListState } from "@/components/shared/ListState";
import { PageHeader } from "@/components/shared/PageHeader";
import { Sheet } from "@/components/shared/Sheet";
import { TextInput } from "@/components/shared/TextInput";
import { ToggleSwitch } from "@/components/shared/ToggleSwitch";
import { t } from "@/i18n";
import { formatDigits, formatNumber, toAsciiDigits } from "@/lib/format";
import { mediaUrl } from "@/lib/media";
import { businessService } from "@/services/api";
import { useDb } from "@/services/store";
import type { Service } from "@/types/domain";
import { cn } from "@/utils/cn";

const imagePresets = ["/media/services/makeup.jpg", "/media/services/nails.jpg", "/media/services/hair.jpg"];

interface ServicesManageScreenProps {
  businessId: string;
  onBack: () => void;
}

export function ServicesManageScreen({ businessId, onBack }: ServicesManageScreenProps) {
  const db = useDb();
  const services = db.services.filter((s) => s.businessId === businessId);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<Service | null>(null);
  const [name, setName] = useState("");
  const [duration, setDuration] = useState("60");
  const [price, setPrice] = useState("850000");
  const [imageUrl, setImageUrl] = useState(imagePresets[0]);
  const [active, setActive] = useState(true);

  const openNew = () => {
    setEditing(null);
    setName("");
    setDuration("60");
    setPrice("850000");
    setImageUrl(imagePresets[0]);
    setActive(true);
    setSheetOpen(true);
  };

  const openEdit = (svc: Service) => {
    setEditing(svc);
    setName(svc.name);
    setDuration(String(svc.durationMinutes));
    setPrice(String(svc.price));
    setImageUrl(svc.imageUrl);
    setActive(svc.active);
    setSheetOpen(true);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    businessService.upsertService(businessId, {
      id: editing?.id ?? `svc-${Date.now()}`,
      name: name.trim(),
      durationMinutes: Math.max(15, Number(toAsciiDigits(duration)) || 45),
      price: Math.max(0, Number(toAsciiDigits(price)) || 0),
      imageUrl,
      active,
    });
    setSheetOpen(false);
  };

  return (
    <main className="flex flex-col gap-5 px-4 pb-nav">
      <PageHeader
        title={t("manage.servicesPage.title")}
        onBack={onBack}
        trailing={
          <Button
            variant="primary"
            size="sm"
            onClick={openNew}
            iconStart={<IconPlus className="icon-sm" aria-hidden="true" />}
          >
            {t("common.add")}
          </Button>
        }
      />

      <ListState
        isEmpty={services.length === 0}
        skeleton="rows"
        emptyIcon={IconBriefcase}
        emptyTitle={t("manage.servicesPage.emptyTitle")}
        emptySubtitle={t("manage.servicesPage.emptySubtitle")}
        emptyActionLabel={t("manage.servicesPage.addBtn")}
        onEmptyAction={openNew}
      >
        <ul className="flex flex-col gap-2">
          {services.map((svc) => (
            <li key={svc.id}>
              <Card className="flex items-center gap-3 p-2.5">
                <Thumb src={mediaUrl(svc.imageUrl)} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <p className="truncate text-body font-bold text-text">{svc.name}</p>
                    <StatusBadge tone={svc.active ? "success" : "muted"}>
                      {t(svc.active ? "common.active" : "common.inactive")}
                    </StatusBadge>
                  </div>
                  <p className="text-small text-text-muted">
                    {t("common.minutes", { count: formatNumber(svc.durationMinutes) })} •{" "}
                    {t("common.price", { amount: formatNumber(svc.price) })}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    aria-label={t("common.edit")}
                    onClick={() => openEdit(svc)}
                    className="pressable flex size-10 items-center justify-center rounded-full bg-surface-2 text-primary"
                  >
                    <IconEdit className="icon-sm" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label={t("common.delete")}
                    onClick={() => businessService.deleteService(svc.id)}
                    className="pressable flex size-10 items-center justify-center rounded-full bg-danger-bg text-danger"
                  >
                    <IconTrash className="icon-sm" aria-hidden="true" />
                  </button>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      </ListState>

      <Sheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={t(editing ? "manage.servicesPage.editTitle" : "manage.servicesPage.addBtn")}
      >
        <form onSubmit={handleSubmit} className="flex flex-col gap-3.5 pb-4">
          <div className="flex gap-2">
            {imagePresets.map((src) => (
              <button
                key={src}
                type="button"
                onClick={() => setImageUrl(src)}
                className={cn("pressable rounded-sm p-0.5", imageUrl === src && "ring-2 ring-primary")}
              >
                <Thumb src={mediaUrl(src)} size="sm" />
              </button>
            ))}
          </div>

          <FormField label={t("manage.servicesPage.nameLabel")}>
            <TextInput
              placeholder={t("manage.servicesPage.namePlaceholder")}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </FormField>

          <div className="grid grid-cols-2 gap-2">
            <FormField label={t("manage.servicesPage.durationLabel")}>
              <TextInput
                dir="ltr"
                inputMode="numeric"
                value={formatDigits(duration)}
                onChange={(e) => setDuration(toAsciiDigits(e.target.value).replace(/\D/g, ""))}
              />
            </FormField>
            <FormField label={t("manage.servicesPage.priceLabel")}>
              <TextInput
                dir="ltr"
                inputMode="numeric"
                value={formatDigits(price)}
                onChange={(e) => setPrice(toAsciiDigits(e.target.value).replace(/\D/g, ""))}
              />
            </FormField>
          </div>

          <div className="flex items-center justify-between rounded-md bg-surface-2 px-3 py-2.5">
            <span className="text-body font-bold text-text">{t("manage.servicesPage.activeLabel")}</span>
            <ToggleSwitch checked={active} onChange={setActive} label={t("manage.servicesPage.activeLabel")} />
          </div>

          <Button type="submit" variant="cta" block>
            {t("common.save")}
          </Button>
        </form>
      </Sheet>
    </main>
  );
}
