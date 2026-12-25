import { IconCalendarEvent, IconCalendarPlus, IconCheck, IconPlayerPlay, IconX } from "@tabler/icons-react";
import { useState } from "react";
import { Button } from "@/components/base/Button";
import { Card } from "@/components/base/Card";
import { Chip } from "@/components/base/Chip";
import { StatusBadge, type StatusTone } from "@/components/base/StatusBadge";
import { Thumb } from "@/components/base/Thumb";
import { ListState } from "@/components/shared/ListState";
import { PageHeader } from "@/components/shared/PageHeader";
import { t } from "@/i18n";
import { formatDigits, formatJalaliDayMonth, formatTime, isSameDay } from "@/lib/format";
import { mediaUrl } from "@/lib/media";
import { bookingService } from "@/services/api";
import { pushToast, useDb } from "@/services/store";
import type { Appointment, AppointmentStatus } from "@/types/domain";

const statusTone: Record<AppointmentStatus, StatusTone> = {
  in_progress: "success",
  confirmed: "info",
  completed: "primary",
  cancelled: "danger",
};

interface AppointmentsManageScreenProps {
  businessId: string;
  isStaff: boolean;
  staffId?: string;
  canModify: boolean;
  initialFilter?: "all" | "pending" | AppointmentStatus;
  onOpenManualBooking: () => void;
  onOpenDetail: (appointment: Appointment) => void;
}

export function AppointmentsManageScreen({
  businessId,
  isStaff,
  staffId,
  canModify,
  initialFilter = "all",
  onOpenManualBooking,
  onOpenDetail,
}: AppointmentsManageScreenProps) {
  const db = useDb();
  const [filter, setFilter] = useState<"all" | "pending" | AppointmentStatus>(initialFilter);
  const [onlyToday, setOnlyToday] = useState(false);

  const items = db.appointments.filter((a) => {
    if (a.businessId !== businessId) return false;
    if (isStaff && a.staffId !== staffId) return false;
    if (onlyToday && !isSameDay(a.startsAt, db.serverTime)) return false;
    if (filter === "pending") return a.status === "confirmed" || a.status === "in_progress";
    if (filter !== "all") return a.status === filter;
    return true;
  });

  const handleQuickStatus = (apt: Appointment, next: AppointmentStatus) => {
    bookingService.updateStatus(apt.id, next);
    pushToast({ title: t("manage.actions.updated"), tone: next === "cancelled" ? "danger" : "success" });
  };

  return (
    <main className="flex flex-col gap-5 px-4 pb-nav">
      <PageHeader
        title={t(isStaff ? "manage.quick.myAppointments" : "manage.appointmentsPage.title")}
        trailing={
          canModify && (
            <Button
              variant="primary"
              size="sm"
              onClick={onOpenManualBooking}
              iconStart={<IconCalendarPlus className="icon-sm" aria-hidden="true" />}
            >
              {t("manage.appointmentsPage.addManual")}
            </Button>
          )
        }
      />

      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
        <Chip selected={onlyToday} onClick={() => setOnlyToday((v) => !v)}>
          {t("manage.appointmentsPage.filterToday")}
        </Chip>
        <Chip selected={filter === "all"} onClick={() => setFilter("all")}>
          {t("manage.appointmentsPage.filterAll")}
        </Chip>
        <Chip selected={filter === "pending"} onClick={() => setFilter("pending")}>
          {t("manage.today.pending")}
        </Chip>
        <Chip selected={filter === "in_progress"} onClick={() => setFilter("in_progress")}>
          {t("manage.appointmentStatus.in_progress")}
        </Chip>
        <Chip selected={filter === "completed"} onClick={() => setFilter("completed")}>
          {t("manage.appointmentStatus.completed")}
        </Chip>
        <Chip selected={filter === "cancelled"} onClick={() => setFilter("cancelled")}>
          {t("manage.appointmentStatus.cancelled")}
        </Chip>
      </div>

      <ListState
        isEmpty={items.length === 0}
        skeleton="cards"
        emptyIcon={IconCalendarEvent}
        emptyTitle={t("manage.emptyAppointmentsTitle")}
        emptySubtitle={t("manage.emptyAppointmentsSubtitle")}
        emptyActionLabel={canModify ? t("manage.appointmentsPage.addManual") : undefined}
        onEmptyAction={canModify ? onOpenManualBooking : undefined}
      >
        <ul className="flex flex-col gap-3">
          {items.map((apt) => (
            <li key={apt.id}>
              <Card className="flex flex-col gap-3 p-3.5">
                <button
                  type="button"
                  onClick={() => onOpenDetail(apt)}
                  className="flex items-start gap-3 text-start"
                >
                  <Thumb src={mediaUrl(apt.customerAvatarUrl)} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-body font-bold text-text">{apt.customerName}</span>
                      <StatusBadge tone={statusTone[apt.status]}>
                        {t(`manage.appointmentStatus.${apt.status}`)}
                      </StatusBadge>
                    </div>
                    <p className="text-small text-text-muted">{apt.serviceName}</p>
                    <p className="text-small text-text-muted">
                      {isSameDay(apt.startsAt, db.serverTime)
                        ? t("common.todayAt", { date: formatJalaliDayMonth(apt.startsAt) })
                        : formatJalaliDayMonth(apt.startsAt)}{" "}
                      • {formatTime(apt.startsAt)} • {t(`manage.source.${apt.source}`)}
                    </p>
                    {apt.customerPhone && (
                      <p className="text-small text-text-muted">
                        {t("manage.appointmentsPage.customerPhone", { phone: formatDigits(apt.customerPhone) })}
                      </p>
                    )}
                  </div>
                </button>

                {canModify && (apt.status === "confirmed" || apt.status === "in_progress") && (
                  <div className="flex flex-wrap gap-2 border-t border-border pt-2.5">
                    {apt.status === "confirmed" && (
                      <Button
                        variant="soft"
                        size="sm"
                        onClick={() => handleQuickStatus(apt, "in_progress")}
                        iconStart={<IconPlayerPlay className="icon-sm text-primary" aria-hidden="true" />}
                      >
                        {t("manage.actions.start")}
                      </Button>
                    )}
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => handleQuickStatus(apt, "completed")}
                      iconStart={<IconCheck className="icon-sm" aria-hidden="true" />}
                    >
                      {t("manage.actions.complete")}
                    </Button>
                    <Button
                      variant="soft"
                      size="sm"
                      onClick={() => handleQuickStatus(apt, "cancelled")}
                      iconStart={<IconX className="icon-sm text-danger" aria-hidden="true" />}
                    >
                      {t("manage.actions.cancel")}
                    </Button>
                  </div>
                )}
              </Card>
            </li>
          ))}
        </ul>
      </ListState>
    </main>
  );
}
