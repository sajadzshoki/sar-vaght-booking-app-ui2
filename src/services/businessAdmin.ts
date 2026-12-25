import type {
  Business,
  Category,
  PaymentPolicy,
  Role,
  SarVaghtDb,
  Service,
  StaffMember,
  User,
} from "@/types/domain";
import labels from "@/i18n/adminData.fa.json";
import a from "@/i18n/admin.fa.json";
import { commit, requireAccess, uid } from "./access";
import { defaultWeeklySchedule } from "./api";
import { activePackage, rateFor } from "./policy";
import { formatNumber } from "@/lib/format";
import { getDb } from "./store";

export const reference = <T extends { id: string }>(items: T[], id: string) => {
  const row = items.find((r) => r.id === id);
  if (!row) throw new Error(a.missing);
  return row;
};
export function userDraft(db: SarVaghtDb, name: string, phone: string, role: Role, cityId: string) {
  if (!name || !/^09\d{9}$/.test(phone)) throw new Error(a.invalidPhone);
  if (db.users.some((u) => u.phone === phone)) throw new Error(a.duplicate);
  const user: User = {
    id: uid("user"),
    name,
    phone,
    role,
    cityId,
    avatarUrl: `/media/people/p${db.users.length % 12}.jpg`,
    createdAt: db.serverTime,
  };
  db.users.push(user);
  return user;
}
function image(db: SarVaghtDb, category: Category) {
  return db.businesses.find((b) => b.categoryId === category.id)?.coverUrl ?? db.businesses[0].coverUrl;
}

type BusinessInput = Pick<
  Business,
  | "name"
  | "address"
  | "about"
  | "provinceId"
  | "cityId"
  | "neighborhoodId"
  | "categoryId"
  | "ownerId"
  | "depositPercent"
  | "commissionOverride"
  | "isVerified"
> & {
  id?: string;
  ownerName: string;
  ownerPhone: string;
  paymentPolicy: PaymentPolicy;
};
export function saveCompany(input: BusinessInput) {
  commit(
    "businesses",
    input.id ? "update" : "create",
    input.name,
    (db) => {
      const { id, ownerName, ownerPhone, ...values } = input;
      const old = id ? reference(db.businesses, id) : null;
      const category = reference(db.categories, values.categoryId);
      const province = reference(db.provinces, values.provinceId);
      const city = reference(db.cities, values.cityId);
      const neighborhood = reference(db.neighborhoods, values.neighborhoodId);
      if (
        !province.active ||
        !city.active ||
        !neighborhood.active ||
        category.active === false ||
        category.id === "all" ||
        city.provinceId !== province.id ||
        neighborhood.cityId !== city.id
      )
        throw new Error(a.invalid);
      if (
        values.paymentPolicy === "deposit" &&
        (values.depositPercent < db.terms.minDeposit || values.depositPercent > db.terms.maxDeposit)
      )
        throw new Error(a.invalidNumber);
      if ((old?.commissionOverride ?? null) !== (values.commissionOverride ?? null)) requireAccess(db, "settings");
      const owner = values.ownerId
        ? reference(db.users, values.ownerId)
        : userDraft(db, ownerName, ownerPhone, "business", city.id);
      if (owner.role !== "business" || owner.blocked) throw new Error(a.invalid);
      const result: Business = {
        id: id ?? uid("biz"),
        status: "active",
        baseRating: 0,
        baseReviewCount: 0,
        galleryCount: 1,
        distanceKm: 1,
        lat: 35.701,
        lng: 51.391,
        amenities: ["online_booking", "card_payment"],
        slotIntervalMinutes: 30,
        weeklySchedule: structuredClone(defaultWeeklySchedule),
        baseMonthlyIncome: 0,
        monthlySeries: [0, 0, 0, 0, 0, 0, 0],
        billingModel: "commission",
        packageStatus: "none",
        createdAt: db.serverTime,
        ...old,
        ...values,
        ownerId: owner.id,
        commissionRate: values.commissionOverride ?? db.terms.commission,
        category: old?.categoryId === category.id ? old.category : category.name,
        coverUrl: old?.categoryId === category.id ? old.coverUrl : image(db, category),
      };
      if (old) Object.assign(old, result);
      else db.businesses.unshift(result);
      owner.businessId ??= result.id;
      if (old && db.users.some((u) => u.id !== owner.id && u.role === "business" && u.businessId === id)) {
        for (const user of db.users.filter(
          (u) => u.role === "business" && u.id !== owner.id && u.businessId === id,
        )) {
          user.businessId = db.businesses.find((b) => b.ownerId === user.id)?.id;
        }
      }
    },
    `${input.address} / ${a.nav.finance}: ${input.commissionOverride == null ? a.default : formatNumber(input.commissionOverride)}`,
  );
}

export function changeCompanies(items: Business[], op: "suspend" | "restore" | "verify" | "unverify") {
  commit(
    "businesses",
    op === "unverify" ? "update" : op,
    items.map((b) => b.name).join(" / "),
    (db) => {
      items.forEach((item) => {
        const b = reference(db.businesses, item.id);
        if (op === "verify" || op === "unverify") b.isVerified = op === "verify";
        else b.status = op === "suspend" ? "inactive" : "active";
      });
    },
    op === "unverify" ? a.disable : "",
  );
}

export function saveService(
  bizId: string,
  input: Pick<Service, "name" | "active" | "durationMinutes" | "price">,
  id?: string,
) {
  commit(
    "businesses",
    id ? "update" : "create",
    input.name,
    (db) => {
      const biz = reference(db.businesses, bizId);
      if (
        input.active &&
        activePackage(biz, db.serverTime) &&
        biz.entitlements &&
        db.services.filter((s) => s.businessId === bizId && s.id !== id && s.active).length >=
          biz.entitlements.maxServices
      )
        throw new Error(labels.limitExceeded);
      if (id)
        Object.assign(
          reference(
            db.services.filter((s) => s.businessId === bizId),
            id,
          ),
          input,
        );
      else db.services.push({ ...input, id: uid("service"), businessId: bizId, imageUrl: biz.coverUrl });
    },
    `${a.services} / ${formatNumber(input.price)} ${a.toman}`,
  );
}

export function saveStaff(
  bizId: string,
  input: Pick<StaffMember, "name" | "phone" | "roleTitle" | "active" | "canManageAppointments" | "serviceIds">,
  id?: string,
) {
  commit(
    "businesses",
    id ? "update" : "create",
    input.name,
    (db) => {
      const biz = reference(db.businesses, bizId);
      const old = id
        ? reference(
            db.staff.filter((s) => s.businessId === bizId),
            id,
          )
        : undefined;
      if (
        input.active &&
        activePackage(biz, db.serverTime) &&
        biz.entitlements &&
        db.staff.filter((s) => s.businessId === bizId && s.id !== id && s.active).length >=
          biz.entitlements.maxStaff
      )
        throw new Error(labels.limitExceeded);
      const user = old?.userId
        ? reference(db.users, old.userId)
        : userDraft(db, input.name, input.phone, "staff", biz.cityId);
      if (db.users.some((u) => u.id !== user.id && u.phone === input.phone)) throw new Error(a.duplicate);
      const staff: StaffMember = {
        ...input,
        businessId: bizId,
        id: id ?? uid("staff"),
        userId: user.id,
        avatarUrl: user.avatarUrl,
      };
      Object.assign(user, { name: input.name, phone: input.phone, businessId: bizId, staffId: staff.id });
      if (old) Object.assign(old, staff);
      else db.staff.push(staff);
    },
    a.team,
  );
}

export function overrideCommission(businessId: string, next: number | null) {
  commit(
    "settings",
    "update",
    reference(getDb().businesses, businessId).name,
    (db) => {
      if (next !== null && (!Number.isFinite(next) || next < 0 || next > 100)) throw new Error(a.invalid);
      const b = reference(db.businesses, businessId);
      b.commissionOverride = next;
      b.commissionRate = rateFor(b, db.terms);
    },
    next === null ? a.default : formatNumber(next),
  );
}

export function blockUsers(users: User[], blocked: boolean) {
  commit("users", blocked ? "block" : "unblock", users.map((u) => u.name).join(" / "), (db) => {
    for (const item of users) {
      const u = reference(db.users, item.id);
      if (u.role !== "customer" && u.role !== "staff") throw new Error(a.accessDenied);
      u.blocked = blocked;
    }
  });
}

export function saveCustomer(name: string, phone: string, cityId: string, address: string, id?: string) {
  commit(
    "users",
    id ? "update" : "create",
    name,
    (db) => {
      const user = id ? reference(db.users, id) : userDraft(db, name, phone, "customer", cityId);
      if (user.role !== "customer" || !reference(db.cities, cityId).active) throw new Error(a.accessDenied);
      if (db.users.some((u) => u.id !== user.id && u.phone === phone)) throw new Error(a.duplicate);
      if (cityId !== user.cityId) user.neighborhoodId = undefined;
      Object.assign(user, { name, phone, cityId, address });
    },
    a.customer,
  );
}
