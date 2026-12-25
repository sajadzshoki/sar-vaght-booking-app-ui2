import { addMinutesIso, formatJalaliDayMonth, toTehranDateKey } from "@/lib/format";
import { reportMonth } from "./queries";
import type { SarVaghtDb, Transaction } from "@/types/domain";

export function totals(rows: Transaction[]) {
  const out = {
    gross: 0,
    revenue: 0,
    deposits: 0,
    fee: 0,
    refunds: 0,
    net: 0,
    packages: 0,
    platform: 0,
    venue: 0,
  };
  for (const tx of rows) {
    if (tx.type === "package_purchase") {
      out.packages += tx.amount;
      continue;
    }
    if (tx.type === "refund") out.refunds -= tx.amount;
    else out.gross += tx.amount;
    out.revenue += tx.amount;
    out.deposits += tx.depositBase ?? 0;
    out.fee += tx.platformFee;
    out.net += tx.businessNet;
    out.venue += tx.venueAmount ?? 0;
  }
  out.platform = out.fee + out.packages;
  return out;
}

export function balances(db: SarVaghtDb) {
  const closed = new Set(
    db.appointments.filter((r) => r.status === "completed" || r.status === "cancelled").map((r) => r.id),
  );
  const cleared = db.transactions.filter((tx) => tx.appointmentId && closed.has(tx.appointmentId));
  return db.businesses.map((b) => {
    const payments = cleared.filter((tx) => tx.businessId === b.id);
    const settled = db.settlements.filter((s) => s.businessId === b.id);
    const paid = settled.reduce((s, r) => s + r.amount, 0);
    const earned = totals(payments);
    return {
      id: b.id,
      businessId: b.id,
      business: b,
      earned,
      paid,
      payments,
      settled,
      due: earned.net - earned.venue - paid,
    };
  });
}

export function monthly(db: SarVaghtDb) {
  const groups = new Map<string, Transaction[]>();
  for (const tx of db.transactions) {
    const key = `${tx.businessId}-${reportMonth(tx.createdAt)}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(tx);
  }
  return Array.from(groups, ([id, rows]) => ({
    id,
    businessId: rows[0].businessId,
    month: reportMonth(rows[0].createdAt),
    date: rows[0].createdAt,
    rows,
    ...totals(rows),
  }));
}

export type Metric = "revenue" | "bookings" | "fee" | "businesses" | "users";
export function trend(db: SarVaghtDb, { from, days }: { from: string; days: number }) {
  const start = Date.parse(`${from}T00:00:00+03:30`);
  // Index each event once. Period totals are flows; account counts are end-of-day balances.
  const position = (iso?: string) => (iso ? Math.floor((Date.parse(iso) - start) / 86400000) + days : -1);
  const daily = Array.from({ length: 2 * days }, (_, i) => ({
    iso: addMinutesIso(`${from}T12:00:00+03:30`, (i - days) * 1440),
    revenue: 0,
    fee: 0,
    bookings: 0,
    businesses: 0,
    users: 0,
  }));
  for (const row of db.transactions) {
    const item = daily[position(row.createdAt)];
    if (item && row.type !== "package_purchase") {
      item.revenue += row.amount;
      item.fee += row.platformFee;
    }
  }
  for (const r of db.appointments) {
    const item = daily[position(r.createdAt)];
    if (item) item.bookings++;
  }
  for (const key of ["businesses", "users"] as const) {
    const live =
      key === "users"
        ? db.users.filter((u) => !u.blocked && (u.role === "customer" || u.role === "staff"))
        : db.businesses.filter((b) => b.status === "active");
    for (const r of live) {
      const i = Math.max(0, position(r.createdAt));
      if (daily[i]) daily[i][key]++;
    }
    for (let j = 1; j < daily.length; j++) daily[j][key] += daily[j - 1][key];
  }
  const current = daily.slice(days),
    prior = daily.slice(0, days);
  const measure = (key: Metric) => {
    const sum = (rows: typeof daily) =>
      key === "businesses" || key === "users" ? rows[rows.length - 1][key] : rows.reduce((s, d) => s + d[key], 0);
    const value = sum(current),
      before = sum(prior);
    const change = before ? Math.round(((value - before) / Math.abs(before)) * 1000) / 10 : value ? 100 : 0;
    const width = Math.ceil(days / 16);
    const points = Array.from({ length: Math.ceil(days / width) }, (_, i) => {
      const end = Math.min((i + 1) * width, days);
      const first = formatJalaliDayMonth(current[i * width].iso);
      const label = formatJalaliDayMonth(current[end - 1].iso);
      return {
        label,
        period: first === label ? label : `${first} - ${label}`,
        value: sum(current.slice(i * width, end)),
        previous: sum(prior.slice(i * width, end)),
      };
    });
    return { value, change, points, series: points.map((p) => p.value) };
  };
  return {
    measure,
    daily: current,
    bookings: db.appointments
      .filter((r) => position(r.createdAt) >= days && position(r.createdAt) < days * 2)
      .sort((x, y) => Date.parse(y.createdAt) - Date.parse(x.createdAt)),
    end: toTehranDateKey(current[days - 1].iso),
  };
}
