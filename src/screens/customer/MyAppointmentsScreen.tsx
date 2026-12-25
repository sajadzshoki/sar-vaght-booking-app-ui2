import { IconCalendarEvent, IconMessagePlus, IconX } from "@tabler/icons-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/base/Button";
import { Card } from "@/components/base/Card";
import { StatusBadge, type StatusTone } from "@/components/base/StatusBadge";
import { Tabs, type TabItem } from "@/components/base/Tabs";
import { Thumb } from "@/components/base/Thumb";
import { FormField } from "@/components/shared/FormField";
import { ListState } from "@/components/shared/ListState";
import { PageHeader } from "@/components/shared/PageHeader";
import { Sheet } from "@/components/shared/Sheet";
import { StarInput } from "@/components/shared/StarInput";
import { TextArea } from "@/components/shared/TextArea";
import { t } from "@/i18n";
import { formatJalaliDayMonth, formatNumber, formatTime } from "@/lib/format";
import { mediaUrl } from "@/lib/media";
import { bookingService, customerService } from "@/services/api";
import { getCurrentUser, pushToast, useDb } from "@/services/store";
import type { Appointment, AppointmentStatus } from "@/types/domain";

const statusTone: Record<AppointmentStatus, StatusTone> = {
  in_progress: "success",
  confirmed: "info",
  completed: "primary",
  cancelled: "danger",
};

interface MyAppointmentsScreenProps {
  onOpenBusiness: (businessId: string) => void;
  onExplore: () => void;
}

export function MyAppointmentsScreen({ onOpenBusiness, onExplore }: MyAppointmentsScreenProps) {
  const db = useDb();
  const user = getCurrentUser(db);
  const [tab, setTab] = useState("upcoming");
  const [reviewTarget, setReviewTarget] = useState<Appointment | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [commentError, setCommentError] = useState("");

  const tabs: TabItem[] = [
    { id: "upcoming", label: t("appointments.tabs.upcoming") },
    { id: "past", label: t("appointments.tabs.past") },
  ];

  const myAppointments = db.appointments.filter((a) => a.customerId === user?.id);
  const upcoming = myAppointments.filter((a) => a.status === "confirmed" || a.status === "in_progress");
  const past = myAppointments.filter((a) => a.status === "completed" || a.status === "cancelled");
  const visible = tab === "upcoming" ? upcoming : past;

  const handleCancel = (apt: Appointment) => {
    bookingService.updateStatus(apt.id, "cancelled");
    pushToast({ title: t("appointments.cancelledDone"), tone: "danger" });
  };

  const handleReviewSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!reviewTarget) return;
    if (!comment.trim()) {
      setCommentError(t("business.reviews.commentRequired"));
      return;
    }
    customerService.submitReview({
      businessId: reviewTarget.businessId,
      rating,
      comment,
      serviceName: reviewTarget.serviceName,
      appointmentId: reviewTarget.id,
    });
    setReviewTarget(null);
    setComment("");
    setRating(5);
    setCommentError("");
  };

  return (
    <main className="flex flex-col gap-5 px-4 pb-nav">
      <PageHeader title={t("appointments.title")} />

      <Tabs label={t("appointments.title")} items={tabs} value={tab} onChange={setTab} />

      <ListState
        isEmpty={visible.length === 0}
        skeleton="cards"
        emptyIcon={IconCalendarEvent}
        emptyTitle={t(tab === "upcoming" ? "appointments.emptyUpcomingTitle" : "appointments.emptyPastTitle")}
        emptySubtitle={t(tab === "upcoming" ? "appointments.emptyUpcomingSubtitle" : "appointments.emptyPastSubtitle")}
        emptyActionLabel={t("appointments.findBusiness")}
        onEmptyAction={onExplore}
      >
        <ul className="flex flex-col gap-3">
          {visible.map((apt) => {
            const biz = db.businesses.find((b) => b.id === apt.businessId);
            const alreadyReviewed = db.reviews.some((r) => r.appointmentId === apt.id);
            return (
              <li key={apt.id}>
                <Card className="flex flex-col gap-3 p-3.5">
                  <div className="flex items-start gap-3">
                    <Thumb src={mediaUrl(biz?.coverUrl ?? "/media/businesses/aria-cover.jpg")} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => biz && onOpenBusiness(biz.id)}
                          className="truncate text-body font-bold text-text"
                        >
                          {biz?.name ?? ""}
                        </button>
                        <StatusBadge tone={statusTone[apt.status]}>
                          {t(`manage.appointmentStatus.${apt.status}`)}
                        </StatusBadge>
                      </div>
                      <p className="text-small text-text-muted">{apt.serviceName}</p>
                      <p className="text-small text-text-muted">
                        {formatJalaliDayMonth(apt.startsAt)} • {formatTime(apt.startsAt)}
                        {apt.staffName ? ` • ${t("appointments.withStaff", { name: apt.staffName })}` : ""}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t border-border pt-2.5">
                    <span className="text-small font-bold text-primary">
                      {apt.paidAmount > 0
                        ? t("appointments.paidAmount", {
                            amount: t("common.price", { amount: formatNumber(apt.paidAmount) }),
                          })
                        : t("appointments.payAtVenue")}
                    </span>

                    <div className="flex gap-2">
                      {apt.status === "confirmed" && (
                        <Button
                          variant="soft"
                          size="sm"
                          onClick={() => handleCancel(apt)}
                          iconStart={<IconX className="icon-sm text-danger" aria-hidden="true" />}
                        >
                          {t("appointments.cancelBtn")}
                        </Button>
                      )}
                      {apt.status === "completed" &&
                        (alreadyReviewed ? (
                          <StatusBadge tone="success">{t("appointments.reviewedBadge")}</StatusBadge>
                        ) : (
                          <Button
                            variant="soft"
                            size="sm"
                            onClick={() => setReviewTarget(apt)}
                            iconStart={<IconMessagePlus className="icon-sm" aria-hidden="true" />}
                          >
                            {t("appointments.reviewBtn")}
                          </Button>
                        ))}
                    </div>
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
      </ListState>

      <Sheet
        open={reviewTarget !== null}
        onClose={() => setReviewTarget(null)}
        title={t("appointments.reviewBtn")}
        subtitle={reviewTarget?.serviceName}
      >
        <form onSubmit={handleReviewSubmit} className="flex flex-col gap-4 pb-4">
          <FormField label={t("business.reviews.ratingLabel")}>
            <StarInput value={rating} onChange={setRating} />
          </FormField>
          <FormField label={t("business.reviews.commentLabel")} error={commentError || undefined}>
            <TextArea
              rows={3}
              placeholder={t("business.reviews.commentPlaceholder")}
              value={comment}
              onChange={(e) => {
                setComment(e.target.value);
                setCommentError("");
              }}
            />
          </FormField>
          <Button type="submit" variant="cta" block>
            {t("business.reviews.submit")}
          </Button>
        </form>
      </Sheet>
    </main>
  );
}
