import type { Terms } from "@/types/admin";
import a from "@/i18n/admin.fa.json";
import labels from "@/i18n/adminData.fa.json";
import settings from "@/i18n/system.fa.json";
import { formatNumber } from "@/lib/format";
import { commit } from "./access";
import { limitDeposit, rateFor } from "./policy";

export function savePolicy(next: Terms) {
  const valid = [next.earlyRefund, next.lateRefund, next.commission].every(
    (n) => Number.isInteger(n) && n >= 0 && n <= 100,
  );
  if (
    !valid ||
    next.windowHours < 0 ||
    next.minDeposit < 1 ||
    next.maxDeposit >= 100 ||
    next.minDeposit > next.maxDeposit ||
    next.lateRefund > next.earlyRefund ||
    limitDeposit(next.defaultDeposit, next) !== next.defaultDeposit
  )
    throw new Error(a.invalid);
  const summary = [
    [settings.commission, next.commission],
    [settings.threshold, next.windowHours],
    [settings.early, next.earlyRefund],
    [settings.late, next.lateRefund],
    [settings.minimum, next.minDeposit],
    [settings.maximum, next.maxDeposit],
    [settings.deposit, next.defaultDeposit],
  ]
    .map(([key, value]) => `${key}: ${formatNumber(Number(value))}`)
    .join(" / ");
  commit(
    "settings",
    "update",
    labels.policy,
    (db) => {
      db.terms = next;
      for (const b of db.businesses) {
        b.commissionRate = rateFor(b, next);
        if (b.paymentPolicy === "deposit") b.depositPercent = limitDeposit(b.depositPercent, next);
      }
    },
    summary,
  );
}
