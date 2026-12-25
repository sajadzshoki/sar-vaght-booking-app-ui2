import {
  IconArrowLeft,
  IconArrowRight,
  IconArrowUp,
  IconBell,
  IconBriefcaseFilled,
  IconCalendarEvent,
  IconCalendarEventFilled,
  IconCalendarPlus,
  IconCheck,
  IconChevronLeft,
  IconClock,
  IconCreditCardFilled,
  IconCrown,
  IconInfoCircle,
  IconTrendingUp,
  IconUsers,
  IconX,
} from "@tabler/icons-react";
import { BrandMark } from "@/components/base/BrandMark";
import { Button } from "@/components/base/Button";
import { Card } from "@/components/base/Card";
import { CategoryTile } from "@/components/base/CategoryTile";
import { IconButton } from "@/components/base/IconButton";
import { ListRow } from "@/components/base/ListRow";
import { Photo } from "@/components/base/Photo";
import { PromoBanner } from "@/components/base/PromoBanner";
import { Rating } from "@/components/base/Rating";
import { SectionHeader } from "@/components/base/SectionHeader";
import { Sparkline } from "@/components/base/Sparkline";
import { StatTile } from "@/components/base/StatTile";
import { StatusBadge, type StatusTone } from "@/components/base/StatusBadge";
import { Thumb } from "@/components/base/Thumb";
import { ListState } from "@/components/shared/ListState";
import { StickyHeader } from "@/components/shared/StickyHeader";
import { t } from "@/i18n";
import {
  formatDecimal,
  formatJalaliDayMonth,
  formatNumber,
  formatPercent,
  formatTime,
  isSameDay,
} from "@/lib/format";
import { mediaUrl } from "@/lib/media";
import { useCountUp } from "@/lib/useCountUp";
import { getBusinessStats, getUnreadNotificationCount } from "@/services/queries";
import { getCurrentUser, useDb } from "@/services/store";
import type { Appointment, AppointmentStatus } from "@/types/domain";

const appointmentTone: Record<AppointmentStatus, StatusTone> = {
  in_progress: "success",
  confirmed: "info",
  completed: "primary",
  cancelled: "danger",
};

export type QuickDestination = "services" | "schedule" | "staff" | "finance" | "appointments" | "packages";

interface ManageScreenProps {
  /** First visit: the income counts up and the chart line draws, once. */
  entering: boolean;
  businessId: string;
  isStaff: boolean;
  staffId?: string;
  canStaffManage: boolean;
  onBack: () => void;
  onOpenNotifications: () => void;
  onNavigate: (dest: QuickDestination, filterStatus?: "all" | "pending" | AppointmentStatus) => void;
  onOpenAppointment: (appointment: Appointment) => void;
  onOpenManualBooking: () => void;
  onEditBusiness: () => void;
}

export function ManageScreen({
  entering,
  businessId,
  isStaff,
  staffId,
  canStaffManage,
  onBack,
  onOpenNotifications,
  onNavigate,
  onOpenAppointment,
  onOpenManualBooking,
  onEditBusiness,
}: ManageScreenProps) {
  const db = useDb();
  const user = getCurrentUser(db);
  const business = db.businesses.find((b) => b.id === businessId) ?? db.businesses[0];
  const staffMember = staffId ? db.staff.find((s) => s.id === staffId) : undefined;
  const stats = getBusinessStats(db, business.id, isStaff ? staffId : undefined);
  const unreadCount = getUnreadNotificationCount(db, isStaff ? "staff" : "business", user);

  const growth = formatPercent(12);
  const incomeAmount = formatNumber(stats.monthlyIncome);
  const countedAmount = useCountUp(stats.monthlyIncome, entering && !isStaff);
  const activePackage = business.activePackageId
    ? db.packages.find((p) => p.id === business.activePackageId)
    : undefined;

  const latestAppointments = db.appointments
    .filter((a) => a.businessId === business.id && (!isStaff || a.staffId === staffId))
    .filter((a) => a.status === "in_progress" || a.status === "confirmed")
    .slice(0, 2);

  const dateLabel = (iso: string) => {
    const date = formatJalaliDayMonth(iso);
    return isSameDay(iso, db.serverTime) ? t("common.todayAt", { date }) : date;
  };

  return (
    <main className="flex flex-col gap-5 px-4 pb-nav">
      <StickyHeader className="enter enter-0 -mx-4 flex items-center gap-1 px-4">
        <IconButton label={t("common.back")} onClick={onBack} className="-ms-2.5">
          <IconArrowRight className="icon-lg" aria-hidden="true" />
        </IconButton>
        <h1 className="flex-1 text-title text-text">{t(isStaff ? "manage.staffTitle" : "manage.title")}</h1>
        <IconButton
          label={t("common.notifications")}
          dot={unreadCount > 0}
          onClick={onOpenNotifications}
          className="-me-2.5"
        >
          <IconBell className="icon-lg" aria-hidden="true" />
        </IconButton>
      </StickyHeader>

      <Card className="enter enter-1 relative flex min-h-40 overflow-hidden">
        <div className="relative z-10 flex w-3/5 flex-col items-start p-4">
          <StatusBadge tone={business.status === "active" ? "success" : "danger"} dot>
            {t(`manage.status.${business.status}`)}
          </StatusBadge>
          {isStaff && staffMember ? (
            <>
              <h2 className="mt-2 text-title text-text">{staffMember.name}</h2>
              <p className="text-small text-text-muted">
                {staffMember.roleTitle} • {business.name}
              </p>
            </>
          ) : (
            <button type="button" onClick={onEditBusiness} className="mt-2 text-start">
              <h2 className="text-title text-text">{business.name}</h2>
              <p className="text-small text-text-muted">{business.category}</p>
            </button>
          )}
          <Rating className="mt-auto pt-2">
            {t("common.ratingWithReviews", {
              rating: formatDecimal(stats.rating),
              count: formatNumber(stats.reviewCount),
            })}
          </Rating>
        </div>
        <Photo src={mediaUrl(business.coverUrl)} className="clip-curve absolute inset-y-0 end-0 h-full w-1/2" />
        <BrandMark shape="circle" className="absolute bottom-3 end-3 border-2 border-on-primary" />
      </Card>

      {isStaff && !canStaffManage && (
        <Card className="enter enter-2 flex items-center gap-2.5 p-3.5 text-small text-text-muted">
          <IconInfoCircle className="icon-md text-info" aria-hidden="true" />
          <span>{t("manage.staffLimitedBanner")}</span>
        </Card>
      )}

      {!isStaff && (
        <Card className="enter enter-2 flex items-center gap-3 p-4">
          <div className="shrink-0">
            <div className="flex items-center gap-2">
              <IconTrendingUp className="icon-md text-text" aria-hidden="true" />
              <h2 className="text-body text-text-muted">{t("manage.income.title")}</h2>
              <span role="img" aria-label={t("manage.income.growth", { percent: growth })}>
                <StatusBadge tone="success">
                  <IconArrowUp className="icon-sm" aria-hidden="true" />
                  {growth}
                </StatusBadge>
              </span>
            </div>
            <p className="mt-1 flex items-baseline gap-1.5 text-text">
              <span className="relative whitespace-nowrap text-figure">
                <span className="sr-only">{incomeAmount}</span>
                <span aria-hidden="true" className="invisible">
                  {incomeAmount}
                </span>
                <span aria-hidden="true" className="absolute inset-0">
                  {formatNumber(countedAmount)}
                </span>
              </span>
              <span className="text-body font-bold">{t("common.currency")}</span>
            </p>
          </div>
          <Sparkline
            series={[...business.monthlySeries.slice(0, -1), stats.monthlyIncome]}
            label={t("manage.income.chart")}
            className="h-auto min-w-0 flex-1"
          />
        </Card>
      )}

      {isStaff ? (
        <ul aria-label={t("manage.quick.label")} className="enter enter-3 grid grid-cols-3 gap-2">
          <li>
            <CategoryTile
              icon={IconCalendarEventFilled}
              label={t("manage.quick.myAppointments")}
              onClick={() => onNavigate("appointments")}
            />
          </li>
          <li>
            <CategoryTile
              icon={IconCalendarEventFilled}
              label={t("manage.quick.schedule")}
              onClick={() => onNavigate("schedule")}
            />
          </li>
          {canStaffManage && (
            <li>
              <CategoryTile
                icon={IconCalendarPlus}
                label={t("manage.quick.manualBooking")}
                onClick={onOpenManualBooking}
              />
            </li>
          )}
        </ul>
      ) : (
        <ul aria-label={t("manage.quick.label")} className="enter enter-3 grid grid-cols-4 gap-2">
          <li>
            <CategoryTile
              icon={IconBriefcaseFilled}
              label={t("manage.quick.services")}
              onClick={() => onNavigate("services")}
            />
          </li>
          <li>
            <CategoryTile
              icon={IconCalendarEventFilled}
              label={t("manage.quick.schedule")}
              onClick={() => onNavigate("schedule")}
            />
          </li>
          <li>
            <CategoryTile
              icon={IconUsers}
              label={t("manage.quick.staff")}
              onClick={() => onNavigate("staff")}
            />
          </li>
          <li>
            <CategoryTile
              icon={IconCreditCardFilled}
              label={t("manage.quick.payments")}
              onClick={() => onNavigate("finance")}
            />
          </li>
        </ul>
      )}

      <section className="enter enter-4 flex flex-col gap-3">
        <SectionHeader
          title={t(isStaff ? "manage.today.staffTitle" : "manage.today.title")}
          icon={IconCalendarEvent}
          actionLabel={t("common.viewAll")}
          onAction={() => onNavigate("appointments", "all")}
        />
        <div className="grid grid-cols-4 gap-2">
          <button type="button" onClick={() => onNavigate("appointments", "all")} className="pressable">
            <StatTile icon={IconUsers} tone="primary" value={formatNumber(stats.todayTotal)} label={t("manage.today.total")} />
          </button>
          <button type="button" onClick={() => onNavigate("appointments", "pending")} className="pressable">
            <StatTile icon={IconClock} tone="info" value={formatNumber(stats.todayPending)} label={t("manage.today.pending")} />
          </button>
          <button type="button" onClick={() => onNavigate("appointments", "completed")} className="pressable">
            <StatTile icon={IconCheck} tone="success" value={formatNumber(stats.todayCompleted)} label={t("manage.today.completed")} />
          </button>
          <button type="button" onClick={() => onNavigate("appointments", "cancelled")} className="pressable">
            <StatTile icon={IconX} tone="danger" value={formatNumber(stats.todayCancelled)} label={t("manage.today.cancelled")} />
          </button>
        </div>
      </section>

      {!isStaff && (
        <div className="enter enter-5">
          <PromoBanner
            layout="inline"
            title={
              activePackage && business.packageStatus === "active"
                ? t("manage.upgrade.activePackage", { name: activePackage.name })
                : t("manage.upgrade.title")
            }
            subtitle={t("manage.upgrade.subtitle")}
            icon={<IconCrown className="icon-lg text-accent-bright" aria-hidden="true" />}
            action={
              <Button
                variant="promo"
                size="sm"
                onClick={() => onNavigate("packages")}
                iconEnd={<IconArrowLeft className="icon-sm" aria-hidden="true" />}
              >
                {t("manage.upgrade.action")}
              </Button>
            }
          />
        </div>
      )}

      <section className="enter enter-6 flex flex-col gap-3">
        <SectionHeader
          title={t("manage.latest")}
          icon={IconClock}
          actionLabel={t("common.viewAll")}
          onAction={() => onNavigate("appointments", "all")}
        />
        <ListState
          isEmpty={latestAppointments.length === 0}
          skeleton="rows"
          emptyIcon={IconCalendarEvent}
          emptyTitle={t("manage.emptyAppointmentsTitle")}
          emptySubtitle={t("manage.emptyAppointmentsSubtitle")}
          emptyActionLabel={!isStaff || canStaffManage ? t("manage.appointmentsPage.addManual") : undefined}
          onEmptyAction={!isStaff || canStaffManage ? onOpenManualBooking : undefined}
        >
          <ul className="flex flex-col gap-2">
            {latestAppointments.map((appointment) => (
              <li key={appointment.id}>
                <button
                  type="button"
                  onClick={() => onOpenAppointment(appointment)}
                  className="pressable block w-full text-start"
                >
                  <ListRow
                    leading={<Thumb src={mediaUrl(appointment.customerAvatarUrl)} size="sm" />}
                    title={appointment.customerName}
                    subtitle={appointment.serviceName}
                    trailing={
                      <>
                        <div className="shrink-0">
                          <p className="text-body font-bold text-text">{formatTime(appointment.startsAt)}</p>
                          <p className="whitespace-nowrap text-small text-text-muted">
                            {dateLabel(appointment.startsAt)}
                          </p>
                        </div>
                        <StatusBadge tone={appointmentTone[appointment.status]}>
                          {t(`manage.appointmentStatus.${appointment.status}`)}
                        </StatusBadge>
                        <IconChevronLeft className="icon-sm hidden text-text-muted xs:block" aria-hidden="true" />
                      </>
                    }
                  />
                </button>
              </li>
            ))}
          </ul>
        </ListState>
      </section>
    </main>
  );
}
