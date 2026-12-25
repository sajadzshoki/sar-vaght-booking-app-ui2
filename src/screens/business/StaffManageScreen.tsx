import { IconPlus, IconUsers } from "@tabler/icons-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/base/Button";
import { Card } from "@/components/base/Card";
import { Chip } from "@/components/base/Chip";
import { StatusBadge } from "@/components/base/StatusBadge";
import { Thumb } from "@/components/base/Thumb";
import { FormField } from "@/components/shared/FormField";
import { ListState } from "@/components/shared/ListState";
import { PageHeader } from "@/components/shared/PageHeader";
import { Sheet } from "@/components/shared/Sheet";
import { TextInput } from "@/components/shared/TextInput";
import { ToggleSwitch } from "@/components/shared/ToggleSwitch";
import { t } from "@/i18n";
import { formatDigits, toAsciiDigits } from "@/lib/format";
import { mediaUrl } from "@/lib/media";
import { businessService } from "@/services/api";
import { useDb } from "@/services/store";

interface StaffManageScreenProps {
  businessId: string;
  onBack: () => void;
}

export function StaffManageScreen({ businessId, onBack }: StaffManageScreenProps) {
  const db = useDb();
  const staffList = db.staff.filter((s) => s.businessId === businessId);
  const services = db.services.filter((s) => s.businessId === businessId && s.active);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [name, setName] = useState("");
  const [roleTitle, setRoleTitle] = useState("");
  const [phone, setPhone] = useState("");
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);
  const [canManage, setCanManage] = useState(true);

  const openNew = () => {
    setName("");
    setRoleTitle("");
    setPhone("");
    setSelectedServiceIds(services.map((s) => s.id));
    setCanManage(true);
    setSheetOpen(true);
  };

  const toggleServiceId = (id: string) => {
    setSelectedServiceIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    businessService.upsertStaff(businessId, {
      id: `staff-${Date.now()}`,
      name: name.trim(),
      roleTitle: roleTitle.trim() || t("auth.roles.staff"),
      phone: toAsciiDigits(phone).trim() || "09120001122",
      avatarUrl: "/media/customers/maryam.jpg",
      serviceIds: selectedServiceIds,
      canManageAppointments: canManage,
      active: true,
    });
    setSheetOpen(false);
  };

  return (
    <main className="flex flex-col gap-5 px-4 pb-nav">
      <PageHeader
        title={t("manage.staffPage.title")}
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
        isEmpty={staffList.length === 0}
        skeleton="cards"
        emptyIcon={IconUsers}
        emptyTitle={t("manage.staffPage.emptyTitle")}
        emptySubtitle={t("manage.staffPage.emptySubtitle")}
        emptyActionLabel={t("manage.staffPage.addBtn")}
        onEmptyAction={openNew}
      >
        <ul className="flex flex-col gap-3">
          {staffList.map((member) => (
            <li key={member.id}>
              <Card className="flex flex-col gap-3 p-3.5">
                <div className="flex items-center gap-3">
                  <Thumb src={mediaUrl(member.avatarUrl)} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-body font-bold text-text">{member.name}</p>
                    <p className="text-small text-text-muted">
                      {member.roleTitle} • {formatDigits(member.phone)}
                    </p>
                  </div>
                  <StatusBadge tone={member.canManageAppointments ? "success" : "muted"}>
                    {t(member.canManageAppointments ? "manage.staffPage.permissionOn" : "manage.staffPage.permissionOff")}
                  </StatusBadge>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-border pt-2.5">
                  <span className="text-small text-text-muted">{t("manage.staffPage.permissionLabel")}</span>
                  <ToggleSwitch
                    checked={member.canManageAppointments}
                    onChange={() => businessService.toggleStaffPermission(member.id)}
                    label={member.name}
                  />
                </div>
              </Card>
            </li>
          ))}
        </ul>
      </ListState>

      <Sheet open={sheetOpen} onClose={() => setSheetOpen(false)} title={t("manage.staffPage.addBtn")}>
        <form onSubmit={handleSubmit} className="flex flex-col gap-3.5 pb-4">
          <FormField label={t("manage.staffPage.nameLabel")}>
            <TextInput
              placeholder={t("manage.staffPage.namePlaceholder")}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </FormField>
          <FormField label={t("manage.staffPage.roleLabel")}>
            <TextInput
              placeholder={t("manage.staffPage.rolePlaceholder")}
              value={roleTitle}
              onChange={(e) => setRoleTitle(e.target.value)}
            />
          </FormField>
          <FormField label={t("manage.staffPage.phoneLabel")}>
            <TextInput
              type="tel"
              dir="ltr"
              placeholder={t("auth.phonePlaceholder")}
              value={formatDigits(phone)}
              onChange={(e) => setPhone(toAsciiDigits(e.target.value))}
            />
          </FormField>

          {services.length > 0 && (
            <FormField label={t("manage.staffPage.servicesLabel")}>
              <div className="flex flex-wrap gap-1.5">
                {services.map((svc) => (
                  <Chip
                    key={svc.id}
                    selected={selectedServiceIds.includes(svc.id)}
                    onClick={() => toggleServiceId(svc.id)}
                  >
                    {svc.name}
                  </Chip>
                ))}
              </div>
            </FormField>
          )}

          <div className="flex items-center justify-between rounded-md bg-surface-2 px-3 py-2.5">
            <span className="text-small font-bold text-text">{t("manage.staffPage.permissionLabel")}</span>
            <ToggleSwitch checked={canManage} onChange={setCanManage} label={t("manage.staffPage.permissionLabel")} />
          </div>

          <Button type="submit" variant="cta" block>
            {t("common.save")}
          </Button>
        </form>
      </Sheet>
    </main>
  );
}
