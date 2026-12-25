import {
  IconArrowBackUp,
  IconCoin,
  IconCreditCard,
  IconCrown,
  IconDownload,
  IconExternalLink,
  IconReceipt,
  IconTrendingUp,
  IconWallet,
} from "@tabler/icons-react";
import { useMemo } from "react";
import { amount, named, useActions } from "@/components/admin/Actions";
import { StatCard } from "@/components/admin/Charts";
import { AdminTabs, Badge, Btn, Heading, Identity, Info, Page } from "@/components/admin/Controls";
import { DataTable, downloadCsv, type Column, type RowAction } from "@/components/admin/DataTable";
import { bookingCode, businessFilter, businessName } from "@/components/admin/Records";
import { a, dateTime, dayKey, digits, fmt, money, option, percent, template } from "@/components/admin/format";
import { usePeriod } from "@/components/admin/RangePicker";
import { go, showTab, useRoute } from "@/components/admin/route";
import e from "@/i18n/entities.fa.json";
import f from "@/i18n/finance.fa.json";
import { allowed, useCan } from "@/services/access";
import { returnPayment, settle } from "@/services/finance";
import { reversal } from "@/services/policy";
import { balances, monthly, totals } from "@/services/reporting";
import { useDb } from "@/services/store";
import type { Transaction } from "@/types/domain";
import { PaymentTable } from "./RelatedTables";

const tabs = (["payments", "ledger", "shares", "refunds", "settlements", "monthly"] as const).map((k) =>
  option(k, f[k]),
);
type Balance = ReturnType<typeof balances>[number];
type Report = ReturnType<typeof monthly>[number];
const reportCols: Column<Report>[] = [
  { key: "business", label: a.business, value: (r) => r.rows[0].businessName },
  { key: "month", label: f.month, value: (r) => r.month, sort: (r) => Date.parse(r.date) },
  { key: "gross", label: f.total, value: (r) => r.gross, align: "end" },
  { key: "refunds", secondary: true, label: f.refunds, value: (r) => r.refunds, align: "end" },
  { key: "deposits", secondary: true, label: f.deposit, value: (r) => r.deposits, align: "end" },
  { key: "fee", label: f.fee, value: (r) => r.fee, align: "end" },
  { key: "net", label: f.net, value: (r) => r.net, align: "end" },
  { key: "packages", secondary: true, label: f.packages, value: (r) => r.packages, align: "end" },
];

function Statement({ rows }: { rows: Transaction[] }) {
  const s = totals(rows);
  return (
    <>
      <Info
        items={[
          [f.total, money(s.gross)],
          [f.refunds, money(s.refunds)],
          [f.revenue, money(s.revenue)],
          [f.collected, money(s.venue)],
          [f.deposit, money(s.deposits)],
          [f.fee, money(s.fee)],
          [f.net, money(s.net)],
          [f.packages, money(s.packages)],
          [f.platform, money(s.platform)],
        ]}
      />
      <Heading title={f.paymentsDetail} />
      <PaymentTable rows={rows} />
    </>
  );
}

function Transactions({ view }: { view: string }) {
  const db = useDb();
  const write = useCan("finance");
  const { edit } = useActions();
  const ledger = view === "ledger",
    refunds = view === "refunds";
  const rows = db.transactions.filter((r) =>
    ledger ? !!r.depositBase : refunds ? r.type === "refund" : r.type !== "refund",
  );
  const aptFor = (tx: Transaction) => db.appointments.find((r) => r.id === tx.appointmentId);
  const code = (tx: Transaction) => {
    const apt = aptFor(tx);
    return apt ? bookingCode(apt) : digits(tx.id.replace(/\D/g, ""));
  };
  function actions(row: Transaction) {
    const actions: RowAction[] = [];
    const apt = aptFor(row);
    if (!apt) return actions;
    if (allowed(db, "bookings"))
      actions.push({ label: f.book, icon: IconExternalLink, run: () => go("bookings", { detail: apt.id }) });
    if (write && row.type === "booking_payment" && apt.paidAmount > 0)
      actions.push({
        label: f.postRefund,
        icon: IconArrowBackUp,
        danger: true,
        run: () =>
          edit({
            title: f.postRefund,
            danger: true,
            submit: f.postRefund,
            intro: (
              <Info
                items={[
                  [a.customer, apt.customerName],
                  [a.bookingCode, bookingCode(apt)],
                  [f.available, money(apt.paidAmount)],
                ]}
              />
            ),
            initial: { amount: String(apt.paidAmount) },
            fields: [
              { ...amount("amount", f.requested, 1, apt.paidAmount), half: false },
              { ...named("reason", f.reason), type: "textarea" },
            ],
            extra: (v) => {
              if (+v.amount <= 0 || +v.amount > apt.paidAmount || !Number.isInteger(+v.amount)) return null;
              const rev = reversal(apt, +v.amount);
              return (
                <Info
                  items={[
                    [e.feeBack, money(rev.fee)],
                    [e.remainFee, money(apt.platformFeeAmount - rev.fee)],
                  ]}
                />
              );
            },
            confirm: (v) => template(f.refundAsk, { amount: money(+v.amount), user: apt.customerName }),
            save: (v) => returnPayment(apt.id, +v.amount, v.reason),
          }),
      });
    return actions;
  }
  return (
    <DataTable
      title={ledger ? f.ledger : refunds ? f.refunds : f.payments}
      rows={rows}
      name={(r) => `${f[r.type]} ${code(r)}`}
      filters={[
        businessFilter(db),
        ...(!refunds
          ? [
              {
                key: "type",
                label: a.type,
                value: (r: Transaction) => r.type,
                options: [
                  option("booking_payment", f.booking_payment),
                  ledger ? option("refund", f.refund) : option("package_purchase", f.package_purchase),
                ],
              },
            ]
          : []),
      ]}
      date={(r) => r.createdAt}
      search={(r) => `${r.description} ${code(r)} ${aptFor(r)?.customerName ?? ""}`}
      actions={actions}
      columns={[
        {
          key: "name",
          label: a.business,
          value: (r) => r.businessName,
          render: (r) => (
            <span>
              {r.businessName}
              <span className="block text-small font-normal text-quiet">
                {aptFor(r)?.customerName ?? r.description}
              </span>
            </span>
          ),
        },
        { key: "date", label: a.date, value: (r) => dateTime(r.createdAt), sort: (r) => Date.parse(r.createdAt) },
        {
          key: "type",
          secondary: true,
          label: a.type,
          value: (r) => f[r.type],
          render: (r) => (
            <Badge
              tone={r.type === "refund" ? "red" : r.type === "booking_payment" ? "green" : "primary"}
              dot={false}
            >
              {f[r.type]}
            </Badge>
          ),
        },
        { key: "code", secondary: true, label: a.code, value: code },
        { key: "amount", label: f.amount, value: (r) => r.amount, align: "end" },
        ...(ledger
          ? [
              { key: "base", label: e.base, value: (r: Transaction) => r.depositBase ?? 0, align: "end" as const },
              {
                key: "rate",
                label: f.rate,
                value: (r: Transaction) => percent(r.rate ?? 0),
                sort: (r: Transaction) => r.rate ?? 0,
              },
            ]
          : []),
        {
          key: "fee",
          label: refunds ? e.feeBack : e.fee,
          value: (r) => r.platformFee,
          align: "end",
          render: (r) => <span className="font-semibold text-primary">{fmt(r.platformFee)}</span>,
        },
        { key: "net", secondary: ledger, label: e.net, value: (r) => r.businessNet, align: "end" },
      ]}
      detail={(r) => (
        <>
          <Info
            items={[
              [a.business, businessName(db, r.businessId)],
              [a.type, f[r.type]],
              [a.code, code(r)],
              [a.date, dateTime(r.createdAt)],
              [a.about, r.description],
              [f.amountPaid, money(r.amount)],
              [f.collected, money(r.venueAmount ?? 0)],
              [e.base, money(r.depositBase ?? 0)],
              [e.rate, percent(r.rate ?? 0)],
              [e.fee, money(r.platformFee)],
              [e.net, money(r.businessNet)],
              [f.platform, money(r.type === "package_purchase" ? r.amount : r.platformFee)],
            ]}
          />
          <p className="text-data text-quiet">{r.type === "package_purchase" ? f.packageNote : f.note}</p>
        </>
      )}
    />
  );
}

const state = (r: Balance) => (r.due > 0 ? "pending" : r.due < 0 ? "credit" : r.paid ? "settled" : "zero");
function Payouts() {
  const db = useDb();
  const write = useCan("finance");
  const { confirm } = useActions();
  const rows = balances(db);
  const actions = (items: Balance[]): RowAction[] => {
    const payable = items.filter((row) => row.due > 0);
    if (!payable.length || !write) return [];
    return [
      {
        label: f.settle,
        icon: IconReceipt,
        run: () =>
          confirm({
            title: f.payout,
            label: f.settle,
            body: (
              <>
                {template(f.settleAsk, {
                  amount: money(payable.reduce((s, row) => s + row.due, 0)),
                  count: fmt(payable.length),
                })}
                <div className="mt-4">
                  <Info items={payable.map((r) => [r.business.name, money(r.due)])} />
                </div>
              </>
            ),
            run: () => settle(payable),
          }),
      },
    ];
  };
  return (
    <>
      <p className="text-data text-text-muted">{f.settleNote}</p>
      <DataTable
        title={f.settlements}
        rows={rows}
        filters={[
          businessFilter(db),
          {
            key: "status",
            label: a.status,
            value: state,
            options: (["pending", "settled", "credit", "zero"] as const).map((k) => option(k, f[k])),
          },
        ]}
        columns={[
          {
            key: "business",
            label: a.business,
            value: (r) => r.business.name,
            render: (r) => (
              <Identity name={r.business.name} photo={r.business.thumbnailUrl ?? r.business.coverUrl} square />
            ),
          },
          { key: "earned", secondary: true, label: f.net, value: (r) => r.earned.net, align: "end" },
          { key: "venue", secondary: true, label: f.collected, value: (r) => r.earned.venue, align: "end" },
          { key: "paid", label: f.paid, value: (r) => r.paid, align: "end" },
          { key: "due", label: f.due, value: (r) => r.due, align: "end", render: (r) => <b>{money(r.due)}</b> },
          {
            key: "status",
            label: a.status,
            value: (r) => f[state(r)],
            render: (r) => (
              <Badge tone={r.due > 0 ? "orange" : r.due < 0 ? "red" : r.paid ? "green" : "muted"}>
                {f[state(r)]}
              </Badge>
            ),
          },
        ]}
        actions={(r) => actions([r])}
        bulk={actions}
        wide
        detail={(r) => (
          <>
            <Info
              items={[
                [a.business, r.business.name],
                [f.net, money(r.earned.net)],
                [f.collected, money(r.earned.venue)],
                [f.paid, money(r.paid)],
                [f.due, money(r.due)],
              ]}
            />
            {r.due < 0 && <p className="text-danger">{f.overpaid}</p>}
            <Heading title={f.payouts} />
            <DataTable
              prefix="sub_"
              title={f.payouts}
              rows={r.settled}
              date={(item) => item.at}
              columns={[
                { key: "reference", label: f.reference, value: (s) => digits(s.reference) },
                { key: "date", label: a.date, value: (s) => dateTime(s.at), sort: (s) => Date.parse(s.at) },
                { key: "paid", label: f.amount, value: (s) => s.amount },
                { key: "by", label: f.by, value: (s) => s.by },
              ]}
            />
          </>
        )}
      />
    </>
  );
}

export function AdminFinanceScreen() {
  const db = useDb();
  const { query } = useRoute();
  const period = usePeriod();
  const view = tabs.find((i) => i.id === query.get("tab"))?.id ?? tabs[0].id;
  const reports = useMemo(() => monthly(db), [db]);
  const months = [...new Set(reports.map((r) => r.month))].map((m) => option(m, m));
  const includedMonths = query.get("month")
    ? new Set(reports.filter((r) => r.month === query.get("month")).flatMap((r) => r.rows.map((tx) => tx.id)))
    : null;
  const all = db.transactions.filter(
    (r) =>
      (!includedMonths || includedMonths.has(r.id)) &&
      (!query.get("business") || r.businessId === query.get("business")) &&
      (!period.days || (dayKey(r.createdAt) >= period.from && dayKey(r.createdAt) <= period.to)),
  );
  const summary = totals(all);
  const shares = db.businesses.map((b) => {
    const rows = db.transactions.filter((tx) => tx.businessId === b.id);
    return { id: b.id, businessId: b.id, b, rows, ...totals(rows) };
  });
  return (
    <Page
      action={
        <Btn
          tone="solid"
          icon={IconDownload}
          onClick={() =>
            downloadCsv(
              "finance",
              f.monthly,
              reportCols.map((c) => c.label),
              reports.map((r) => reportCols.map((c) => c.value(r))),
            )
          }
        >
          {f.monthlyExport}
        </Btn>
      }
    >
      <div className="summary-metrics grid grid-cols-2 gap-3 md:grid-cols-6 xl:grid-cols-5 xl:gap-4">
        <StatCard label={f.revenue} icon={IconWallet} value={summary.revenue} unit={a.toman} />
        <StatCard label={f.fee} tone="orange" icon={IconCoin} value={summary.fee} unit={a.toman} />
        <StatCard label={f.net} tone="green" icon={IconCreditCard} value={summary.net} unit={a.toman} />
        <StatCard label={f.packages} tone="blue" icon={IconCrown} value={summary.packages} unit={a.toman} />
        <StatCard label={f.platform} icon={IconTrendingUp} value={summary.platform} unit={a.toman} />
      </div>
      <AdminTabs active={view} items={tabs} onChange={showTab} />
      {view === "monthly" ? (
        <DataTable
          title={f.monthly}
          rows={reports}
          columns={reportCols}
          wide
          filters={[businessFilter(db), { key: "month", label: f.month, options: months, value: (r) => r.month }]}
          name={(r) => `${r.rows[0].businessName} / ${r.month}`}
          detail={(r) => <Statement rows={r.rows} />}
        />
      ) : view === "settlements" ? (
        <Payouts />
      ) : view === "shares" ? (
        <DataTable
          title={f.shares}
          rows={shares}
          wide
          filters={[businessFilter(db)]}
          columns={[
            {
              key: "business",
              label: a.business,
              value: (r) => r.b.name,
              render: (r) => <Identity name={r.b.name} photo={r.b.thumbnailUrl ?? r.b.coverUrl} square />,
            },
            { key: "gross", label: f.total, value: (r) => r.gross, align: "end" },
            { key: "returned", label: f.refunds, value: (r) => r.refunds, align: "end" },
            { key: "deposits", secondary: true, label: f.deposit, value: (r) => r.deposits, align: "end" },
            { key: "fee", label: f.fee, value: (r) => r.fee, align: "end" },
            {
              key: "net",
              label: f.net,
              value: (r) => r.net,
              align: "end",
              render: (r) => <b className="text-primary">{money(r.net)}</b>,
            },
          ]}
          detail={(r) => <Statement rows={r.rows} />}
        />
      ) : (
        <Transactions key={view} view={view} />
      )}
      <p className="text-small text-quiet">
        {a.reportUnit} {f.note}
      </p>
    </Page>
  );
}
