import {
  IconBellExclamation,
  IconBuildingStore,
  IconCalendarEvent,
  IconCalendarTime,
  IconChevronLeft,
  IconCoin,
  IconDownload,
  IconMessageDots,
  IconPercentage,
  IconRosetteDiscountCheck,
  IconUsers,
  IconWallet,
  type Icon,
} from "@tabler/icons-react";
import { useMemo } from "react";
import { DataState, Heading, Page, Panel, Btn, tones, type Tone } from "@/components/admin/Controls";
import { DataTable, downloadCsv } from "@/components/admin/DataTable";
import { TrendChart, StatCard, RingChart } from "@/components/admin/Charts";
import { RangePicker, usePeriod } from "@/components/admin/RangePicker";
import { bookingColumns, statuses, statusText, statusTones } from "@/components/admin/Records";
import { a, fmt, jalali } from "@/components/admin/format";
import { changeQuery, go, useRoute, type Params } from "@/components/admin/route";
import d from "@/i18n/dashboard.fa.json";
import { allowed } from "@/services/access";
import { trend, balances, type Metric } from "@/services/reporting";
import { useDb, useListSimMode } from "@/services/store";
import type { Area } from "@/types/admin";
import { cn } from "@/utils/cn";

const metrics: { id: Metric; icon: Icon; tone: Tone; target: Area; params?: Params }[] = [
  { id: "bookings", icon: IconCalendarEvent, tone: "primary", target: "bookings" },
  { id: "revenue", icon: IconWallet, tone: "green", target: "finance" },
  { id: "fee", icon: IconPercentage, tone: "orange", target: "finance", params: { tab: "ledger" } },
  { id: "businesses", icon: IconBuildingStore, tone: "blue", target: "businesses", params: { status: "active" } },
  { id: "users", icon: IconUsers, tone: "primary", target: "users", params: { status: "active" } },
];
const measures = { revenue: d.sales, bookings: d.appointments, fee: d.fee };

function Attention() {
  const db = useDb();
  const tasks: { label: string; icon: Icon; tone: Tone; count: number; area: Area; params: Params }[] = [
    {
      label: d.verify,
      icon: IconRosetteDiscountCheck,
      tone: "orange",
      count: db.businesses.filter((b) => !b.isVerified).length,
      area: "businesses",
      params: { verified: "no" },
    },
    {
      label: d.waiting,
      icon: IconMessageDots,
      tone: "primary",
      count: db.reviews.filter((r) => r.moderation === "pending").length,
      area: "reviews",
      params: { status: "pending" },
    },
    {
      label: d.payout,
      icon: IconCoin,
      tone: "green",
      count: balances(db).filter((s) => s.due > 0).length,
      area: "finance",
      params: { tab: "settlements", status: "pending" },
    },
    {
      label: d.expired,
      icon: IconCalendarTime,
      tone: "blue",
      count: db.businesses.filter((b) => b.packageStatus === "expired").length,
      area: "packages",
      params: { tab: "subscriptions", status: "expired" },
    },
    {
      label: d.failed,
      icon: IconBellExclamation,
      tone: "red",
      count: db.notifications.filter((n) => n.status === "failed").length,
      area: "notifications",
      params: { tab: "log", status: "failed" },
    },
  ];
  const needs = tasks.filter((item) => item.count && allowed(db, item.area));
  return (
    <Panel className="px-5 pb-2 pt-3">
      <Heading title={d.attention} />
      <DataState empty={!needs.length} message={d.clear}>
        <ul className="divide-y divide-line">
          {needs.map(({ area, params, icon: Glyph, tone, label, count }) => (
            <li key={area}>
              <button
                onClick={() => go(area, params)}
                className="pressable flex min-h-15 w-full items-center gap-2.5 text-start text-data hover:text-primary"
              >
                <span className={cn("grid size-8 shrink-0 place-items-center rounded-control", tones[tone])}>
                  <Glyph className="icon-md" />
                </span>
                <span className="flex-1">{label}</span>
                <b>{fmt(count)}</b>
                <IconChevronLeft className="icon-sm text-quiet" />
              </button>
            </li>
          ))}
        </ul>
      </DataState>
    </Panel>
  );
}

export function AdminOverviewScreen() {
  const db = useDb();
  const { query } = useRoute();
  const mode = useListSimMode();
  const { from, to, days } = usePeriod("", 30);
  const stats = useMemo(() => trend(db, { from, days }), [db, from, days]);
  const metric = query.get("metric");
  const key = metric === "bookings" || metric === "fee" ? metric : "revenue";
  const series = stats.measure(key);
  const range = { from, to };
  const exportPeriod = () =>
    downloadCsv(
      "overview",
      a.dashboard,
      [a.date, ...metrics.map((m) => d[m.id])],
      stats.daily.map((day) => [jalali(day.iso), ...metrics.map((m) => day[m.id])]),
    );
  const viewBookings = allowed(db, "bookings");
  const parts = statuses.map((status) => ({
    label: statusText(status),
    tone: statusTones[status],
    count: stats.bookings.filter((b) => b.status === status).length,
    open: viewBookings ? () => go("bookings", { status, ...range }) : undefined,
  }));
  return (
    <Page
      title={a.dashboard}
      action={
        <>
          <RangePicker fallback={30} />
          <Btn icon={IconDownload} onClick={exportPeriod} disabled={mode !== "normal"} tone="solid">
            {a.download}
          </Btn>
        </>
      }
    >
      <div className="summary-metrics grid grid-cols-2 gap-3 md:grid-cols-6 xl:grid-cols-5 xl:gap-4">
        {metrics.map(({ id, icon, tone, target, params }) => {
          const { value, change, series } = stats.measure(id);
          return (
            <StatCard
              key={id}
              icon={icon}
              tone={tone}
              label={d[id]}
              value={value}
              unit={id === "revenue" || id === "fee" ? a.toman : undefined}
              change={change}
              series={series}
              onClick={
                allowed(db, target)
                  ? () =>
                      go(target, { ...(target === "bookings" || target === "finance" ? range : {}), ...params })
                  : undefined
              }
            />
          );
        })}
      </div>
      <div className="plots grid gap-5">
        <Panel className="flex flex-col gap-2 px-5 pt-4 pb-5">
          <Heading title={d.trends}>
            <div role="tablist" aria-label={d.trends} className="flex rounded-control bg-canvas p-1">
              {Object.entries(measures).map(([id, label]) => (
                <button
                  type="button"
                  key={id}
                  role="tab"
                  aria-selected={id === key}
                  className={cn(
                    "pressable min-h-8 rounded-key border px-3 text-small",
                    key === id
                      ? "border-line bg-paper font-bold text-primary"
                      : "border-transparent text-quiet hover:text-primary",
                  )}
                  onClick={() => changeQuery({ metric: id })}
                >
                  {label}
                </button>
              ))}
            </div>
          </Heading>
          <div className="flex items-center gap-4 text-small text-quiet">
            <span className="flex items-center gap-1.5">
              <span className="h-0.5 w-5 rounded-full bg-primary" />
              {a.currentPeriod}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-5 border-t-2 border-dashed border-primary/40" />
              {a.previousPeriod}
            </span>
            {key !== "bookings" && <span className="ms-auto text-small">{a.toman}</span>}
          </div>
          <DataState empty={!series.points.some((p) => p.value || p.previous)} message={a.noRecords}>
            <TrendChart key={key} monetary={key !== "bookings"} points={series.points} label={measures[key]} />
          </DataState>
        </Panel>
        <Panel className="flex flex-col gap-2 px-5 pb-4 pt-4">
          <Heading title={d.distribution} />
          <DataState empty={!stats.bookings.length} message={a.noRecords}>
            <RingChart label={d.total} parts={parts} />
          </DataState>
        </Panel>
      </div>
      <div className={cn("grid gap-5", viewBookings && "plots records-row")}>
        {viewBookings && (
          <Panel className="overflow-hidden">
            <div className="px-5 pb-2 pt-3">
              <Heading title={d.recent} onMore={() => go("bookings", range)} />
            </div>
            <DataTable
              title={d.recent}
              rows={stats.bookings.slice(0, 5)}
              columns={bookingColumns(db).filter((c) => c.key !== "service")}
              preview
              onOpen={(r) => go("bookings", { detail: r.id })}
            />
          </Panel>
        )}
        <Attention />
      </div>
    </Page>
  );
}
