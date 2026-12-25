import {
  addMinutesIso,
  combineTehranDateTime,
  getPersianWeekdayIndex,
  isSameDay,
  toTehranTimeKey,
} from "@/lib/format";
import type { Appointment, Business, Role, SarVaghtDb, User } from "@/types/domain";

export interface BusinessComputedStats {
  rating: number;
  reviewCount: number;
  monthlyIncome: number;
  todayTotal: number;
  todayPending: number;
  todayCompleted: number;
  todayCancelled: number;
  isOpenNow: boolean;
  totalTurnover: number;
  totalPlatformShare: number;
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
}

function fromMinutes(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function getBusinessRatingAndCount(
  db: SarVaghtDb,
  business: Business,
): { rating: number; reviewCount: number } {
  const added = db.reviews.filter(
    (r) => r.businessId === business.id && !r.baseline && r.moderation === "published",
  );
  const reviewCount = business.baseReviewCount + added.length;
  const sum = business.baseRating * business.baseReviewCount + added.reduce((s, r) => s + r.rating, 0);
  return { rating: reviewCount ? Math.min(5, Math.round((sum / reviewCount) * 10) / 10) : 0, reviewCount };
}

export function isBusinessOpenAt(business: Business, iso: string): boolean {
  const dayKey = iso.slice(0, 10);
  const weekday = getPersianWeekdayIndex(dayKey);
  const schedule = business.weeklySchedule.find((d) => d.dayIndex === weekday);
  if (!schedule || !schedule.open) return false;
  const currentMins = toMinutes(toTehranTimeKey(iso));
  return currentMins >= toMinutes(schedule.startTime) && currentMins < toMinutes(schedule.endTime);
}

export function getBusinessStats(
  db: SarVaghtDb,
  businessId: string,
  staffIdFilter?: string,
): BusinessComputedStats {
  const business = db.businesses.find((b) => b.id === businessId);
  if (!business) {
    return {
      rating: 0,
      reviewCount: 0,
      monthlyIncome: 0,
      todayTotal: 0,
      todayPending: 0,
      todayCompleted: 0,
      todayCancelled: 0,
      isOpenNow: false,
      totalTurnover: 0,
      totalPlatformShare: 0,
    };
  }
  const { rating, reviewCount } = getBusinessRatingAndCount(db, business);
  const todayApts = db.appointments.filter(
    (a) =>
      a.businessId === businessId &&
      isSameDay(a.startsAt, db.serverTime) &&
      (!staffIdFilter || a.staffId === staffIdFilter),
  );
  const todayTotal = todayApts.length;
  const todayPending = todayApts.filter((a) => a.status === "confirmed" || a.status === "in_progress").length;
  const todayCompleted = todayApts.filter((a) => a.status === "completed").length;
  const todayCancelled = todayApts.filter((a) => a.status === "cancelled").length;

  const bookingTx = db.transactions.filter((tx) => tx.businessId === businessId && tx.type !== "package_purchase");
  const packageTx = db.transactions.filter((tx) => tx.businessId === businessId && tx.type === "package_purchase");
  const month = reportMonth(db.serverTime);
  const monthlyIncome = bookingTx.reduce(
    (sum, tx) => sum + (reportMonth(tx.createdAt) === month ? tx.amount : 0),
    0,
  );
  const totalTurnover = bookingTx.reduce((sum, tx) => sum + tx.amount, 0);
  const totalPlatformShare =
    bookingTx.reduce((sum, tx) => sum + tx.platformFee, 0) + packageTx.reduce((sum, tx) => sum + tx.amount, 0);

  return {
    rating,
    reviewCount,
    monthlyIncome,
    todayTotal,
    todayPending,
    todayCompleted,
    todayCancelled,
    isOpenNow: isBusinessOpenAt(business, db.serverTime),
    totalTurnover,
    totalPlatformShare,
  };
}

function overlaps(startA: string, endA: string, startB: string, endB: string): boolean {
  const a0 = new Date(startA).getTime();
  const a1 = new Date(endA).getTime();
  const b0 = new Date(startB).getTime();
  const b1 = new Date(endB).getTime();
  return a0 < b1 && b0 < a1;
}

/** Checks whether a time slot is conflict-free for a staff member or business. */
export function isSlotAvailable(
  appointments: Appointment[],
  businessId: string,
  startsAt: string,
  endsAt: string,
  staffId?: string,
  activeStaffIds?: string[],
): boolean {
  const active = appointments.filter(
    (a) => a.businessId === businessId && (a.status === "confirmed" || a.status === "in_progress"),
  );
  if (staffId) {
    return !active.some((a) => a.staffId === staffId && overlaps(startsAt, endsAt, a.startsAt, a.endsAt));
  }
  if (activeStaffIds && activeStaffIds.length > 0) {
    return activeStaffIds.some(
      (id) => !active.some((a) => a.staffId === id && overlaps(startsAt, endsAt, a.startsAt, a.endsAt)),
    );
  }
  return !active.some((a) => overlaps(startsAt, endsAt, a.startsAt, a.endsAt));
}

export interface TimeSlotOption {
  time: string;
  startsAt: string;
  endsAt: string;
  available: boolean;
}

/** Returns selectable time slots for a business on a Tehran date key. */
export function getDayTimeSlots(
  db: SarVaghtDb,
  businessId: string,
  dateKey: string,
  durationMinutes: number,
  serviceId: string,
  staffId?: string,
): TimeSlotOption[] {
  const business = db.businesses.find((b) => b.id === businessId);
  if (!business || business.status !== "active") return [];
  const weekday = getPersianWeekdayIndex(dateKey);
  const schedule = business.weeklySchedule.find((d) => d.dayIndex === weekday);
  if (!schedule || !schedule.open) return [];

  const capableStaff = db.staff
    .filter(
      (s) =>
        s.businessId === businessId && s.active && (s.serviceIds.length === 0 || s.serviceIds.includes(serviceId)),
    )
    .map((s) => s.id);

  const openMins = toMinutes(schedule.startTime);
  const closeMins = toMinutes(schedule.endTime);
  const breakStart = schedule.breakStart ? toMinutes(schedule.breakStart) : null;
  const breakEnd = schedule.breakEnd ? toMinutes(schedule.breakEnd) : null;
  const step = Math.max(business.slotIntervalMinutes || 30, 15);
  const nowMs = new Date(db.serverTime).getTime();
  const isToday = dateKey === db.serverTime.slice(0, 10);

  const slots: TimeSlotOption[] = [];
  for (let mins = openMins; mins + durationMinutes <= closeMins; mins += step) {
    if (breakStart !== null && breakEnd !== null && mins < breakEnd && mins + durationMinutes > breakStart) {
      continue;
    }
    const time = fromMinutes(mins);
    const startsAt = combineTehranDateTime(dateKey, time);
    if (isToday && new Date(startsAt).getTime() <= nowMs) {
      continue;
    }
    const endsAt = addMinutesIso(startsAt, durationMinutes);
    const available = isSlotAvailable(db.appointments, businessId, startsAt, endsAt, staffId, capableStaff);
    slots.push({ time, startsAt, endsAt, available });
  }
  return slots;
}

export function getNotificationsForSession(db: SarVaghtDb, role: Role | null, user: User | null) {
  if (!role) return [];
  return db.notifications.filter((n) => {
    if (n.recipientRole !== role || n.status === "failed" || (n.recipientUserId && n.recipientUserId !== user?.id))
      return false;
    if (role === "business") {
      return !user?.businessId || !n.businessId || n.businessId === user.businessId;
    }
    if (role === "staff" || role === "customer") {
      return !n.recipientUserId || n.recipientUserId === user?.id;
    }
    return true;
  });
}

const monthFormat = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
  year: "numeric",
  month: "long",
  timeZone: "Asia/Tehran",
});
export const reportMonth = (iso: string) => monthFormat.format(new Date(iso));

export function getUnreadNotificationCount(db: SarVaghtDb, role: Role | null, user: User | null): number {
  return getNotificationsForSession(db, role, user).filter((n) => !n.read).length;
}
