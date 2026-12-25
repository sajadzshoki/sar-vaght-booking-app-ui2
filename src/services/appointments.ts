import type { Appointment, AppointmentStatus } from "@/types/domain";
import { t } from "@/i18n";
import labels from "@/i18n/adminData.fa.json";
import { formatNumber } from "@/lib/format";
import { getCurrentUser, getDb, updateDb } from "./store";
import { emitNotificationEvent } from "./notificationRegistry";
import { cancellation, refundDraft } from "./policy";
import { record, requireAccess, uid } from "./access";

export const canChange = (from: AppointmentStatus, to: AppointmentStatus) =>
  (from === "confirmed" && (to === "in_progress" || to === "completed" || to === "cancelled")) ||
  (from === "in_progress" && (to === "completed" || to === "cancelled"));

/** Both app shells and the admin workspace use this single status/collection path. */
export function updateBookings(ids: string[], status: AppointmentStatus, reason = "") {
  const changes: Appointment[] = [];
  updateDb((source) => {
    const actor = getCurrentUser(source);
    if (!actor) throw new Error(labels.blocked);
    if (actor.role === "admin") requireAccess(source, "bookings");
    const db = structuredClone(source);
    for (const id of new Set(ids)) {
      const apt = db.appointments.find((item) => item.id === id);
      if (!apt || !canChange(apt.status, status)) throw new Error(labels.badTransition);
      if (
        actor.role === "customer" &&
        (apt.customerId !== actor.id || apt.status !== "confirmed" || status !== "cancelled")
      )
        throw new Error(labels.blocked);
      if (actor.role === "business" && actor.businessId !== apt.businessId) throw new Error(labels.blocked);
      if (
        actor.role === "staff" &&
        !db.staff.some((s) => s.userId === actor.id && s.id === apt.staffId && s.canManageAppointments && s.active)
      )
        throw new Error(labels.blocked);
      const before = t(`manage.appointmentStatus.${apt.status}`);
      apt.status = status;
      apt.timeline!.push({ at: db.serverTime, status, by: actor.name, note: reason });
      const remaining = Math.max(0, apt.finalPrice - apt.paidAmount - (apt.refundedAmount ?? 0));
      let returned = 0;
      if (status === "completed" && remaining) {
        const b = db.businesses.find((item) => item.id === apt.businessId)!;
        db.transactions.unshift({
          id: uid("tx"),
          type: "booking_payment",
          businessId: b.id,
          businessName: b.name,
          appointmentId: apt.id,
          description: `${apt.serviceName} / ${apt.customerName}`,
          amount: remaining,
          venueAmount: remaining,
          depositBase: 0,
          platformFee: 0,
          businessNet: remaining,
          rate: apt.terms!.commission,
          billingModel: "commission",
          createdAt: db.serverTime,
        });
        apt.paidAmount += remaining;
        apt.paymentStatus = "paid";
      }
      if (status === "cancelled") {
        returned = cancellation(apt, db.serverTime).refund;
        if (returned) refundDraft(db, apt, returned, reason || labels.cancelled, actor.name);
      }
      const entry = [
        before,
        t(`manage.appointmentStatus.${status}`),
        reason,
        returned ? `${formatNumber(returned)} ${labels.toman}` : "",
      ]
        .filter(Boolean)
        .join(" / ");
      record(
        db,
        "bookings",
        status === "cancelled" ? "cancel" : "status",
        `${apt.customerName} / ${apt.serviceName} / ${apt.id.replace(/\D/g, "")}`,
        entry,
      );
      changes.push(apt);
    }
    return db;
  });
  const db = getDb();
  for (const apt of changes) {
    emitNotificationEvent(status === "cancelled" ? "booking.cancelled" : "booking.status_changed", {
      businessId: apt.businessId,
      businessName: db.businesses.find((b) => b.id === apt.businessId)?.name,
      customerUserId: apt.customerId,
      customerName: apt.customerName,
      serviceName: apt.serviceName,
      staffUserId: db.staff.find((s) => s.id === apt.staffId)?.userId,
      startsAt: apt.startsAt,
      statusLabel: t(`manage.appointmentStatus.${status}`),
    });
  }
}
