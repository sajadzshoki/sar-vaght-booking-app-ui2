import { IconCheck } from "@tabler/icons-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/base/Button";
import { Chip } from "@/components/base/Chip";
import { FormField } from "@/components/shared/FormField";
import { SelectField } from "@/components/shared/SelectField";
import { Sheet } from "@/components/shared/Sheet";
import { TextInput } from "@/components/shared/TextInput";
import { t } from "@/i18n";
import {
  formatClockString,
  formatDigits,
  formatJalaliDayMonth,
  formatNumber,
  getUpcomingDateKeys,
  toAsciiDigits,
} from "@/lib/format";
import { bookingService } from "@/services/api";
import { getDayTimeSlots } from "@/services/queries";
import { pushToast, useDb } from "@/services/store";
import { cn } from "@/utils/cn";

interface ManualBookingSheetProps {
  open: boolean;
  onClose: () => void;
  businessId: string;
  lockedStaffId?: string;
  initialCustomerName?: string;
  initialCustomerPhone?: string;
}

export function ManualBookingSheet({
  open,
  onClose,
  businessId,
  lockedStaffId,
  initialCustomerName = "",
  initialCustomerPhone = "",
}: ManualBookingSheetProps) {
  const db = useDb();
  const services = db.services.filter((s) => s.businessId === businessId && s.active);
  const allStaff = db.staff.filter((s) => s.businessId === businessId && s.active);
  const days = getUpcomingDateKeys(db.serverTime, 7);

  const [customerName, setCustomerName] = useState(initialCustomerName);
  const [customerPhone, setCustomerPhone] = useState(initialCustomerPhone);
  const [serviceId, setServiceId] = useState(services[0]?.id ?? "");
  const [staffId, setStaffId] = useState(lockedStaffId ?? allStaff[0]?.id ?? "");
  const [dateKey, setDateKey] = useState(days[0]?.dateKey ?? "");
  const [startsAt, setStartsAt] = useState("");
  const [error, setError] = useState("");

  const activeService = services.find((s) => s.id === serviceId) ?? services[0];
  const slots = activeService
    ? getDayTimeSlots(db, businessId, dateKey, activeService.durationMinutes, activeService.id, staffId || undefined)
    : [];

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (!customerName.trim() || !activeService || !startsAt) {
      setError(t("manage.manualBooking.validationError"));
      return;
    }
    const res = bookingService.createAppointment({
      businessId,
      serviceId: activeService.id,
      staffId: staffId || undefined,
      startsAt,
      source: "manual",
      manualCustomerName: customerName.trim(),
      manualCustomerPhone: toAsciiDigits(customerPhone),
    });
    if (!res.ok) {
      setError(t(res.errorKey));
      return;
    }
    pushToast({ title: t("manage.manualBooking.success"), tone: "success" });
    setCustomerName("");
    setCustomerPhone("");
    setStartsAt("");
    onClose();
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t("manage.manualBooking.title")}
      subtitle={t("manage.manualBooking.subtitle")}
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-3.5 pb-4">
        <FormField label={t("manage.manualBooking.customerName")}>
          <TextInput
            placeholder={t("manage.manualBooking.customerNamePlaceholder")}
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
          />
        </FormField>

        <FormField label={t("manage.manualBooking.customerPhone")}>
          <TextInput
            type="tel"
            dir="ltr"
            placeholder={t("auth.phonePlaceholder")}
            value={formatDigits(customerPhone)}
            onChange={(e) => setCustomerPhone(toAsciiDigits(e.target.value))}
          />
        </FormField>

        <FormField label={t("manage.manualBooking.service")}>
          <SelectField
            value={serviceId}
            onChange={(e) => {
              setServiceId(e.target.value);
              setStartsAt("");
            }}
          >
            {services.map((svc) => (
              <option key={svc.id} value={svc.id}>
                {svc.name} ({t("common.minutes", { count: formatNumber(svc.durationMinutes) })})
              </option>
            ))}
          </SelectField>
        </FormField>

        {!lockedStaffId && allStaff.length > 0 && (
          <FormField label={t("manage.manualBooking.staff")}>
            <SelectField
              value={staffId}
              onChange={(e) => {
                setStaffId(e.target.value);
                setStartsAt("");
              }}
            >
              <option value="">{t("booking.anyStaff")}</option>
              {allStaff.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name}
                </option>
              ))}
            </SelectField>
          </FormField>
        )}

        <FormField label={t("manage.manualBooking.day")}>
          <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
            {days.map((d, idx) => (
              <Chip
                key={d.dateKey}
                selected={dateKey === d.dateKey}
                onClick={() => {
                  setDateKey(d.dateKey);
                  setStartsAt("");
                }}
              >
                {idx === 0 ? t("common.today") : formatJalaliDayMonth(d.iso)}
              </Chip>
            ))}
          </div>
        </FormField>

        <FormField label={t("manage.manualBooking.time")} error={error || undefined}>
          <div className="grid grid-cols-3 gap-2">
            {slots.slice(0, 9).map((slot) => (
              <button
                key={slot.startsAt}
                type="button"
                disabled={!slot.available}
                onClick={() => setStartsAt(slot.startsAt)}
                className={cn(
                  "pressable min-h-11 rounded-md border text-small shadow-card",
                  !slot.available && "cursor-not-allowed bg-surface-2 opacity-45",
                  slot.available && startsAt !== slot.startsAt && "border-border bg-gradient-card text-text",
                  startsAt === slot.startsAt && "border-primary bg-primary-strong font-bold text-on-primary",
                )}
              >
                {formatClockString(slot.time)}
              </button>
            ))}
          </div>
        </FormField>

        <Button
          type="submit"
          variant="cta"
          size="lg"
          block
          iconStart={<IconCheck className="icon-md" aria-hidden="true" />}
        >
          {t("manage.manualBooking.submit")}
        </Button>
      </form>
    </Sheet>
  );
}
