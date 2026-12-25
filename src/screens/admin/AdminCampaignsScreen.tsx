import { IconDiscount2, IconEdit, IconPlus, IconPower } from "@tabler/icons-react";
import { amount, asFlag, choice, flag, named, question, useActions } from "@/components/admin/Actions";
import { Badge, Btn, Heading, Identity, Info, Page } from "@/components/admin/Controls";
import { DataTable, type RowAction } from "@/components/admin/DataTable";
import { a, activeOptions, digits, fmt, option, percent } from "@/components/admin/format";
import c from "@/i18n/catalog.fa.json";
import e from "@/i18n/entities.fa.json";
import labels from "@/i18n/adminData.fa.json";
import { toAsciiDigits } from "@/lib/format";
import { useCan } from "@/services/access";
import { saveOffer, toggleCatalog } from "@/services/catalog";
import { useDb } from "@/services/store";
import type { Campaign } from "@/types/domain";
import { HistoryTable } from "./RelatedTables";

const remaining = (r: Campaign) => Math.max(0, r.maxRedemptions - r.usedCount);
const status = (r: Campaign) => (!r.active ? "inactive" : remaining(r) === 0 ? "full" : "active");
const names = { inactive: a.disabled, full: c.full, active: a.enabled };
const promo = (s: string) => toAsciiDigits(s).trim().toUpperCase();

export function AdminCampaignsScreen() {
  const db = useDb();
  const write = useCan("campaigns");
  const canReadBookings = useCan("bookings", false);
  const { edit, confirm } = useActions();
  const category = (r: Campaign) => db.categories.find((cat) => cat.id === r.categoryId)?.name ?? a.all;
  const open = (r?: Campaign) =>
    edit({
      title: r ? c.editCampaign : c.newCampaign,
      intro: c.offerHint,
      fields: [
        named("title", c.offerTitle),
        named("subtitle", a.about),
        { ...named("code", c.code), half: true },
        {
          ...choice(
            "category",
            c.audience,
            db.categories.filter((cat) => cat.active !== false || cat.id === r?.categoryId),
          ),
          half: true,
        },
        amount("off", c.discount, 1, 100),
        amount("limit", c.limit, 1, 10000000),
        flag("active", a.enabled),
      ],
      initial: {
        title: r?.title ?? "",
        subtitle: r?.subtitle ?? "",
        code: r?.code ?? "",
        category: r?.categoryId ?? "all",
        off: String(r?.discountPercent ?? ""),
        limit: String(r?.maxRedemptions ?? 100),
        active: asFlag(r?.active !== false),
      },
      validate: (v) => ({
        code: db.campaigns.some((x) => x.id !== r?.id && promo(x.code) === promo(v.code))
          ? labels.duplicateCode
          : !/^[-_\p{Letter}\d]{2,32}$/u.test(promo(v.code))
            ? a.invalid
            : undefined,
        limit: +v.limit < (r?.usedCount ?? 0) ? c.usedHint : undefined,
      }),
      confirm: (v) => question(r ? c.editCampaign : c.newCampaign, [`${v.title} (${percent(+v.off)})`]),
      save: (v) =>
        saveOffer(
          {
            title: v.title,
            subtitle: v.subtitle,
            code: promo(v.code),
            categoryId: v.category,
            discountPercent: +v.off,
            maxRedemptions: +v.limit,
            active: !!v.active,
          },
          r?.id,
        ),
    });
  const toggle = (rows: Campaign[]): RowAction[] =>
    [true, false].flatMap((enabled) => {
      const targets = rows.filter((r) => r.active !== enabled),
        label = enabled ? a.enable : a.disable;
      return !write || !targets.length
        ? []
        : [
            {
              label,
              icon: IconPower,
              danger: !enabled,
              run: () =>
                confirm({
                  title: label,
                  danger: !enabled,
                  body: question(
                    label,
                    targets.map((r) => r.title),
                  ),
                  run: () =>
                    toggleCatalog(
                      "campaigns",
                      targets.map((r) => r.id),
                      enabled,
                    ),
                }),
            },
          ];
    });
  return (
    <Page
      action={
        write && (
          <Btn tone="solid" icon={IconPlus} onClick={() => open()}>
            {c.newCampaign}
          </Btn>
        )
      }
    >
      <DataTable
        title={a.nav.campaigns}
        rows={db.campaigns}
        wide
        pageSize={10}
        filters={[
          { key: "status", label: a.status, options: [...activeOptions, option("full", c.full)], value: status },
          { key: "category", label: a.category, options: db.categories, value: (r) => r.categoryId },
        ]}
        columns={[
          {
            key: "title",
            label: c.campaign,
            value: (r) => r.title,
            render: (r) => <Identity name={digits(r.title)} icon={IconDiscount2} square />,
          },
          { key: "code", label: c.code, value: (r) => digits(r.code) },
          { key: "category", secondary: true, label: c.audience, value: category },
          {
            key: "discount",
            label: e.discount,
            value: (r) => percent(r.discountPercent),
            sort: (r) => r.discountPercent,
          },
          { key: "max", secondary: true, label: c.capacity, value: (r) => r.maxRedemptions, align: "center" },
          {
            key: "used",
            label: c.used,
            value: (r) => r.usedCount,
            render: (r) => (
              <div className="flex min-w-20 items-center gap-2">
                <span>{fmt(r.usedCount)}</span>
                <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-line">
                  <span
                    className="block h-full rounded-full bg-primary"
                    style={{ width: `${(100 * r.usedCount) / r.maxRedemptions}%` }}
                  />
                </span>
              </div>
            ),
          },
          { key: "remaining", label: c.remaining, value: remaining, align: "center" },
          {
            key: "status",
            label: a.status,
            value: (r) => names[status(r)],
            render: (r) => (
              <Badge tone={!r.active ? "muted" : remaining(r) ? "green" : "orange"}>{names[status(r)]}</Badge>
            ),
          },
        ]}
        bulk={toggle}
        actions={
          write ? (r) => [{ label: a.edit, icon: IconEdit, run: () => open(r) }, ...toggle([r])] : undefined
        }
        detail={(r) => (
          <>
            <Info
              items={[
                [c.offerTitle, digits(r.title)],
                [a.about, digits(r.subtitle)],
                [a.code, digits(r.code)],
                [c.discount, percent(r.discountPercent)],
                [a.status, names[status(r)]],
                [c.audience, category(r)],
                [c.capacity, fmt(r.maxRedemptions)],
                [c.used, fmt(r.usedCount)],
                [c.remaining, fmt(remaining(r))],
              ]}
            />
            {canReadBookings && (
              <>
                <Heading title={c.usageRecords} />
                <HistoryTable rows={db.appointments.filter((apt) => apt.campaignId === r.id)} />
              </>
            )}
          </>
        )}
      />
      <p className="text-data text-quiet">{c.offerHint}</p>
    </Page>
  );
}
