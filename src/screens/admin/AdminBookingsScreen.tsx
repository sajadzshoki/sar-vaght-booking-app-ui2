import { IconCalendarEvent, IconCheck, IconCircleX, IconPlayerPlay, IconProgress } from "@tabler/icons-react";
import { useMemo } from "react";
import { choice, named, question, useActions } from "@/components/admin/Actions";
import { Badge, Btn, Heading, Identity, Info, Page, Select } from "@/components/admin/Controls";
import { DataTable, type RowAction } from "@/components/admin/DataTable";
import {
  bookingCode,
  bookingColumns,
  businessFilter,
  businessName,
  BookingBadge,
  statusFilter,
  statuses,
  statusText,
} from "@/components/admin/Records";
import { a, dateTime, dayKey, digits, fmt, money, option, percent } from "@/components/admin/format";
import { changeQuery, go, useRoute } from "@/components/admin/route";
import e from "@/i18n/entities.fa.json";
import f from "@/i18n/finance.fa.json";
import { t } from "@/i18n";
import { allowed, useCan } from "@/services/access";
import { canChange, updateBookings } from "@/services/appointments";
import { cancellation } from "@/services/policy";
import { useDb } from "@/services/store";
import type { Appointment, AppointmentStatus } from "@/types/domain";

function RefundPreview({ items }: { items: Appointment[] }) {
  const { serverTime } = useDb();
  const previews = items.map((r) => cancellation(r, serverTime));
  const preview = previews[0];
  return (
    <div className="flex flex-col gap-2">
      <Heading title={e.refundPreview} />
      <Info
        items={[
          [a.count, fmt(items.length)],
          [e.received, money(items.reduce((s, r) => s + r.paidAmount, 0))],
          [
            e.rateBack,
            items.length === 1
              ? `${percent(preview.rate)} (${preview.early ? e.early : e.late})`
              : e.policySnapshot,
          ],
          [
            e.refundedValue,
            <span className="text-success">{money(previews.reduce((s, p) => s + p.refund, 0))}</span>,
          ],
          [e.feeBack, money(previews.reduce((s, p) => s + p.fee, 0))],
          [e.remainFee, money(items.reduce((s, r, i) => s + r.platformFeeAmount - previews[i].fee, 0))],
        ]}
      />
    </div>
  );
}

function BookingDetail({ apt }: { apt: Appointment }) {
  const db = useDb();
  const terms = apt.terms!;
  const business = businessName(db, apt.businessId);
  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <Identity name={apt.customerName} photo={apt.customerAvatarUrl} sub={digits(apt.customerPhone)} />
        <BookingBadge value={apt.status} />
      </div>
      <Info
        items={[
          [a.bookingCode, bookingCode(apt)],
          [
            a.business,
            allowed(db, "businesses") ? (
              <button className="text-primary" onClick={() => go("businesses", { detail: apt.businessId })}>
                {business}
              </button>
            ) : (
              business
            ),
          ],
          [a.service, apt.serviceName],
          [a.staff, apt.staffName],
          [e.source, t(`manage.source.${apt.source}`)],
          [e.bookTime, dateTime(apt.startsAt)],
          [a.about, apt.notes],
          [e.gross, money(apt.finalPrice)],
          [e.discount, money(apt.discountAmount)],
          [e.received, money(apt.paidAmount)],
          [e.refundedValue, money(apt.refundedAmount ?? 0)],
          [e.fee, money(apt.platformFeeAmount)],
          [e.net, money(apt.paidAmount - apt.platformFeeAmount)],
        ]}
      />
      <h3 className="text-section">{e.policySnapshot}</h3>
      <Info
        items={[
          [e.paymentPolicy, e[apt.paymentPolicy]],
          [e.deposit, `${money(terms.depositAmount)} (${percent(terms.depositPercent)})`],
          [e.rate, percent(terms.commission)],
          [e.window, `${fmt(terms.windowHours)} ${e.hours}`],
          [e.early, percent(terms.earlyRefund)],
          [e.late, percent(terms.lateRefund)],
        ]}
      />
      <h3 className="text-section">{e.timeline}</h3>
      <ol className="ms-2 border-s border-line ps-5">
        {apt.timeline?.map((entry, i) => (
          <li className="relative pb-4 text-data" key={i}>
            <span className="absolute -start-6.5 top-1.5 size-3 rounded-full border-2 border-paper bg-primary ring-2 ring-tint" />
            <b>{entry.status === "refund" ? e.refund : statusText(entry.status)}</b>
            <span className="ms-2 text-small text-quiet">{dateTime(entry.at)}</span>
            <p className="mt-1 text-text-muted">
              {entry.by}
              {entry.note && ` / ${entry.note}`}
            </p>
          </li>
        ))}
      </ol>
    </>
  );
}

export function AdminBookingsScreen() {
  const db = useDb();
  const { query } = useRoute();
  const writable = useCan("bookings");
  const { edit, confirm } = useActions();
  const rows = useMemo(
    () => [...db.appointments].sort((x, y) => Date.parse(y.createdAt) - Date.parse(x.createdAt)),
    [db.appointments],
  );
  const controls = (items: Appointment[]): RowAction[] => {
    const actions: RowAction[] = [];
    if (!writable) return actions;
    const update = (next: AppointmentStatus, targets: Appointment[]) => {
      const label = next === "completed" ? e.finish : e.startWork;
      const balance = targets.reduce((s, r) => s + r.finalPrice - r.paidAmount - (r.refundedAmount ?? 0), 0);
      confirm({
        title: label,
        body: (
          <>
            {question(
              label,
              targets.map((r) => r.customerName),
            )}
            {next === "completed" && balance > 0 && (
              <p>
                {e.balanceDue}: {money(balance)}
              </p>
            )}
          </>
        ),
        run: () =>
          updateBookings(
            targets.map((r) => r.id),
            next,
          ),
      });
    };
    const start = items.filter((r) => canChange(r.status, "in_progress"));
    const finish = items.filter((r) => canChange(r.status, "completed"));
    const cancel = items.filter((r) => canChange(r.status, "cancelled"));
    if (items.length === 1 && finish.length) {
      const apt = items[0];
      const options = statuses
        .filter((status) => canChange(apt.status, status))
        .map((s) => option(s, statusText(s)));
      actions.push({
        label: e.changeStatus,
        icon: IconProgress,
        run: () =>
          edit({
            title: e.changeStatus,
            intro: <Identity name={apt.customerName} sub={apt.serviceName} photo={apt.customerAvatarUrl} />,
            fields: [
              choice("status", a.status, options),
              { ...named("reason", e.cancelReason, false), show: (v) => v.status === "cancelled" },
            ],
            extra: (v) =>
              v.status === "cancelled" ? (
                <RefundPreview items={[apt]} />
              ) : v.status === "completed" ? (
                <p>
                  {e.balanceDue}: {money(apt.finalPrice - apt.paidAmount - (apt.refundedAmount ?? 0))}
                </p>
              ) : null,
            confirm: (v) => question(statusText(v.status as AppointmentStatus), [apt.customerName]),
            save: (v) => updateBookings([apt.id], v.status as AppointmentStatus, v.reason),
          }),
      });
    } else {
      if (start.length)
        actions.push({ label: e.startWork, icon: IconPlayerPlay, run: () => update("in_progress", start) });
      if (finish.length)
        actions.push({ label: e.finish, icon: IconCheck, run: () => update("completed", finish) });
    }
    if (cancel.length)
      actions.push({
        label: a.cancelBooking,
        icon: IconCircleX,
        danger: true,
        run: () =>
          edit({
            title: a.cancelBooking,
            danger: true,
            intro: <RefundPreview items={cancel} />,
            submit: e.cancelNow,
            fields: [{ ...named("reason", e.cancelReason, false), type: "textarea" }],
            confirm: (
              <>
                {question(
                  e.confirmCancel,
                  cancel.map((r) => r.customerName),
                )}
                <p className="mt-2 text-danger">{a.noUndo}</p>
              </>
            ),
            save: (v) =>
              updateBookings(
                cancel.map((r) => r.id),
                "cancelled",
                v.reason,
              ),
          }),
      });
    return actions;
  };
  const today = dayKey(db.serverTime);
  const scheduled = query.get("by") === "slot";
  return (
    <Page
      action={
        <>
          <Select
            label={a.date}
            options={[option("created", a.created), option("slot", e.bookDate)]}
            value={scheduled ? "slot" : "created"}
            onChange={(event) => changeQuery({ by: event.target.value, page: null })}
          />
          <Btn
            tone="solid"
            icon={IconCalendarEvent}
            onClick={() => go("bookings", { by: "slot", from: today, to: today })}
          >
            {t("manage.today.title")}
          </Btn>
        </>
      }
    >
      <DataTable
        title={a.nav.bookings}
        rows={rows}
        search={(r) => r.customerPhone + " " + (r.staffName ?? "")}
        filters={[
          statusFilter,
          businessFilter(db),
          {
            key: "source",
            label: e.source,
            value: (r) => r.source,
            options: [option("online", t("manage.source.online")), option("manual", t("manage.source.manual"))],
          },
        ]}
        date={(r) => (scheduled ? r.startsAt : r.createdAt)}
        name={(r) => `${a.bookingCode} ${bookingCode(r)}`}
        columns={[
          { key: "code", secondary: true, label: a.bookingCode, value: bookingCode },
          ...bookingColumns(db),
          { key: "amount", secondary: true, label: e.gross, value: (r) => r.finalPrice, align: "end" },
          {
            key: "policy",
            secondary: true,
            label: f.type,
            value: (r) => e[r.paymentPolicy],
            render: (r) => (
              <Badge dot={false} tone="muted">
                {e[r.paymentPolicy]}
              </Badge>
            ),
          },
        ]}
        actions={(r) => controls([r])}
        bulk={controls}
        detail={(r) => <BookingDetail apt={r} />}
      />
    </Page>
  );
}
