import { IconCheck, IconClock, IconPhone, IconPlayerPlay, IconX } from "@tabler/icons-react";
import { Button } from "@/components/base/Button";
import { Card } from "@/components/base/Card";
import { StatusBadge, type StatusTone } from "@/components/base/StatusBadge";
import { Thumb } from "@/components/base/Thumb";
import { Sheet } from "@/components/shared/Sheet";
import { t } from "@/i18n";
import { formatDigits, formatJalaliDayMonth, formatNumber, formatTime } from "@/lib/format";
import { mediaUrl } from "@/lib/media";
import { bookingService } from "@/services/api";
import { pushToast } from "@/services/store";
import type { Appointment, AppointmentStatus } from "@/types/domain";

const statusTone: Record<AppointmentStatus, StatusTone> = {
  in_progress: "success",
  confirmed: "info",
  completed: "primary",
  cancelled: "danger",
};

interface AppointmentActionSheetProps {
  appointment: Appointment | null;
  onClose: () => void;
  canModify: boolean;
}

export function AppointmentActionSheet({ appointment, onClose, canModify }: AppointmentActionSheetProps) {
  if (!appointment) return null;

  const changeStatus = (next: AppointmentStatus) => {
    bookingService.updateStatus(appointment.id, next);
    pushToast({ title: t("manage.actions.updated"), tone: next === "cancelled" ? "danger" : "success" });
    onClose();
  };

  return (
    <Sheet
      open
      onClose={onClose}
      title={appointment.customerName}
      subtitle={appointment.serviceName}
    >
      <div className="flex flex-col gap-4 pb-4">
        <Card className="flex items-center gap-3 p-3.5">
          <Thumb src={mediaUrl(appointment.customerAvatarUrl)} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-body font-bold text-text">{appointment.serviceName}</span>
              <StatusBadge tone={statusTone[appointment.status]}>
                {t(`manage.appointmentStatus.${appointment.status}`)}
              </StatusBadge>
            </div>
            <p className="flex items-center gap-1 text-small text-text-muted">
              <IconClock className="icon-sm" aria-hidden="true" />
              {formatJalaliDayMonth(appointment.startsAt)} • {formatTime(appointment.startsAt)}
            </p>
            {appointment.customerPhone && (
              <p className="flex items-center gap-1 text-small text-text-muted">
                <IconPhone className="icon-sm" aria-hidden="true" />
                {formatDigits(appointment.customerPhone)}
              </p>
            )}
          </div>
        </Card>

        <div className="flex flex-col gap-1.5 rounded-md bg-surface-2 p-3 text-small">
          <div className="flex justify-between gap-2">
            <span className="text-text-muted">{t("booking.servicePrice")}</span>
            <span className="font-bold text-text">
              {t("common.price", { amount: formatNumber(appointment.finalPrice) })}
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-text-muted">{t("booking.payableNow")}</span>
            <span className="font-bold text-primary">
              {appointment.paidAmount > 0
                ? t("common.price", { amount: formatNumber(appointment.paidAmount) })
                : t("appointments.payAtVenue")}
            </span>
          </div>
          {appointment.staffName && (
            <div className="flex justify-between gap-2">
              <span className="text-text-muted">{t("manage.manualBooking.staff")}</span>
              <span className="font-bold text-text">{appointment.staffName}</span>
            </div>
          )}
          {appointment.notes && <p className="mt-1 text-text-muted">{appointment.notes}</p>}
        </div>

        {canModify && (appointment.status === "confirmed" || appointment.status === "in_progress") && (
          <div className="flex flex-wrap gap-2">
            {appointment.status === "confirmed" && (
              <Button
                variant="primary"
                className="flex-1"
                onClick={() => changeStatus("in_progress")}
                iconStart={<IconPlayerPlay className="icon-sm" aria-hidden="true" />}
              >
                {t("manage.actions.start")}
              </Button>
            )}
            <Button
              variant="cta"
              className="flex-1"
              onClick={() => changeStatus("completed")}
              iconStart={<IconCheck className="icon-sm" aria-hidden="true" />}
            >
              {t("manage.actions.complete")}
            </Button>
            <Button
              variant="soft"
              onClick={() => changeStatus("cancelled")}
              iconStart={<IconX className="icon-sm text-danger" aria-hidden="true" />}
            >
              {t("manage.actions.cancel")}
            </Button>
          </div>
        )}
      </div>
    </Sheet>
  );
}
