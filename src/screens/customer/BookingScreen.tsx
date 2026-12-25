import {
  IconArrowLeft,
  IconCalendarEvent,
  IconCheck,
  IconClock,
  IconDiscount,
  IconUser,
} from "@tabler/icons-react";
import { useState } from "react";
import { Button } from "@/components/base/Button";
import { Card } from "@/components/base/Card";
import { Chip } from "@/components/base/Chip";
import { ListRow } from "@/components/base/ListRow";
import { StatusBadge } from "@/components/base/StatusBadge";
import { Thumb } from "@/components/base/Thumb";
import { FormField } from "@/components/shared/FormField";
import { ListState } from "@/components/shared/ListState";
import { PageHeader } from "@/components/shared/PageHeader";
import { TextArea } from "@/components/shared/TextArea";
import { TextInput } from "@/components/shared/TextInput";
import { t } from "@/i18n";
import {
  formatClockString,
  formatJalaliDayMonth,
  formatJalaliWeekday,
  formatNumber,
  formatPercent,
  formatTime,
  getUpcomingDateKeys,
  toAsciiDigits,
} from "@/lib/format";
import { mediaUrl } from "@/lib/media";
import { bookingService } from "@/services/api";
import { getDayTimeSlots } from "@/services/queries";
import { useDb } from "@/services/store";
import type { Appointment } from "@/types/domain";
import { cn } from "@/utils/cn";

interface BookingScreenProps {
  businessId: string;
  initialServiceId?: string;
  initialPromoCode?: string;
  onBack: () => void;
  onViewAppointments: () => void;
  onGoHome: () => void;
}

export function BookingScreen({
  businessId,
  initialServiceId,
  initialPromoCode = "",
  onBack,
  onViewAppointments,
  onGoHome,
}: BookingScreenProps) {
  const db = useDb();
  const business = db.businesses.find((b) => b.id === businessId);
  const services = db.services.filter((s) => s.businessId === businessId && s.active);
  const allStaff = db.staff.filter((s) => s.businessId === businessId && s.active);
  const days = getUpcomingDateKeys(db.serverTime, business?.packageStatus === "active" && business.entitlements?.extendedCalendar ? 14 : 7);

  const [step, setStep] = useState<1 | 2 | 3 | 4>(initialServiceId ? 2 : 1);
  const [serviceId, setServiceId] = useState(initialServiceId ?? services[0]?.id ?? "");
  const [staffId, setStaffId] = useState<string>("");
  const [dateKey, setDateKey] = useState(days[0]?.dateKey ?? "");
  const [selectedStartIso, setSelectedStartIso] = useState("");
  const [notes, setNotes] = useState("");
  const [promoInput, setPromoInput] = useState(initialPromoCode);
  const [appliedCode, setAppliedCode] = useState("");
  const [promoError, setPromoError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [confirmedAppointment, setConfirmedAppointment] = useState<Appointment | null>(null);

  if (!business) return null;

  const selectedService = services.find((s) => s.id === serviceId) ?? services[0];
  const capableStaff = selectedService
    ? allStaff.filter((st) => st.serviceIds.length === 0 || st.serviceIds.includes(selectedService.id))
    : [];

  const slots = selectedService
    ? getDayTimeSlots(db, business.id, dateKey, selectedService.durationMinutes, selectedService.id, staffId || undefined)
    : [];

  const activeCampaign = appliedCode
    ? db.campaigns.find(
        (c) =>
          c.active &&
          c.code.toUpperCase() === appliedCode.toUpperCase() &&
          c.usedCount < c.maxRedemptions &&
          (c.categoryId === "all" || c.categoryId === business.categoryId),
      )
    : undefined;

  const suggestedCampaign = db.campaigns.find(
    (c) => c.active && c.usedCount < c.maxRedemptions && (c.categoryId === "all" || c.categoryId === business.categoryId),
  );

  const servicePrice = selectedService?.price ?? 0;
  const discountAmount = activeCampaign ? Math.round((servicePrice * activeCampaign.discountPercent) / 100) : 0;
  const finalPrice = Math.max(servicePrice - discountAmount, 0);
  const payableNow =
    business.paymentPolicy === "full"
      ? finalPrice
      : business.paymentPolicy === "deposit"
        ? Math.round((finalPrice * business.depositPercent) / 100)
        : 0;
  const payableLater = Math.max(finalPrice - payableNow, 0);

  const handleApplyPromo = (codeOverride?: string) => {
    const code = toAsciiDigits(codeOverride ?? promoInput).trim().toUpperCase();
    setPromoError("");
    const found = db.campaigns.find(
      (c) =>
        c.active &&
        c.code.toUpperCase() === code &&
        c.usedCount < c.maxRedemptions &&
        (c.categoryId === "all" || c.categoryId === business.categoryId),
    );
    if (!found) {
      setPromoError(t("booking.promoInvalid"));
      setAppliedCode("");
      return;
    }
    setPromoInput(found.code);
    setAppliedCode(found.code);
  };

  const handleConfirm = () => {
    if (!selectedService || !selectedStartIso) return;
    setSubmitError("");
    const res = bookingService.createAppointment({
      businessId: business.id,
      serviceId: selectedService.id,
      staffId: staffId || undefined,
      startsAt: selectedStartIso,
      notes,
      promoCode: appliedCode || undefined,
      source: "online",
    });
    if (!res.ok) {
      setSubmitError(t(res.errorKey));
      return;
    }
    setConfirmedAppointment(res.appointment);
    setStep(4);
  };

  if (step === 4 && confirmedAppointment) {
    return (
      <main className="flex min-h-dvh flex-col justify-center gap-5 px-4 pb-safe pt-safe">
        <Card className="flex flex-col items-center gap-4 p-6 text-center">
          <span className="flex size-16 items-center justify-center rounded-full bg-success-bg text-success">
            <IconCheck className="icon-xl" aria-hidden="true" />
          </span>
          <h1 className="text-title text-text">{t("booking.successTitle")}</h1>
          <p className="text-pretty text-body text-text-muted">
            {t("booking.successSubtitle", { code: confirmedAppointment.id })}
          </p>

          <div className="flex w-full flex-col gap-2 rounded-md bg-surface-2 p-3.5 text-start text-small">
            <div className="flex justify-between gap-2">
              <span className="text-text-muted">{business.name}</span>
              <span className="font-bold text-text">{confirmedAppointment.serviceName}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-text-muted">{formatJalaliDayMonth(confirmedAppointment.startsAt)}</span>
              <span className="font-bold text-text">{formatTime(confirmedAppointment.startsAt)}</span>
            </div>
            {confirmedAppointment.staffName && (
              <div className="flex justify-between gap-2">
                <span className="text-text-muted">{t("booking.selectStaff")}</span>
                <span className="font-bold text-text">{confirmedAppointment.staffName}</span>
              </div>
            )}
            <div className="flex justify-between gap-2">
              <span className="text-text-muted">{t("booking.payableNow")}</span>
              <span className="font-bold text-primary">
                {confirmedAppointment.paidAmount > 0
                  ? t("common.price", { amount: formatNumber(confirmedAppointment.paidAmount) })
                  : t("appointments.payAtVenue")}
              </span>
            </div>
          </div>

          <Button variant="cta" size="lg" block onClick={onViewAppointments}>
            {t("booking.viewMyAppointments")}
          </Button>
          <Button variant="soft" block onClick={onGoHome}>
            {t("booking.backToHome")}
          </Button>
        </Card>
      </main>
    );
  }

  return (
    <>
      <main className="flex flex-col gap-5 px-4 pb-cta">
        <PageHeader
          title={t("booking.title")}
          subtitle={business.name}
          onBack={() => (step > 1 ? setStep((s) => (s - 1) as 1 | 2 | 3) : onBack())}
          trailing={<StatusBadge tone="primary">{formatNumber(step)}/{formatNumber(3)}</StatusBadge>}
        />

        <div className="grid grid-cols-3 gap-2">
          {(["service", "datetime", "confirm"] as const).map((key, idx) => (
            <div
              key={key}
              className={cn(
                "rounded-md border px-2 py-2 text-center text-small",
                step === idx + 1
                  ? "border-primary bg-surface-2 font-bold text-primary"
                  : step > idx + 1
                    ? "border-success bg-success-bg font-bold text-success"
                    : "border-border bg-gradient-card text-text-muted",
              )}
            >
              {t(`booking.steps.${key}`)}
            </div>
          ))}
        </div>

        {step === 1 && (
          <section className="flex flex-col gap-3">
            <h2 className="text-section text-text">{t("booking.selectService")}</h2>
            <ListState isEmpty={services.length === 0} skeleton="rows">
              <ul className="flex flex-col gap-2">
                {services.map((svc) => {
                  const active = svc.id === serviceId;
                  return (
                    <li key={svc.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setServiceId(svc.id);
                          setSelectedStartIso("");
                        }}
                        className={cn("pressable block w-full rounded-lg text-start", active && "ring-2 ring-primary")}
                      >
                        <ListRow
                          leading={<Thumb src={mediaUrl(svc.imageUrl)} />}
                          title={svc.name}
                          subtitle={
                            <>
                              <IconClock className="icon-sm" aria-hidden="true" />
                              {t("common.minutes", { count: formatNumber(svc.durationMinutes) })}
                            </>
                          }
                          trailing={
                            <span className="shrink-0 rounded-full bg-surface-2 px-3 py-1.5 text-small font-bold text-on-soft">
                              {t("common.price", { amount: formatNumber(svc.price) })}
                            </span>
                          }
                        />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </ListState>
          </section>
        )}

        {step === 2 && (
          <div className="flex flex-col gap-5">
            {capableStaff.length > 0 && (
              <section className="flex flex-col gap-2">
                <h2 className="text-section text-text">{t("booking.selectStaff")}</h2>
                <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
                  <Chip
                    selected={staffId === ""}
                    icon={<IconUser className="icon-sm text-primary" aria-hidden="true" />}
                    onClick={() => {
                      setStaffId("");
                      setSelectedStartIso("");
                    }}
                  >
                    {t("booking.anyStaff")}
                  </Chip>
                  {capableStaff.map((member) => (
                    <Chip
                      key={member.id}
                      selected={staffId === member.id}
                      onClick={() => {
                        setStaffId(member.id);
                        setSelectedStartIso("");
                      }}
                    >
                      {member.name}
                    </Chip>
                  ))}
                </div>
              </section>
            )}

            <section className="flex flex-col gap-2">
              <h2 className="text-section text-text">{t("booking.selectDay")}</h2>
              <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
                {days.map((d, idx) => (
                  <Chip
                    key={d.dateKey}
                    selected={dateKey === d.dateKey}
                    onClick={() => {
                      setDateKey(d.dateKey);
                      setSelectedStartIso("");
                    }}
                  >
                    {idx === 0 ? t("common.today") : idx === 1 ? t("common.tomorrow") : formatJalaliWeekday(d.iso)} •{" "}
                    {formatJalaliDayMonth(d.iso)}
                  </Chip>
                ))}
              </div>
            </section>

            <section className="flex flex-col gap-2">
              <h2 className="text-section text-text">{t("booking.selectTime")}</h2>
              <ListState
                isEmpty={slots.length === 0}
                skeleton="cards"
                emptyIcon={IconCalendarEvent}
                emptyTitle={t("booking.noSlotsTitle")}
                emptySubtitle={t("booking.noSlotsSubtitle")}
              >
                <div className="grid grid-cols-3 gap-2">
                  {slots.map((slot) => {
                    const selected = selectedStartIso === slot.startsAt;
                    return (
                      <button
                        key={slot.startsAt}
                        type="button"
                        disabled={!slot.available}
                        onClick={() => setSelectedStartIso(slot.startsAt)}
                        className={cn(
                          "pressable flex h-14 flex-col items-center justify-center rounded-md border px-2 text-body leading-tight shadow-card",
                          !slot.available && "cursor-not-allowed bg-surface-2 opacity-50",
                          slot.available && !selected && "border-border bg-gradient-card text-text",
                          selected && "border-primary bg-primary-strong font-bold text-on-primary",
                        )}
                      >
                        <span>{formatClockString(slot.time)}</span>
                        {!slot.available && <span className="text-small">{t("booking.slotBusy")}</span>}
                      </button>
                    );
                  })}
                </div>
              </ListState>
            </section>
          </div>
        )}

        {step === 3 && selectedService && (
          <div className="flex flex-col gap-4">
            <Card className="flex flex-col gap-3 p-4">
              <h2 className="text-section text-text">{t("booking.summaryTitle")}</h2>
              <div className="flex flex-col gap-2 text-body">
                <div className="flex justify-between gap-2">
                  <span className="text-text-muted">{business.name}</span>
                  <span className="font-bold text-text">{selectedService.name}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-text-muted">{formatJalaliDayMonth(selectedStartIso)}</span>
                  <span className="font-bold text-text">{formatTime(selectedStartIso)}</span>
                </div>
                {staffId && (
                  <div className="flex justify-between gap-2">
                    <span className="text-text-muted">{t("booking.selectStaff")}</span>
                    <span className="font-bold text-text">{allStaff.find((s) => s.id === staffId)?.name}</span>
                  </div>
                )}
              </div>
            </Card>

            <Card className="flex flex-col gap-3 p-4">
              <FormField label={t("booking.promoLabel")} error={promoError || undefined}>
                <div className="flex gap-2">
                  <TextInput
                    dir="ltr"
                    placeholder={t("booking.promoPlaceholder")}
                    value={promoInput}
                    onChange={(e) => {
                      setPromoInput(e.target.value);
                      setPromoError("");
                    }}
                    leading={<IconDiscount className="icon-md text-accent" aria-hidden="true" />}
                    className="flex-1"
                  />
                  {appliedCode ? (
                    <Button
                      variant="soft"
                      onClick={() => {
                        setAppliedCode("");
                        setPromoInput("");
                      }}
                    >
                      {t("booking.removePromo")}
                    </Button>
                  ) : (
                    <Button variant="primary" onClick={() => handleApplyPromo()}>
                      {t("booking.applyPromo")}
                    </Button>
                  )}
                </div>
              </FormField>
              {activeCampaign ? (
                <StatusBadge tone="success">
                  {t("booking.promoApplied", { percent: formatPercent(activeCampaign.discountPercent) })}
                </StatusBadge>
              ) : (
                suggestedCampaign && (
                  <div>
                    <Chip onClick={() => handleApplyPromo(suggestedCampaign.code)}>
                      {suggestedCampaign.code} ({formatPercent(suggestedCampaign.discountPercent)})
                    </Chip>
                  </div>
                )
              )}
            </Card>

            <Card className="flex flex-col gap-2 p-4 text-body">
              <div className="flex justify-between gap-2">
                <span className="text-text-muted">{t("booking.servicePrice")}</span>
                <span className="text-text">{t("common.price", { amount: formatNumber(servicePrice) })}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between gap-2 text-success">
                  <span>{t("booking.discount")}</span>
                  <span>- {t("common.price", { amount: formatNumber(discountAmount) })}</span>
                </div>
              )}
              <div className="flex justify-between gap-2 border-t border-border pt-2 font-bold">
                <span className="text-text">{t("booking.payableNow")}</span>
                <span className="text-primary">
                  {payableNow > 0 ? t("common.price", { amount: formatNumber(payableNow) }) : t("appointments.payAtVenue")}
                </span>
              </div>
              {payableLater > 0 && payableNow > 0 && (
                <div className="flex justify-between gap-2 text-small text-text-muted">
                  <span>{t("booking.payableOnSite")}</span>
                  <span>{t("common.price", { amount: formatNumber(payableLater) })}</span>
                </div>
              )}
              <p className="mt-1 text-small text-success">{t("booking.autoConfirmNote")}</p>
            </Card>

            <FormField label={t("booking.notesLabel")}>
              <TextArea
                rows={2}
                placeholder={t("booking.notesPlaceholder")}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </FormField>

            {submitError && <p className="text-small font-bold text-danger">{submitError}</p>}
          </div>
        )}
      </main>

      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 mx-auto w-full max-w-app bg-gradient-fade px-4 pb-safe pt-8">
        {step < 3 ? (
          <Button
            variant="cta"
            size="lg"
            block
            spread
            disabled={step === 1 ? !selectedService : !selectedStartIso}
            onClick={() => setStep((s) => (s + 1) as 2 | 3)}
            className="pointer-events-auto disabled:opacity-50"
            iconEnd={<IconArrowLeft className="icon-lg" aria-hidden="true" />}
          >
            {t("booking.next")}
          </Button>
        ) : (
          <Button
            variant="cta"
            size="lg"
            block
            spread
            onClick={handleConfirm}
            className="pointer-events-auto"
            iconStart={<IconCheck className="icon-lg" aria-hidden="true" />}
            iconEnd={<IconArrowLeft className="icon-lg" aria-hidden="true" />}
          >
            {payableNow > 0
              ? t("booking.confirmPay", { amount: t("common.price", { amount: formatNumber(payableNow) }) })
              : t("booking.confirmFree")}
          </Button>
        )}
      </div>
    </>
  );
}
