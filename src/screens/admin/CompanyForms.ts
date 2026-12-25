import { a, activeOptions, activeValue, normalize, option } from "@/components/admin/format";
import { amount, asFlag, choice, flag, multi, named, question, type FormSpec } from "@/components/admin/Actions";
import type { Business, PaymentPolicy, SarVaghtDb, Service, StaffMember } from "@/types/domain";
import { saveCompany, saveService, saveStaff } from "@/services/businessAdmin";
import { allowed } from "@/services/access";
import e from "@/i18n/entities.fa.json";

export function companyForm(db: SarVaghtDb, b?: Business): FormSpec {
  const owners = db.users.filter((u) => u.role === "business" && !u.blocked);
  const canOverride = allowed(db, "settings", true);
  return {
    title: b ? e.editBusiness : e.newBusiness,
    submit: b ? a.save : e.addNew,
    initial: {
      name: b?.name ?? "",
      about: b?.about ?? "",
      categoryId: b?.categoryId ?? "",
      owner: b?.ownerId ?? "new",
      province: b?.provinceId ?? "",
      city: b?.cityId ?? "",
      area: b?.neighborhoodId ?? "",
      address: b?.address ?? "",
      policy: b?.paymentPolicy ?? "deposit",
      percent: String(b?.paymentPolicy === "deposit" ? b.depositPercent : db.terms.defaultDeposit),
      rate: String(b?.commissionOverride ?? ""),
      verified: asFlag(!!b?.isVerified),
    },
    fields: [
      named("name", e.businessName),
      choice(
        "categoryId",
        a.category,
        db.categories.filter((c) => c.active !== false && c.id !== "all"),
      ),
      { ...choice("owner", e.owner, [option("new", e.newOwner), ...owners]), hint: e.ownerHint },
      { ...named("ownerName", e.ownerName), show: (v) => v.owner === "new", half: true },
      { ...named("ownerPhone", e.ownerPhone), type: "phone", show: (v) => v.owner === "new", half: true },
      {
        ...choice(
          "province",
          a.province,
          db.provinces.filter((p) => p.active),
        ),
        half: true,
        reset: ["city", "area"],
      },
      {
        ...choice("city", a.city, (v) => db.cities.filter((c) => c.active && c.provinceId === v.province)),
        half: true,
        reset: ["area"],
      },
      choice("area", a.neighborhood, (v) => db.neighborhoods.filter((n) => n.active && n.cityId === v.city)),
      named("address", a.address),
      { ...named("about", a.about, false), type: "textarea" },
      {
        ...choice(
          "policy",
          e.paymentPolicy,
          (["none", "deposit", "full"] as const).map((k) => option(k, e[k])),
        ),
        half: true,
      },
      {
        ...amount("percent", e.percentDeposit, db.terms.minDeposit, db.terms.maxDeposit),
        show: (v) => v.policy === "deposit",
      },
      {
        ...amount("rate", e.commissionOverride),
        required: false,
        hint: e.commissionHint,
        half: false,
        show: () => canOverride,
      },
      flag("verified", e.verify),
    ],
    validate: (v) => ({
      name: db.businesses.some(
        (r) => r.id !== b?.id && r.cityId === v.city && normalize(r.name) === normalize(v.name),
      )
        ? a.duplicate
        : undefined,
      ownerPhone: v.owner === "new" && db.users.some((u) => u.phone === v.ownerPhone) ? a.duplicate : undefined,
    }),
    confirm: b ? e.saveBiz : (v) => question(e.newBusiness, [v.name]),
    save: (v) =>
      saveCompany({
        id: b?.id,
        name: v.name,
        about: v.about,
        categoryId: v.categoryId,
        ownerId: v.owner === "new" ? "" : v.owner,
        ownerName: v.ownerName,
        ownerPhone: v.ownerPhone,
        provinceId: v.province,
        cityId: v.city,
        neighborhoodId: v.area,
        address: v.address,
        paymentPolicy: v.policy as PaymentPolicy,
        depositPercent: v.policy === "deposit" ? +v.percent : v.policy === "full" ? 100 : 0,
        commissionOverride: canOverride ? (v.rate ? +v.rate : null) : b?.commissionOverride,
        isVerified: !!v.verified,
      }),
  };
}

export function serviceForm(db: SarVaghtDb, b: Business, svc?: Service): FormSpec {
  return {
    title: svc ? e.editService : e.newService,
    fields: [
      named("name", e.serviceName),
      amount("duration", e.duration, 1, 1440),
      amount("price", a.price, 0, 999999999),
      choice("active", a.status, activeOptions),
    ],
    initial: {
      name: svc?.name ?? "",
      duration: String(svc?.durationMinutes ?? 60),
      price: String(svc?.price ?? ""),
      active: activeValue(svc?.active),
    },
    validate: (v) => ({
      name: db.services.some(
        (s) => s.businessId === b.id && s.id !== svc?.id && normalize(s.name) === normalize(v.name),
      )
        ? a.duplicate
        : undefined,
    }),
    confirm: svc ? e.confirmEdit : undefined,
    save: (v) =>
      saveService(
        b.id,
        { name: v.name, durationMinutes: +v.duration, price: +v.price, active: v.active === "active" },
        svc?.id,
      ),
  };
}

export function staffForm(db: SarVaghtDb, b: Business, member?: StaffMember): FormSpec {
  return {
    title: member ? e.staffEdit : e.staffNew,
    fields: [
      named("name", a.name),
      { ...named("phone", a.phone), type: "phone" },
      named("roleTitle", e.expertise),
      {
        key: "services",
        type: "multi",
        label: a.services,
        options: db.services.filter((s) => s.businessId === b.id),
        hint: e.serviceHint,
      },
      flag("can", e.canManage),
      flag("active", a.enabled),
    ],
    initial: {
      name: member?.name ?? "",
      phone: member?.phone ?? "",
      roleTitle: member?.roleTitle ?? "",
      services: member?.serviceIds.join(",") ?? "",
      can: asFlag(!!member?.canManageAppointments),
      active: asFlag(member?.active !== false),
    },
    validate: (v) => ({
      phone: db.users.some((u) => u.id !== member?.userId && u.phone === v.phone) ? a.duplicate : undefined,
    }),
    confirm: e.confirmEdit,
    save: (v) =>
      saveStaff(
        b.id,
        {
          name: v.name,
          phone: v.phone,
          roleTitle: v.roleTitle,
          serviceIds: multi(v.services),
          canManageAppointments: !!v.can,
          active: !!v.active,
        },
        member?.id,
      ),
  };
}
