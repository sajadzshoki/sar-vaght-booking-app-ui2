import { DataTable } from "@/components/admin/DataTable";
import { bookingCode, bookingColumns, statusFilter } from "@/components/admin/Records";
import { a, dateTime, digits, fmt, jalali, option } from "@/components/admin/format";
import { go } from "@/components/admin/route";
import { useDb } from "@/services/store";
import e from "@/i18n/entities.fa.json";
import type { Appointment, Review, Transaction } from "@/types/domain";

export function HistoryTable({ rows }: { rows: Appointment[] }) {
  const db = useDb();
  return (
    <DataTable
      prefix="sub_"
      title={e.bookingHistory}
      rows={rows}
      pageSize={5}
      filters={[statusFilter]}
      date={(r) => r.createdAt}
      columns={[{ key: "id", label: a.bookingCode, value: bookingCode }, ...bookingColumns(db)]}
      onOpen={(r) => go("bookings", { detail: r.id })}
    />
  );
}

export function PaymentTable({ rows }: { rows: Transaction[] }) {
  return (
    <DataTable
      prefix="sub_"
      pageSize={5}
      title={a.nav.finance}
      rows={rows}
      date={(r) => r.createdAt}
      columns={[
        { key: "date", label: a.date, value: (r) => dateTime(r.createdAt), sort: (r) => Date.parse(r.createdAt) },
        { key: "title", label: a.about, value: (r) => r.description, wrap: true },
        { key: "amount", label: a.amount, value: (r) => r.amount, align: "end" },
        { key: "fee", label: e.fee, value: (r) => r.platformFee, align: "end" },
        { key: "net", label: e.net, value: (r) => r.businessNet, align: "end" },
      ]}
      onOpen={(r) => go("finance", { detail: r.id, tab: r.type === "refund" ? "refunds" : "payments" })}
    />
  );
}

export function ReviewsTable({ rows }: { rows: Review[] }) {
  return (
    <DataTable
      prefix="sub_"
      pageSize={5}
      title={a.nav.reviews}
      rows={rows}
      filters={[
        {
          key: "status",
          label: a.status,
          options: (["published", "hidden", "pending"] as const).map((k) => option(k, e[k])),
          value: (r) => r.moderation ?? "published",
        },
      ]}
      columns={[
        { key: "name", label: a.customer, value: (r) => r.customerName },
        { key: "comment", label: e.text, value: (r) => digits(r.comment), wrap: true },
        { key: "rating", label: e.stars, value: (r) => fmt(r.rating) },
        { key: "status", label: a.status, value: (r) => e[r.moderation ?? "published"] },
        { key: "date", label: a.date, value: (r) => jalali(r.createdAt), sort: (r) => Date.parse(r.createdAt) },
      ]}
      onOpen={(r) => go("reviews", { detail: r.id })}
    />
  );
}
