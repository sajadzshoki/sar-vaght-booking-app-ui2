import { t } from "@/i18n";
import { addMinutesIso, toAsciiDigits } from "@/lib/format";
import type {
  Appointment,
  AppointmentStatus,
  Business,
  Campaign,
  DaySchedule,
  PaymentPolicy,
  Role,
  Service,
  StaffMember,
  Transaction,
} from "@/types/domain";
import { emitNotificationEvent } from "./notificationRegistry";
import { isSlotAvailable } from "./queries";
import { getCurrentUser, getDb, pushToast, resetDb, updateDb } from "./store";

import { activePackage, assignDraft, commission, enabledBusiness, limitDeposit, snapshot } from "./policy";
import { updateBookings } from "./appointments";
import { record, uid } from "./access";
import labels from "@/i18n/adminData.fa.json";

export const TEST_OTP_CODE = "1234";

export const defaultWeeklySchedule: DaySchedule[] = [
  { dayIndex: 0, open: true, startTime: "09:00", endTime: "20:00" },
  { dayIndex: 1, open: true, startTime: "09:00", endTime: "20:00" },
  { dayIndex: 2, open: true, startTime: "09:00", endTime: "20:00" },
  { dayIndex: 3, open: true, startTime: "09:00", endTime: "20:00" },
  { dayIndex: 4, open: true, startTime: "09:00", endTime: "20:00" },
  { dayIndex: 5, open: true, startTime: "10:00", endTime: "18:00" },
  { dayIndex: 6, open: false, startTime: "10:00", endTime: "16:00" },
];

export const authService = {
  verifyOtp(phoneRaw: string, codeRaw: string, requestedRole: Role): { ok: boolean; needsOnboarding: boolean } {
    const phone = toAsciiDigits(phoneRaw).trim();
    const code = toAsciiDigits(codeRaw).trim();
    if (code !== TEST_OTP_CODE) {
      return { ok: false, needsOnboarding: false };
    }
    const db = getDb();
    const exact = db.users.find((u) => u.phone === phone && u.role === requestedRole);
    const existing = exact ?? db.users.find((u) => u.phone === phone && u.role === "admin");
    const staff = db.staff.find((s) => s.phone === phone);
    if (
      db.users.some((u) => u.phone === phone && u.blocked) ||
      (requestedRole === "admin" && !existing) ||
      (requestedRole === "staff" && (!staff?.active || !existing))
    ) {
      pushToast({ title: labels.blocked, tone: "danger" });
      return { ok: false, needsOnboarding: false };
    }
    const user = existing ?? {
      id: uid("user"),
      name: t(`auth.roles.${requestedRole}`),
      role: requestedRole,
      phone,
      avatarUrl: "/media/customers/maryam.jpg",
      cityId: db.selectedCityId,
      createdAt: db.serverTime,
      businessId: undefined,
    };
    updateDb((current) => {
      const next = {
        ...current,
        users: existing ? current.users : [...current.users, user],
        currentUserId: user.id,
        selectedCityId: user.cityId || current.selectedCityId,
        audit: [...current.audit],
      };
      record(next, "admins", "login", user.name);
      return next;
    });
    return { ok: true, needsOnboarding: user.role === "business" && !user.businessId };
  },

  loginWithPassword(phoneRaw: string, password: string): { ok: boolean; needsOnboarding: boolean } {
    const phone = toAsciiDigits(phoneRaw).trim();
    const db = getDb();
    const user = db.users.find((u) => !u.blocked && u.phone === phone && u.password && u.password === password);
    if (!user) return { ok: false, needsOnboarding: false };
    updateDb((current) => ({ ...current, currentUserId: user.id }));
    const ownsBusiness = db.businesses.some((b) => b.ownerId === user.id || b.id === user.businessId);
    return { ok: true, needsOnboarding: user.role === "business" && !ownsBusiness };
  },

  switchRole(role: Role): void {
    const target = getDb().users.find(
      (u) =>
        u.role === role &&
        !u.blocked &&
        (role !== "staff" || getDb().staff.some((s) => s.userId === u.id && s.active)),
    );
    if (!target) {
      pushToast({ title: labels.blocked, tone: "danger" });
      return;
    }
    this.switchUser(target.id);
  },

  switchUser(id: string | null): void {
    updateDb((db) => {
      const target = db.users.find((u) => u.id === id && !u.blocked);
      if (id && !target) throw new Error(labels.blocked);
      const next = { ...db, audit: [...db.audit] };
      record(next, "admins", id ? "switch" : "logout", target?.name ?? getCurrentUser(db)?.name ?? "");
      next.currentUserId = id;
      record(next, "admins", "login", target?.name ?? "");
      return next;
    });
  },

  logout(): void {
    this.switchUser(null);
  },
};

export const customerService = {
  setLocation(cityId: string, neighborhoodId: string | null): void {
    updateDb((db) => ({
      ...db,
      selectedCityId: cityId,
      selectedNeighborhoodId: neighborhoodId,
      users: db.users.map((u) =>
        u.id === db.currentUserId && u.role === "customer"
          ? { ...u, cityId, neighborhoodId: neighborhoodId ?? undefined }
          : u,
      ),
    }));
  },

  toggleFavorite(businessId: string): void {
    updateDb((db) => {
      const exists = db.favoriteBusinessIds.includes(businessId);
      return {
        ...db,
        favoriteBusinessIds: exists
          ? db.favoriteBusinessIds.filter((id) => id !== businessId)
          : [...db.favoriteBusinessIds, businessId],
      };
    });
  },

  updateProfile(patch: {
    name: string;
    avatarUrl: string;
    address: string;
    cityId: string;
    neighborhoodId?: string;
    lat?: number;
    lng?: number;
  }): void {
    updateDb((db) => ({
      ...db,
      selectedCityId: patch.cityId,
      selectedNeighborhoodId: patch.neighborhoodId ?? null,
      users: db.users.map((u) =>
        u.id === db.currentUserId
          ? {
              ...u,
              name: patch.name,
              avatarUrl: patch.avatarUrl,
              address: patch.address,
              cityId: patch.cityId,
              neighborhoodId: patch.neighborhoodId,
              lat: patch.lat,
              lng: patch.lng,
            }
          : u,
      ),
    }));
    pushToast({ title: t("common.savedSuccess"), tone: "success" });
  },

  setPassword(password: string): void {
    updateDb((db) => ({
      ...db,
      users: db.users.map((u) => (u.id === db.currentUserId ? { ...u, password } : u)),
    }));
    pushToast({ title: t("profile.passwordSaved"), tone: "success" });
  },

  submitReview(input: {
    businessId: string;
    rating: number;
    comment: string;
    serviceName?: string;
    appointmentId?: string;
  }): void {
    const db = getDb();
    const user = getCurrentUser(db);
    const business = db.businesses.find((b) => b.id === input.businessId);
    if (!user || !business) return;
    const review = {
      id: uid("rev"),
      moderation: "pending" as const,
      businessId: business.id,
      customerId: user.id,
      customerName: user.name,
      customerAvatarUrl: user.avatarUrl,
      serviceName: input.serviceName,
      appointmentId: input.appointmentId,
      rating: input.rating,
      comment: input.comment.trim(),
      createdAt: db.serverTime,
    };
    updateDb((current) => ({
      ...current,
      reviews: [review, ...current.reviews],
    }));
    emitNotificationEvent("review.created", {
      businessId: business.id,
      customerUserId: user.id,
      businessName: business.name,
      customerName: user.name,
      rating: input.rating,
    });
    pushToast({ title: t("business.reviews.submitted"), tone: "success" });
  },
};

export interface CreateBookingInput {
  businessId: string;
  serviceId: string;
  staffId?: string;
  startsAt: string;
  notes?: string;
  promoCode?: string;
  source?: "online" | "manual";
  manualCustomerName?: string;
  manualCustomerPhone?: string;
}

export type BookingResult =
  | { ok: true; appointment: Appointment }
  | { ok: false; errorKey: "booking.conflictError" | "booking.promoInvalid" };

export const bookingService = {
  createAppointment(input: CreateBookingInput): BookingResult {
    const db = getDb();
    const business = db.businesses.find((b) => b.id === input.businessId);
    const service = db.services.find((s) => s.id === input.serviceId && s.businessId === input.businessId);
    const currentUser = getCurrentUser(db);
    if (
      !business ||
      !enabledBusiness(db, business) ||
      !service?.active ||
      !currentUser ||
      getDb().users.some((u) => u.blocked && u.phone === input.manualCustomerPhone)
    ) {
      return { ok: false, errorKey: "booking.conflictError" };
    }

    const capableStaff = db.staff.filter(
      (s) =>
        s.businessId === business.id &&
        s.active &&
        !db.users.some((u) => u.id === s.userId && u.blocked) &&
        (s.serviceIds.length === 0 || s.serviceIds.includes(service.id)),
    );
    const endsAt = addMinutesIso(input.startsAt, service.durationMinutes);

    let assignedStaff: StaffMember | undefined = input.staffId
      ? capableStaff.find((s) => s.id === input.staffId)
      : undefined;

    if (
      input.staffId &&
      (!assignedStaff || !isSlotAvailable(db.appointments, business.id, input.startsAt, endsAt, input.staffId))
    ) {
      return { ok: false, errorKey: "booking.conflictError" };
    }

    if (!input.staffId && capableStaff.length > 0) {
      assignedStaff = capableStaff.find((s) =>
        isSlotAvailable(db.appointments, business.id, input.startsAt, endsAt, s.id),
      );
      if (!assignedStaff) {
        return { ok: false, errorKey: "booking.conflictError" };
      }
    } else if (!input.staffId && !isSlotAvailable(db.appointments, business.id, input.startsAt, endsAt)) {
      return { ok: false, errorKey: "booking.conflictError" };
    }

    let campaign: Campaign | undefined;
    let discountAmount = 0;
    if (input.promoCode) {
      const codeUpper = toAsciiDigits(input.promoCode).trim().toUpperCase();
      campaign = db.campaigns.find(
        (c) =>
          c.active &&
          toAsciiDigits(c.code).toUpperCase() === codeUpper &&
          c.usedCount < c.maxRedemptions &&
          !c.usedBy?.includes(currentUser.id) &&
          (c.categoryId === "all" || c.categoryId === business.categoryId),
      );
      if (!campaign) {
        return { ok: false, errorKey: "booking.promoInvalid" };
      }
      discountAmount = Math.round((service.price * campaign.discountPercent) / 100);
    }

    const finalPrice = Math.max(service.price - discountAmount, 0);
    const source = input.source ?? "online";
    const effectivePolicy: PaymentPolicy = source === "manual" ? "none" : business.paymentPolicy;
    const terms = snapshot(db.terms, business, effectivePolicy, finalPrice);
    const paidAmount = effectivePolicy === "full" ? finalPrice : terms.depositAmount;
    const paymentStatus = paidAmount === 0 ? "unpaid" : paidAmount >= finalPrice ? "paid" : "deposit_paid";
    const platformFeeAmount = commission(terms);

    const customerName =
      source === "manual"
        ? (input.manualCustomerName ?? "").trim()
        : (currentUser?.name ?? t("auth.roles.customer"));
    const customerPhone =
      source === "manual" ? toAsciiDigits(input.manualCustomerPhone ?? "").trim() : (currentUser?.phone ?? "");
    const customerId =
      source === "manual"
        ? (db.users.find((u) => u.role === "customer" && u.phone === customerPhone)?.id ?? uid("cust"))
        : currentUser.id;

    const appointment: Appointment = {
      id: `apt-${10000 + db.appointments.length}`,
      businessId: business.id,
      customerId,
      customerName,
      customerPhone,
      customerAvatarUrl:
        source === "manual"
          ? "/media/customers/ali.jpg"
          : (currentUser?.avatarUrl ?? "/media/customers/maryam.jpg"),
      serviceId: service.id,
      serviceName: service.name,
      serviceDurationMinutes: service.durationMinutes,
      staffId: assignedStaff?.id,
      staffName: assignedStaff?.name,
      startsAt: input.startsAt,
      endsAt,
      status: "confirmed",
      source,
      notes: input.notes?.trim() || undefined,
      servicePrice: service.price,
      discountAmount,
      campaignId: campaign?.id,
      finalPrice,
      paymentPolicy: effectivePolicy,
      paidAmount,
      paymentStatus,
      billingModel: "commission",
      terms,
      timeline: [{ at: db.serverTime, status: "confirmed", by: currentUser.name }],
      refundedAmount: 0,
      platformCommissionRate: terms.commission,
      platformFeeAmount,
      createdAt: db.serverTime,
    };

    const newTransaction: Transaction | null =
      paidAmount > 0
        ? {
            id: `tx-${Date.now()}`,
            type: "booking_payment",
            businessId: business.id,
            businessName: business.name,
            appointmentId: appointment.id,
            description: `${service.name} / ${customerName}`,
            amount: paidAmount,
            rate: terms.commission,
            depositBase: terms.depositAmount,
            platformFee: platformFeeAmount,
            businessNet: paidAmount - platformFeeAmount,
            billingModel: "commission",
            createdAt: appointment.createdAt,
          }
        : null;

    updateDb((current) => ({
      ...current,
      appointments: [appointment, ...current.appointments],
      users:
        source !== "manual" || current.users.some((u) => u.id === customerId)
          ? current.users
          : [
              ...current.users,
              {
                id: customerId,
                name: customerName,
                phone: customerPhone,
                avatarUrl: appointment.customerAvatarUrl,
                role: "customer",
                cityId: business.cityId,
                createdAt: db.serverTime,
              },
            ],
      transactions: newTransaction ? [newTransaction, ...current.transactions] : current.transactions,
      campaigns: campaign
        ? current.campaigns.map((c) =>
            c.id === campaign!.id
              ? { ...c, usedCount: c.usedCount + 1, usedBy: [...(c.usedBy ?? []), customerId] }
              : c,
          )
        : current.campaigns,
    }));

    emitNotificationEvent("booking.created", {
      businessId: business.id,
      businessName: business.name,
      customerUserId: customerId,
      customerName,
      staffUserId: assignedStaff?.userId,
      serviceName: service.name,
      startsAt: appointment.startsAt,
    });

    if (campaign) {
      emitNotificationEvent("campaign.used", {
        businessId: business.id,
        customerUserId: customerId,
        customerName,
        businessName: business.name,
        code: campaign.code,
        used: campaign.usedCount + 1,
        max: campaign.maxRedemptions,
      });
    }

    return { ok: true, appointment };
  },

  updateStatus(id: string, next: AppointmentStatus): void {
    updateBookings([id], next);
  },
};

function atLimit(id: string, table: "services" | "staff", except: string) {
  const db = getDb();
  const business = db.businesses.find((b) => b.id === id);
  if (!business?.entitlements || !activePackage(business, db.serverTime)) return false;
  const limit = table === "services" ? business.entitlements.maxServices : business.entitlements.maxStaff;
  if (db[table].filter((r) => r.id !== except && r.businessId === id && r.active).length < limit) return false;
  pushToast({ title: labels.limitExceeded, tone: "danger" });
  return true;
}

export const businessService = {
  saveBusiness(input: {
    id?: string;
    name: string;
    categoryId: string;
    about: string;
    provinceId: string;
    cityId: string;
    neighborhoodId: string;
    address: string;
    lat: number;
    lng: number;
    coverUrl: string;
    paymentPolicy: PaymentPolicy;
    depositPercent: number;
  }): Business {
    const db = getDb();
    const user = getCurrentUser(db);
    const category = db.categories.find((c) => c.id === input.categoryId);
    const existing = input.id ? db.businesses.find((b) => b.id === input.id) : undefined;
    const saved: Business = existing
      ? {
          ...existing,
          name: input.name.trim(),
          categoryId: input.categoryId,
          category: category?.name ?? existing.category,
          about: input.about.trim(),
          provinceId: input.provinceId,
          cityId: input.cityId,
          neighborhoodId: input.neighborhoodId,
          address: input.address.trim(),
          lat: input.lat,
          lng: input.lng,
          coverUrl: input.coverUrl,
          paymentPolicy: input.paymentPolicy,
          depositPercent:
            input.paymentPolicy === "deposit"
              ? limitDeposit(input.depositPercent, db.terms)
              : input.paymentPolicy === "full"
                ? 100
                : 0,
        }
      : {
          id: `biz-${Date.now()}`,
          ownerId: user?.id ?? "user-negar",
          name: input.name.trim(),
          categoryId: input.categoryId,
          category: category?.name ?? "",
          about: input.about.trim(),
          isVerified: false,
          status: "active",
          coverUrl: input.coverUrl,
          galleryCount: 4,
          baseRating: 0,
          baseReviewCount: 0,
          provinceId: input.provinceId,
          cityId: input.cityId,
          neighborhoodId: input.neighborhoodId,
          address: input.address.trim(),
          distanceKm: 1.0,
          lat: input.lat,
          lng: input.lng,
          amenities: ["online_booking", "card_payment"],
          paymentPolicy: input.paymentPolicy,
          depositPercent:
            input.paymentPolicy === "deposit"
              ? limitDeposit(input.depositPercent, db.terms)
              : input.paymentPolicy === "full"
                ? 100
                : 0,
          slotIntervalMinutes: 30,
          weeklySchedule: structuredClone(defaultWeeklySchedule),
          billingModel: "commission",
          commissionRate: db.terms.commission,
          commissionOverride: null,
          createdAt: db.serverTime,
          packageStatus: "none",
          monthlySeries: [0, 0, 0, 0, 0, 0, 0],
          baseMonthlyIncome: 0,
        };

    updateDb((current) => ({
      ...current,
      businesses: existing
        ? current.businesses.map((b) => (b.id === saved.id ? saved : b))
        : [saved, ...current.businesses],
      users: current.users.map((u) => (u.id === current.currentUserId ? { ...u, businessId: saved.id } : u)),
      selectedCityId: saved.cityId,
    }));
    pushToast({ title: t("common.savedSuccess"), tone: "success" });
    return saved;
  },

  switchActiveBusiness(businessId: string): void {
    updateDb((db) => ({
      ...db,
      users: db.users.map((u) => (u.id === db.currentUserId ? { ...u, businessId } : u)),
    }));
  },

  upsertService(businessId: string, service: Omit<Service, "businessId">): void {
    if (service.active && atLimit(businessId, "services", service.id)) return;
    updateDb((db) => {
      const exists = db.services.some((s) => s.id === service.id);
      return {
        ...db,
        services: exists
          ? db.services.map((s) => (s.id === service.id ? { ...service, businessId } : s))
          : [{ ...service, businessId }, ...db.services],
      };
    });
    pushToast({ title: t("common.savedSuccess"), tone: "success" });
  },

  deleteService(serviceId: string): void {
    updateDb((db) => ({
      ...db,
      services: db.services.filter((s) => s.id !== serviceId),
    }));
  },

  updateSchedule(businessId: string, weeklySchedule: DaySchedule[], slotIntervalMinutes: number): void {
    updateDb((db) => ({
      ...db,
      businesses: db.businesses.map((b) =>
        b.id === businessId ? { ...b, weeklySchedule, slotIntervalMinutes } : b,
      ),
    }));
    pushToast({ title: t("common.savedSuccess"), tone: "success" });
  },

  upsertStaff(businessId: string, member: Omit<StaffMember, "businessId">): void {
    if (member.active && atLimit(businessId, "staff", member.id)) return;
    const db = getDb();
    const userId = member.userId ?? uid("worker");
    if (db.users.some((u) => u.phone === member.phone && u.id !== userId && u.role === "staff")) {
      pushToast({ title: t("auth.phoneInvalid"), tone: "danger" });
      return;
    }
    const record = { ...member, businessId, userId };
    const account = {
      id: userId,
      name: member.name,
      phone: member.phone,
      avatarUrl: member.avatarUrl,
      role: "staff" as const,
      cityId: db.businesses.find((b) => b.id === businessId)!.cityId,
      businessId,
      staffId: member.id,
      createdAt: db.serverTime,
    };
    updateDb((current) => ({
      ...current,
      staff: current.staff.some((s) => s.id === member.id)
        ? current.staff.map((s) => (s.id === member.id ? record : s))
        : [...current.staff, record],
      users: current.users.some((u) => u.id === userId)
        ? current.users.map((u) => (u.id === userId ? { ...u, ...account } : u))
        : [...current.users, account],
    }));
    pushToast({ title: t("common.savedSuccess"), tone: "success" });
  },

  toggleStaffPermission(staffId: string): void {
    updateDb((db) => ({
      ...db,
      staff: db.staff.map((s) =>
        s.id === staffId ? { ...s, canManageAppointments: !s.canManageAppointments } : s,
      ),
    }));
  },

  updatePaymentPolicy(businessId: string, paymentPolicy: PaymentPolicy, depositPercent: number): void {
    updateDb((db) => ({
      ...db,
      businesses: db.businesses.map((b) =>
        b.id === businessId
          ? {
              ...b,
              paymentPolicy,
              depositPercent:
                paymentPolicy === "deposit"
                  ? limitDeposit(depositPercent, db.terms)
                  : paymentPolicy === "full"
                    ? 100
                    : 0,
            }
          : b,
      ),
    }));
    pushToast({ title: t("common.savedSuccess"), tone: "success" });
  },

  activatePackage(businessId: string, packageId: string): void {
    const db = structuredClone(getDb());
    const business = db.businesses.find((b) => b.id === businessId);
    const pkg = db.packages.find((p) => p.id === packageId && p.active);
    if (!business || !pkg || getCurrentUser(db)?.businessId !== business.id) return;
    assignDraft(db, business, pkg, true);
    updateDb(() => db);
    emitNotificationEvent("package.activated", {
      businessId,
      businessName: business.name,
      packageName: pkg.name,
      amount: pkg.price,
    });
  },
};

export const notificationService = {
  markRead(notificationId: string): void {
    updateDb((db) => ({
      ...db,
      notifications: db.notifications.map((n) => (n.id === notificationId ? { ...n, read: true } : n)),
    }));
  },

  markAllRead(role: Role, userId?: string): void {
    updateDb((db) => ({
      ...db,
      notifications: db.notifications.map((n) => {
        if (n.recipientRole !== role) return n;
        if (n.recipientUserId && userId && n.recipientUserId !== userId) return n;
        return { ...n, read: true };
      }),
    }));
  },
};

export const devService = {
  resetAll(): void {
    resetDb();
    pushToast({ title: t("preview.resetDone"), tone: "primary" });
  },
};
