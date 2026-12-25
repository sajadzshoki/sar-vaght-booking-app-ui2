import type { Business, Campaign, PackagePlan } from "@/types/domain";
import labels from "@/i18n/adminData.fa.json";
import a from "@/i18n/admin.fa.json";
import { formatNumber } from "@/lib/format";
import { commit, uid } from "./access";
import { reference } from "./businessAdmin";
import { getDb } from "./store";
import { emitNotificationEvent } from "./notificationRegistry";
import { assignDraft, packageFeatures } from "./policy";

export function toggleCatalog(table: "packages" | "campaigns", ids: string[], active: boolean) {
  const rows =
    table === "packages"
      ? getDb().packages.map((p) => ({ id: p.id, name: p.name }))
      : getDb().campaigns.map((c) => ({ id: c.id, name: c.title }));
  commit(table, active ? "enable" : "disable", ids.map((id) => reference(rows, id).name).join(" / "), (db) => {
    const list: { id: string; active: boolean }[] = db[table];
    ids.forEach((id) => (reference(list, id).active = active));
  });
}

export function savePlan(input: Omit<PackagePlan, "id" | "features">, id?: string) {
  commit(
    "packages",
    id ? "update" : "create",
    input.name,
    (db) => {
      if (input.price < 0 || input.durationDays <= 0 || input.maxStaff < 1 || input.maxServices < 1)
        throw new Error(a.invalid);
      const plan = { ...input, features: packageFeatures(input), id: id ?? uid("plan") };
      if (id) Object.assign(reference(db.packages, id), plan);
      else db.packages.unshift(plan);
    },
    `${formatNumber(input.price)} ${labels.toman} / ${packageFeatures(input).join(" / ")}`,
  );
}

export function assignPlan(businessId: string, id: string, paid: boolean) {
  const db = getDb(),
    b = reference(db.businesses, businessId),
    plan = reference(db.packages, id);
  commit(
    "packages",
    "assign",
    b.name,
    (draft) => assignDraft(draft, reference(draft.businesses, businessId), plan, paid),
    `${plan.name} / ${formatNumber(paid ? plan.price : 0)} ${labels.toman}`,
  );
  emitNotificationEvent("package.activated", {
    businessId,
    businessName: b.name,
    packageName: plan.name,
    amount: paid ? plan.price : 0,
  });
}

export function expirePlans(items: Business[]) {
  commit("packages", "disable", items.map((b) => b.name).join(" / "), (db) => {
    for (const item of items) {
      const b = reference(db.businesses, item.id);
      b.packageExpiresAt = db.serverTime;
      b.packageStatus = "expired";
      b.billingModel = "commission";
    }
  });
}

export function saveOffer(input: Omit<Campaign, "id" | "imageUrl" | "usedBy" | "usedCount">, id?: string) {
  commit(
    "campaigns",
    id ? "update" : "create",
    input.title,
    (db) => {
      if (db.campaigns.some((c) => c.id !== id && c.code.toUpperCase() === input.code))
        throw new Error(labels.duplicateCode);
      const old = id ? reference(db.campaigns, id) : undefined;
      if (input.maxRedemptions < (old?.usedCount ?? 1) || input.discountPercent < 1 || input.discountPercent > 100)
        throw new Error(a.invalid);
      if (old) Object.assign(old, input);
      else
        db.campaigns.unshift({
          ...input,
          id: uid("campaign"),
          usedBy: [],
          usedCount: 0,
          imageUrl: "/media/promotions/beauty.webp",
        });
    },
    `${input.code} / ${formatNumber(input.maxRedemptions)}`,
  );
}
