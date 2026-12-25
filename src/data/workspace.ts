import extra from "./admin-seed.json";
import base from "./seed.json";
import type { Appointment, Business, SarVaghtDb, User } from "@/types/domain";
import { areas, type MessageTemplate } from "@/types/admin";
import { addMinutesIso } from "@/lib/format";
import { commission, entitlements, packageFeatures, refundDraft, snapshot } from "@/services/policy";

const photo = (i: number) => `/media/people/p${i % 12}.jpg`;
const person = (i: number) =>
  `${extra.firstNames[i % extra.firstNames.length]} ${extra.lastNames[i % extra.lastNames.length]}`;
const idPhone = (i: number) => `0938${String(1052275 + i * 1157).padStart(7, "0")}`;
const lists = (i: number) => [1, 2, 3, 7, 4, 10, 6, 5, 9, 8, 11, 0][(i + Math.floor(i / 12) * 2) % 12];

/** Upgrade the original local demo once. Fixture generation is deterministic and never repeated on reload. */
export function workspace(saved?: Partial<SarVaghtDb>): SarVaghtDb {
  if (saved?.schema === 2) return { mutedEvents: [], ...saved } as SarVaghtDb;
  const db = structuredClone({ ...base, ...saved }) as unknown as SarVaghtDb;
  const at = (days: number, hour = 10, min = 0) =>
    addMinutesIso(`${db.serverTime.slice(0, 10)}T00:00:00+03:30`, days * 1440 + hour * 60 + min);
  db.schema = 2;
  db.terms = { ...extra.terms };
  db.audit = [];
  db.mutedEvents = [];
  db.settlements = [];
  db.adminRoles = extra.roles.map((r) => ({
    id: r.id,
    name: r.name,
    permissions: Object.fromEntries(
      areas.flatMap<[string, "edit" | "view"]>((area) =>
        r.manage.includes("*") || r.manage.includes(area)
          ? [[area, "edit"]]
          : r.view.includes("*") || r.view.includes(area)
            ? [[area, "view"]]
            : [],
      ),
    ),
  }));
  db.templates = extra.templates.map(
    ([event, role, title, body], i) =>
      ({ id: `tpl-${i}`, event, recipients: [role], title, body, active: true }) as MessageTemplate,
  );
  const admins: User[] = extra.admins.map(([name, phone, adminRoleId, index], i) => ({
    id: i === 0 ? "user-admin" : `admin-${i}`,
    name: String(name),
    phone: String(phone),
    adminRoleId: String(adminRoleId),
    cityId: "city-tehran",
    role: "admin",
    avatarUrl: photo(+index),
    createdAt: at(-180 + i * 16),
    blocked: i === 5,
  }));
  db.users = [...db.users.filter((u) => u.id !== "user-admin"), ...admins];
  db.packages = [
    ...extra.plans.map((p) => ({
      ...p,
      active: db.packages.find((old) => old.id === p.id)?.active ?? p.active,
      features: packageFeatures(p),
    })),
    ...db.packages
      .filter((p) => !extra.plans.some((row) => row.id === p.id))
      .map((p) => ({ ...extra.plans[0], ...p })),
  ];
  db.categories.forEach((c, i) => {
    c.order = i;
    c.active = true;
  });
  extra.categories.forEach(([id, name, icon]) =>
    db.categories.push({ id, name, icon: icon as "grid", active: false, order: db.categories.length }),
  );
  extra.regions.forEach(([province, city, n1, n2], i) => {
    const provinceId = `reg-${i}`,
      cityId = `town-${i}`;
    db.provinces.push({ id: provinceId, name: province, active: true });
    db.cities.push({ id: cityId, provinceId, name: city, active: true });
    [n1, n2].forEach((name, j) => db.neighborhoods.push({ id: `district-${i}-${j}`, cityId, name, active: true }));
  });
  const categories = ["health", "barber", "sport", "car"];
  const initialCount = db.businesses.length;
  extra.businessNames.forEach((name, i) => {
    const id = `place-${i}`;
    const categoryId = categories[i % 4];
    const sample = db.businesses.find((b) => b.categoryId === categoryId)!;
    const city = db.cities[1 + ((i + 4) % (db.cities.length - 1))];
    const neighborhood = db.neighborhoods.filter((n) => n.cityId === city.id);
    const area = neighborhood[i % neighborhood.length];
    const plan = i % 3 === 1 ? db.packages[i % 2] : undefined;
    const business: Business = {
      ...structuredClone(sample),
      name,
      id,
      ownerId: `owner-${i}`,
      address: extra.addresses[i % extra.addresses.length],
      about: `${name}، ${city.name}، ${area.name}`,
      cityId: city.id,
      provinceId: city.provinceId,
      neighborhoodId: area.id,
      isVerified: i % 5 !== 0,
      status: i === 9 || i === 15 ? "inactive" : "active",
      baseRating: 4 + (i % 9) / 10,
      baseReviewCount: 32 + i * 4,
      activePackageId: plan?.id,
      packageStatus: plan ? (i % 4 === 1 ? "active" : "expired") : "none",
      packageExpiresAt: plan ? at(i % 4 === 1 ? 5 + i : -5) : undefined,
    };
    db.businesses.push(business);
    const source = db.services.find((s) => s.businessId === sample.id) ?? {
      active: true,
      durationMinutes: 60,
      imageUrl: business.coverUrl,
    };
    db.services.push({
      ...source,
      id: `service-${i}`,
      businessId: id,
      name: extra.serviceNames[i],
      price: 360000 + ((i * 7) % 18) * 65000,
    });
  });
  db.businesses.forEach((b, i) => {
    const thumb =
      i < initialCount
        ? extra.thumbnails[b.id as keyof typeof extra.thumbnails]
        : extra.branchImages[i - initialCount];
    if (thumb != null) b.thumbnailUrl = `/media/branches/b${thumb}.jpg`;
    b.createdAt = b.createdAt ?? at(i < initialCount ? -226 - i : -210 + (i - initialCount) * 9);
    b.commissionOverride = b.commissionRate === db.terms.commission ? null : b.commissionRate;
    b.billingModel = b.packageStatus === "active" ? "package" : "commission";
    b.baseMonthlyIncome = 0;
    const plan = db.packages.find((p) => p.id === b.activePackageId);
    if (plan && b.packageExpiresAt) {
      b.packageStartsAt = addMinutesIso(b.packageExpiresAt, -plan.durationDays * 1440);
      b.entitlements = entitlements(plan);
    }
    if (!db.users.some((u) => u.id === b.ownerId))
      db.users.push({
        id: b.ownerId,
        name: person(i + 400),
        role: "business",
        phone: idPhone(i + 400),
        cityId: b.cityId,
        businessId: b.id,
        avatarUrl: photo(i),
      });
    if (!db.staff.some((s) => s.businessId === b.id)) {
      db.staff.push({
        id: `worker-${i}`,
        businessId: b.id,
        name: person(i + 256),
        phone: idPhone(i + 256),
        avatarUrl: photo(lists(i)),
        serviceIds: [],
        roleTitle: extra.staff,
        active: true,
        canManageAppointments: true,
      });
    }
  });
  db.staff.forEach((s, i) => {
    s.userId ??= `account-${s.id}`;
    if (!db.users.some((u) => u.id === s.userId))
      db.users.push({
        id: s.userId,
        name: s.name,
        phone: s.phone,
        avatarUrl: s.avatarUrl,
        role: "staff",
        staffId: s.id,
        businessId: s.businessId,
        cityId: db.businesses.find((b) => b.id === s.businessId)!.cityId,
        createdAt: at(-200 + i * 4),
      });
  });
  for (const apt of db.appointments) {
    if (!db.users.some((u) => u.id === apt.customerId))
      db.users.push({
        id: apt.customerId,
        role: "customer",
        cityId: "city-tehran",
        avatarUrl: apt.customerAvatarUrl,
        name: apt.customerName,
        phone: apt.customerPhone,
        createdAt: at(-195),
      });
  }
  const customers: User[] = Array.from({ length: 184 }, (_, i) => ({
    id: `client-${i}`,
    name: person(i),
    phone: idPhone(i),
    avatarUrl: photo(lists(i)),
    cityId: db.cities[i % db.cities.length].id,
    role: "customer",
    createdAt: at(-235 + Math.floor(i * 1.26)),
    blocked: i > 172 && i % 2 === 0,
  }));
  db.users.push(...customers);
  db.users.forEach((u, i) => (u.createdAt ??= at(-252 + (i % 60))));
  db.campaigns.push(
    ...extra.campaigns.map(([title, code, categoryId, discountPercent, maxRedemptions, usedCount], i) => ({
      id: `offer-${i}`,
      title: String(title),
      code: String(code),
      categoryId: String(categoryId),
      discountPercent: +discountPercent,
      maxRedemptions: +maxRedemptions,
      usedCount: +usedCount,
      imageUrl: db.campaigns[0].imageUrl,
      subtitle: String(title),
      active: i === 1 || i === 3,
    })),
  );
  db.campaigns.forEach(
    (c) =>
      (c.usedBy = [
        ...new Set(db.appointments.filter((apt) => apt.campaignId === c.id).map((apt) => apt.customerId)),
      ]),
  );
  db.reviews.forEach((r) => {
    r.baseline = true;
    r.moderation = "published";
  });
  db.transactions.forEach((tx) => {
    if (tx.type === "package_purchase") {
      tx.platformFee = 0;
      tx.depositBase = 0;
      tx.rate = 0;
    }
  });

  function hydrate(apt: Appointment, b: Business) {
    apt.terms = snapshot(db.terms, b, apt.paymentPolicy, apt.finalPrice);
    if (apt.platformCommissionRate != null) apt.terms.commission = apt.platformCommissionRate;
    if (apt.paymentPolicy === "deposit" && apt.paidAmount < apt.finalPrice)
      apt.terms.depositAmount = apt.paidAmount;
    apt.platformCommissionRate = apt.terms.commission;
    apt.platformFeeAmount = commission(apt.terms);
    apt.refundedAmount = 0;
    apt.billingModel = "commission";
    apt.timeline = [{ at: apt.createdAt, status: "confirmed", by: apt.customerName }];
    if (apt.status !== "confirmed")
      apt.timeline.push({
        at:
          apt.status === "completed"
            ? apt.endsAt
            : apt.status === "cancelled"
              ? addMinutesIso(apt.createdAt, 20)
              : apt.startsAt,
        status: apt.status,
        by: b.name,
      });
    let entries = db.transactions.filter((tx) => tx.appointmentId === apt.id);
    if (!entries.length && apt.paidAmount > 0) {
      entries = [
        {
          id: `pay-${apt.id}`,
          type: "booking_payment",
          businessId: b.id,
          businessName: b.name,
          appointmentId: apt.id,
          description: `${apt.serviceName} / ${apt.customerName}`,
          amount: apt.paidAmount,
          platformFee: 0,
          businessNet: 0,
          billingModel: "commission",
          createdAt: apt.paymentPolicy === "none" ? apt.endsAt : apt.createdAt,
        },
      ];
      db.transactions.push(...entries);
    }
    let baseLeft = apt.terms.depositAmount;
    entries
      .sort((x, y) => Date.parse(x.createdAt) - Date.parse(y.createdAt))
      .forEach((tx) => {
        tx.depositBase = Math.min(tx.amount, baseLeft);
        tx.venueAmount = apt.paymentPolicy === "full" ? 0 : tx.amount - tx.depositBase;
        tx.rate = apt.terms!.commission;
        tx.platformFee = Math.round((tx.depositBase * tx.rate) / 100);
        tx.billingModel = "commission";
        tx.businessNet = tx.amount - tx.platformFee;
        baseLeft -= tx.depositBase;
      });
  }
  db.appointments.forEach((apt) =>
    hydrate(
      apt,
      db.businesses.find((b) => b.id === apt.businessId)!,
    ),
  );

  // The approved monthly salon total now consists of real historical rows, not a flat offset.
  const salon = db.businesses.find((b) => b.id === "aria-beauty")!;
  extra.salonHistory.forEach(([day, service, hour], i) => {
    const svc = db.services.find((s) => s.id === `svc-${service}`);
    if (!svc) return;
    const u = customers[(i + 1) * 2],
      member = db.staff.find((s) => s.serviceIds.includes(svc.id));
    const reduction = i === 2 ? extra.historicDiscount : 0,
      price = svc.price - reduction;
    const startsAt = at(-Number(day), Number(hour));
    const apt: Appointment = {
      id: `apt-${950 + i}`,
      businessId: salon.id,
      customerId: u.id,
      customerName: u.name,
      customerPhone: u.phone,
      customerAvatarUrl: u.avatarUrl,
      serviceId: svc.id,
      serviceName: svc.name,
      serviceDurationMinutes: svc.durationMinutes,
      servicePrice: svc.price,
      staffId: member?.id,
      staffName: member?.name,
      startsAt,
      endsAt: addMinutesIso(startsAt, svc.durationMinutes),
      createdAt: at(-Number(day), 8, i),
      paymentPolicy: "deposit",
      paidAmount: price,
      paymentStatus: "paid",
      source: "online",
      status: "completed",
      discountAmount: reduction,
      finalPrice: price,
      platformCommissionRate: salon.commissionRate,
      platformFeeAmount: 0,
      billingModel: "commission",
    };
    db.appointments.push(apt);
    hydrate(apt, salon);
  });

  // Keep primary customer and salon fixtures intact, and add history from other branches.
  const places = db.businesses.slice(1);
  let index = 0;
  for (let d = 0; d < 180; d++) {
    const count =
      d === 0
        ? 12
        : Math.max(
            2,
            Math.round(
              4 + (180 - d) / 62 + Math.sin(d * 0.77) * 2 + Math.sin(d * 0.31) * 1.6 + Math.cos(d * 1.27) * 1.3,
            ),
          );
    for (let j = 0; j < count; j++, index++) {
      const b = places[(j * 7 + d * 13 + 2) % places.length];
      if (Date.parse(b.createdAt!) > Date.parse(at(-d)) || b.status === "inactive") continue;
      const user = customers[(index * 3 + d) % Math.min(170, Math.floor((233 - d) / 1.26))];
      const svc = db.services.find((s) => s.businessId === b.id);
      if (!svc) continue;
      const staff = db.staff.find((s) => s.businessId === b.id)!;
      const status =
        index % 8 === 2 && d > 0
          ? "cancelled"
          : d === 0 && j % 3 === 1
            ? "in_progress"
            : d < 7 && (index % 3 !== 1 || d === 0)
              ? "confirmed"
              : "completed";
      const startsAt =
        status === "confirmed"
          ? at(1 + (index % 7), 11 + ((index * 3) % 7))
          : status === "in_progress"
            ? at(0, 10, 30)
            : at(-d, 10 + (j % 8), 30);
      const createdAt = at(-d, d === 0 ? 10 : 8, d === 0 ? 28 - j * 2 : 58 - j * 4);
      const offer =
        index % 3 !== 0 && d > 2
          ? db.campaigns.find(
              (c) =>
                c.usedBy!.length < c.usedCount &&
                !c.usedBy!.includes(user.id) &&
                (c.categoryId === "all" || c.categoryId === b.categoryId),
            )
          : undefined;
      if (offer) offer.usedBy!.push(user.id);
      const discount = offer ? Math.round((svc.price * offer.discountPercent) / 100) : 0;
      const finalPrice = svc.price - discount;
      const terms = snapshot(db.terms, b, b.paymentPolicy, finalPrice);
      const paid = status === "completed" || b.paymentPolicy === "full" ? finalPrice : terms.depositAmount;
      const apt: Appointment = {
        id: `apt-${8010 - index}`,
        businessId: b.id,
        customerId: user.id,
        customerName: user.name,
        customerPhone: user.phone,
        customerAvatarUrl: user.avatarUrl,
        serviceId: svc.id,
        serviceName: svc.name,
        servicePrice: svc.price,
        serviceDurationMinutes: svc.durationMinutes,
        staffId: staff.id,
        staffName: staff.name,
        startsAt,
        endsAt: addMinutesIso(startsAt, svc.durationMinutes),
        createdAt,
        source: b.paymentPolicy === "none" && index % 2 ? "manual" : "online",
        status,
        paymentPolicy: b.paymentPolicy,
        paidAmount: paid,
        paymentStatus: paid === 0 ? "unpaid" : paid === finalPrice ? "paid" : "deposit_paid",
        billingModel: "commission",
        campaignId: offer?.id,
        discountAmount: discount,
        finalPrice,
        platformFeeAmount: 0,
        platformCommissionRate: terms.commission,
      };
      db.appointments.push(apt);
      hydrate(apt, b);
      if (status === "cancelled" && paid) {
        const time = db.serverTime;
        db.serverTime = addMinutesIso(createdAt, 20);
        refundDraft(db, apt, Math.round((paid * terms.lateRefund) / 100), extra.autoRefund, b.name);
        db.serverTime = time;
      }
      if (status === "completed" && index % 4 === 0 && d < 45) {
        const moderation = index % 7 === 0 ? "hidden" : index % 5 === 0 ? "pending" : "published";
        db.reviews.push({
          id: `feedback-${index}`,
          appointmentId: apt.id,
          businessId: b.id,
          customerId: user.id,
          customerName: user.name,
          customerAvatarUrl: user.avatarUrl,
          serviceName: svc.name,
          createdAt: addMinutesIso(apt.endsAt, 32),
          rating: [5, 4, 5, 2, 5, 4, 3, 5, 4, 5, 1, 4][Math.floor(index / 4) % 12],
          comment: extra.comments[Math.floor(index / 4) % 12],
          moderation,
          baseline: moderation === "published",
          hideReason: moderation === "hidden" ? extra.hiddenReason : undefined,
        });
      }
    }
  }
  db.transactions.sort((x, y) => Date.parse(y.createdAt) - Date.parse(x.createdAt));
  db.businesses.slice(2, 13).forEach((b, i) => {
    const balance = db.transactions
      .filter(
        (tx) =>
          tx.businessId === b.id &&
          tx.type !== "package_purchase" &&
          Date.parse(tx.createdAt) < Date.parse(at(-10)),
      )
      .reduce((s, tx) => s + tx.businessNet - (tx.venueAmount ?? 0), 0);
    if (balance > 0)
      db.settlements.push({
        id: `payout-${i}`,
        at: at(-8, 11, i * 4),
        amount: balance,
        reference: `830177${i}`,
        businessId: b.id,
        by: admins[2].name,
      });
  });
  db.reviews.slice(5, 28).forEach((row, i) => {
    const b = db.businesses.find((b) => b.id === row.businessId)!;
    db.notifications.push({
      id: `msg-${i}`,
      eventType: "review.created",
      recipientRole: "business",
      businessId: b.id,
      title: extra.templates[8][2],
      body: extra.templates[8][3]
        .replace("{customer}", row.customerName)
        .replace("{business}", b.name)
        .replace("{rating}", row.rating.toLocaleString("fa-IR")),
      createdAt: row.createdAt,
      read: i % 4 !== 0,
      status: i === 6 ? "failed" : "sent",
    });
  });
  db.businesses.slice(0, 22).forEach((b, i) => {
    const actor = admins[i % 2];
    db.audit.push({
      id: `activity-${i}`,
      actor: actor.name,
      actorId: actor.id,
      action: b.isVerified ? "verify" : "update",
      area: "businesses",
      at: at(-i - 1, 15, i),
      target: b.name,
      description: b.address,
    });
  });
  return db;
}
