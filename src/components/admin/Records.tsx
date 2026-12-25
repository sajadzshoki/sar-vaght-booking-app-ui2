import { t } from "@/i18n";
import { formatTime } from "@/lib/format";
import type { AppointmentStatus, Appointment, SarVaghtDb, Business } from "@/types/domain";
import { Badge, Identity, type Tone } from "./Controls";
import { a, digits, option, shortDate } from "./format";
import type { Column, Filter } from "./DataTable";

export const statusTones: Record<AppointmentStatus, Tone> = {
  confirmed: "primary",
  completed: "green",
  in_progress: "orange",
  cancelled: "red",
};
export const statuses = Object.keys(statusTones) as AppointmentStatus[];
export const statusText = (s: AppointmentStatus) => t(`manage.appointmentStatus.${s}`);
export const bookingCode = (r: Appointment) => digits(r.id.replace(/\D/g, ""));
export const businessName = (db: SarVaghtDb, id: string) => db.businesses.find((b) => b.id === id)?.name ?? a.none;
export const businessLocation = (db: SarVaghtDb, b: Business) =>
  [db.cities.find((c) => c.id === b.cityId)?.name, db.neighborhoods.find((n) => n.id === b.neighborhoodId)?.name]
    .filter(Boolean)
    .join(t("common.separator"));
export const actorName = (db: SarVaghtDb, id?: string) => db.users.find((u) => u.id === id)?.name ?? a.none;
export const businessFilter = <T extends { businessId: string }>(db: SarVaghtDb): Filter<T> => ({
  key: "business",
  label: a.business,
  options: db.businesses,
  value: (r) => r.businessId,
});

export function BookingBadge({ value }: { value: AppointmentStatus }) {
  return <Badge tone={statusTones[value]}>{statusText(value)}</Badge>;
}
export function bookingColumns(db: SarVaghtDb): Column<Appointment>[] {
  return [
    {
      key: "customer",
      label: a.customer,
      value: (r) => r.customerName,
      render: (r) => <Identity name={r.customerName} photo={r.customerAvatarUrl} />,
    },
    { key: "business", label: a.business, value: (r) => businessName(db, r.businessId) },
    { key: "service", label: a.service, value: (r) => r.serviceName, wrap: true },
    {
      key: "time",
      label: `${a.date} / ${a.time}`,
      value: (r) => `${shortDate(r.startsAt)} ${formatTime(r.startsAt)}`,
      sort: (r) => Date.parse(r.startsAt),
      render: (r) => (
        <span className="inline-flex items-center gap-2">
          <bdi dir="ltr">{shortDate(r.startsAt)}</bdi>
          <span className="text-quiet">{formatTime(r.startsAt)}</span>
        </span>
      ),
    },
    {
      key: "status",
      label: a.status,
      value: (r) => statusText(r.status),
      render: (r) => <BookingBadge value={r.status} />,
    },
  ];
}
export const statusFilter: Filter<Appointment> = {
  key: "status",
  label: a.status,
  options: statuses.map((s) => option(s, statusText(s))),
  value: (r) => r.status,
};
