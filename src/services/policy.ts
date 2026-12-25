import type { BookingTerms, Entitlements, Terms } from "@/types/admin";
import type { Appointment, Business, PackagePlan, PaymentPolicy, SarVaghtDb, Transaction } from "@/types/domain";
import { formatNumber } from "@/lib/format";
import labels from "@/i18n/adminData.fa.json";

export function rateFor(b: Business, policy: Terms) {
  return b.commissionOverride ?? policy.commission;
}

export function limitDeposit(n: number, terms: Terms) {
  return Math.min(terms.maxDeposit, Math.max(terms.minDeposit, n));
}

export function snapshot(terms: Terms, b: Business, payment: PaymentPolicy, total: number): BookingTerms {
  const depositPercent = payment === "deposit" ? limitDeposit(b.depositPercent, terms) : 0;
  return {
    ...terms,
    commission: rateFor(b, terms),
    depositPercent,
    depositAmount: Math.round((total * depositPercent) / 100),
  };
}

export function cancellation(apt: Appointment, at: string) {
  const terms = apt.terms!;
  const early = Date.parse(apt.startsAt) - Date.parse(at) >= terms.windowHours * 3600000;
  const rate = early ? terms.earlyRefund : terms.lateRefund;
  const refund = Math.round((apt.paidAmount * rate) / 100);
  return { early, rate, refund, ...reversal(apt, refund) };
}

export function commission(terms: BookingTerms, refunded = 0) {
  return Math.round((Math.max(0, terms.depositAmount - refunded) * terms.commission) / 100);
}

/** Calculate the fee on the remaining deposit, not a percentage of each refund (rounding). */
export function reversal(apt: Appointment, amount: number) {
  const before = apt.refundedAmount ?? 0;
  const fee = commission(apt.terms!, before) - commission(apt.terms!, before + amount);
  return { fee, base: Math.max(0, Math.min(apt.terms!.depositAmount - before, amount)), business: amount - fee };
}

export function refundDraft(db: SarVaghtDb, apt: Appointment, amount: number, reason: string, actor: string) {
  if (!Number.isSafeInteger(amount) || amount <= 0 || amount > apt.paidAmount || !reason.trim())
    throw new Error(labels.badRefund);
  const { fee, base, business } = reversal(apt, amount);
  const onlineBase = apt.paymentPolicy === "full" ? apt.finalPrice : apt.terms!.depositAmount;
  const onlineRemaining = Math.max(0, onlineBase - (apt.refundedAmount ?? 0));
  const tx: Transaction = {
    id: `refund-${apt.id}-${db.transactions.length}`,
    type: "refund",
    businessId: apt.businessId,
    businessName: db.businesses.find((b) => b.id === apt.businessId)!.name,
    appointmentId: apt.id,
    description: reason,
    amount: -amount,
    depositBase: -base,
    rate: apt.terms!.commission,
    platformFee: -fee,
    businessNet: -business,
    venueAmount: -Math.max(0, amount - onlineRemaining),
    billingModel: "commission",
    createdAt: db.serverTime,
  };
  db.transactions.unshift(tx);
  apt.refundedAmount = (apt.refundedAmount ?? 0) + amount;
  apt.platformFeeAmount -= fee;
  apt.paidAmount -= amount;
  apt.paymentStatus = apt.paidAmount === 0 ? "unpaid" : "deposit_paid";
  apt.timeline!.push({
    at: db.serverTime,
    status: "refund",
    by: actor,
    note: `${reason} (${formatNumber(amount)} ${labels.toman})`,
  });
}

export function entitlements(plan: Entitlements): Entitlements {
  const { maxServices, maxStaff, featured, extendedCalendar } = plan;
  return { maxServices, maxStaff, featured, extendedCalendar };
}

export function packageFeatures(features: Entitlements) {
  return [
    `${formatNumber(features.maxStaff)} ${labels.staffLimit}`,
    `${formatNumber(features.maxServices)} ${labels.serviceLimit}`,
    ...(features.featured ? [labels.featured] : []),
    ...(features.extendedCalendar ? [labels.extended] : []),
  ];
}

export function activePackage(business: Business, now: string) {
  return (
    !!business.activePackageId &&
    business.packageStatus === "active" &&
    Date.parse(business.packageExpiresAt ?? "") > Date.parse(now)
  );
}

export function assignDraft(db: SarVaghtDb, b: Business, plan: PackagePlan, paid: boolean) {
  if (!plan.active) throw new Error(labels.disabledPackage);
  const same = activePackage(b, db.serverTime) && b.activePackageId === plan.id;
  const start = same ? b.packageExpiresAt! : db.serverTime;
  b.activePackageId = plan.id;
  b.entitlements = entitlements(plan);
  b.packageStatus = "active";
  b.packageStartsAt = same ? b.packageStartsAt : start;
  b.packageExpiresAt = new Date(Date.parse(start) + plan.durationDays * 86400000).toISOString();
  b.billingModel = "package";
  if (paid)
    db.transactions.unshift({
      id: `plan-${b.id}-${db.transactions.length}`,
      type: "package_purchase",
      businessId: b.id,
      businessName: b.name,
      packageId: plan.id,
      description: plan.name,
      amount: plan.price,
      platformFee: 0,
      businessNet: 0,
      depositBase: 0,
      rate: 0,
      billingModel: "package",
      createdAt: db.serverTime,
    });
}

export function enabledBusiness(db: SarVaghtDb, b: Business) {
  return (
    b.status === "active" &&
    db.categories.some((c) => c.id === b.categoryId && c.active !== false) &&
    db.provinces.some((p) => p.id === b.provinceId && p.active) &&
    db.cities.some((c) => c.id === b.cityId && c.provinceId === b.provinceId && c.active) &&
    db.neighborhoods.some((n) => n.id === b.neighborhoodId && n.cityId === b.cityId && n.active)
  );
}
