import { IconCalendarCancel, IconCrown, IconEdit, IconPlus, IconPower, IconUserPlus } from "@tabler/icons-react";
import { amount, asFlag, choice, flag, named, question, useActions } from "@/components/admin/Actions";
import { ActiveBadge, AdminTabs, Badge, Btn, Identity, Info, Page } from "@/components/admin/Controls";
import { DataTable, type RowAction } from "@/components/admin/DataTable";
import {
  a,
  activeOptions,
  activeValue,
  fmt,
  jalali,
  money,
  normalize,
  option,
  template,
} from "@/components/admin/format";
import { go, showTab, useRoute } from "@/components/admin/route";
import { useCan } from "@/services/access";
import { assignPlan, expirePlans, savePlan, toggleCatalog } from "@/services/catalog";
import { packageFeatures } from "@/services/policy";
import { useDb } from "@/services/store";
import e from "@/i18n/entities.fa.json";
import c from "@/i18n/catalog.fa.json";
import labels from "@/i18n/adminData.fa.json";
import type { Business, PackagePlan } from "@/types/domain";

const states = { active: a.enabled, expired: e.expired, none: e.packageNone };
export function AdminPackagesScreen() {
  const db = useDb();
  const canEdit = useCan("packages");
  const { query } = useRoute();
  const tab = query.get("tab") === "subscriptions" ? "subscriptions" : "plans";
  const { confirm, edit } = useActions();
  const active = db.packages.filter((p) => p.active);
  const planFor = (b: Business) => db.packages.find((p) => p.id === b.activePackageId);
  const open = (p?: PackagePlan) =>
    edit({
      title: p ? c.editPlan : c.newPlan,
      intro: c.planHint,
      fields: [
        named("name", c.planName),
        { ...named("desc", a.about, false), type: "textarea" },
        amount("price", a.price, 0, 999999999),
        amount("days", c.duration, 1, 3650),
        amount("staff", c.maxStaff, 1, 10000),
        amount("services", c.maxServices, 1, 10000),
        flag("featured", labels.featured),
        flag("extended", labels.extended),
        flag("active", a.enabled),
      ],
      initial: {
        name: p?.name ?? "",
        desc: p?.description ?? "",
        days: String(p?.durationDays ?? 30),
        price: String(p?.price ?? ""),
        staff: String(p?.maxStaff ?? 5),
        services: String(p?.maxServices ?? 15),
        featured: asFlag(!!p?.featured),
        extended: asFlag(!!p?.extendedCalendar),
        active: asFlag(p?.active !== false),
      },
      validate: (v) => ({
        name: db.packages.some((item) => item.id !== p?.id && normalize(v.name) === normalize(item.name))
          ? a.duplicate
          : undefined,
      }),
      confirm: p ? c.planEditQuestion : undefined,
      save: (v) =>
        savePlan(
          {
            name: v.name,
            description: v.desc,
            durationDays: +v.days,
            price: +v.price,
            maxStaff: +v.staff,
            maxServices: +v.services,
            featured: !!v.featured,
            extendedCalendar: !!v.extended,
            active: !!v.active,
          },
          p?.id,
        ),
    });
  const assign = (b?: Business, p?: PackagePlan) =>
    edit({
      title: c.assignment,
      intro: c.assignHint,
      submit: c.assignment,
      fields: [
        choice("business", a.business, db.businesses),
        choice("plan", e.package, active),
        choice("mode", c.assignmentMode, [option("paid", c.assignmentPaid), option("free", c.assignmentFree)]),
      ],
      initial: { business: b?.id ?? "", plan: p?.id ?? "", mode: "paid" },
      extra: (v) => {
        const pkg = active.find((i) => i.id === v.plan);
        return pkg ? (
          <Info
            items={[
              [a.amount, money(v.mode === "paid" ? pkg.price : 0)],
              [c.duration, fmt(pkg.durationDays)],
              [c.features, packageFeatures(pkg).join(" / ")],
            ]}
          />
        ) : null;
      },
      confirm: (v) =>
        template(c.assignQuestion, {
          company: db.businesses.find((i) => i.id === v.business)!.name,
          plan: active.find((i) => i.id === v.plan)!.name,
          amount: money(v.mode === "paid" ? active.find((i) => i.id === v.plan)!.price : 0),
        }),
      save: (v) => assignPlan(v.business, v.plan, v.mode === "paid"),
    });
  const toggle = (rows: PackagePlan[]) =>
    [true, false].flatMap((enabled) => {
      const targets = rows.filter((r) => r.active !== enabled),
        label = enabled ? a.enable : a.disable;
      if (!canEdit || !targets.length) return [];
      return [
        {
          label,
          danger: !enabled,
          icon: IconPower,
          run: () =>
            confirm({
              title: label,
              body: question(
                label,
                targets.map((t) => t.name),
              ),
              danger: !enabled,
              run: () =>
                toggleCatalog(
                  "packages",
                  targets.map((t) => t.id),
                  enabled,
                ),
            }),
        },
      ];
    });
  const planActions = (p: PackagePlan): RowAction[] =>
    canEdit
      ? [
          { label: a.edit, icon: IconEdit, run: () => open(p) },
          ...(p.active ? [{ label: c.assignment, icon: IconUserPlus, run: () => assign(undefined, p) }] : []),
          ...toggle([p]),
        ]
      : [];
  const end = (items: Business[]): RowAction[] => {
    const live = items.filter((b) => b.packageStatus === "active");
    return !live.length || !canEdit
      ? []
      : [
          {
            label: c.expire,
            danger: true,
            icon: IconCalendarCancel,
            run: () =>
              confirm({
                title: c.expire,
                danger: true,
                body: question(
                  c.expire,
                  live.map((b) => b.name),
                ),
                run: () => expirePlans(live),
              }),
          },
        ];
  };
  const subscriptions = (b: Business): RowAction[] =>
    canEdit
      ? [
          ...(active.length ? [{ label: c.assignment, icon: IconUserPlus, run: () => assign(b) }] : []),
          ...end([b]),
        ]
      : [];
  const count = (plan: PackagePlan) =>
    db.businesses.filter((b) => b.packageStatus === "active" && b.activePackageId === plan.id).length;
  return (
    <Page
      action={
        canEdit && (
          <>
            {!!active.length && (
              <Btn icon={IconUserPlus} onClick={() => assign()}>
                {c.assignment}
              </Btn>
            )}
            <Btn icon={IconPlus} tone="solid" onClick={() => open()}>
              {c.newPlan}
            </Btn>
          </>
        )
      }
    >
      <AdminTabs
        active={tab}
        onChange={showTab}
        items={[option("plans", c.plans), option("subscriptions", c.subscriptions)]}
      />
      {tab === "plans" ? (
        <DataTable
          key="plans"
          title={c.plans}
          rows={db.packages}
          pageSize={5}
          actions={planActions}
          bulk={toggle}
          filters={[
            { key: "status", label: a.status, value: (p) => activeValue(p.active), options: activeOptions },
            {
              key: "feature",
              label: labels.featured,
              value: (p) => activeValue(p.featured),
              options: activeOptions,
            },
          ]}
          columns={[
            {
              key: "name",
              label: c.planName,
              value: (p) => p.name,
              render: (p) => <Identity icon={IconCrown} name={p.name} square />,
            },
            { key: "price", label: a.price, value: (p) => p.price, align: "end" },
            { key: "days", label: c.duration, value: (p) => p.durationDays, align: "center" },
            { key: "staff", secondary: true, label: c.maxStaff, value: (p) => p.maxStaff, align: "center" },
            {
              key: "service",
              secondary: true,
              label: c.maxServices,
              value: (p) => p.maxServices,
              align: "center",
            },
            { key: "count", label: c.activeCount, value: count, align: "center" },
            {
              key: "status",
              label: a.status,
              value: (p) => (p.active ? a.enabled : a.disabled),
              render: (p) => <ActiveBadge active={p.active} />,
            },
          ]}
          detail={(p) => (
            <>
              <Info
                items={[
                  [c.planName, p.name],
                  [a.about, p.description],
                  [a.amount, money(p.price)],
                  [c.duration, fmt(p.durationDays)],
                  [c.features, packageFeatures(p).join("\n")],
                  [c.activeCount, fmt(count(p))],
                  [a.status, <ActiveBadge active={p.active} />],
                ]}
              />
              <Btn onClick={() => go("packages", { tab: "subscriptions", plan: p.id })}>{c.subscriptions}</Btn>
            </>
          )}
        />
      ) : (
        <DataTable
          key="subs"
          title={c.subscriptions}
          rows={db.businesses}
          actions={subscriptions}
          bulk={end}
          filters={[
            {
              key: "status",
              label: a.status,
              options: Object.entries(states).map(([id, text]) => option(id, text)),
              value: (b) => b.packageStatus,
            },
            { key: "plan", label: e.package, options: db.packages, value: (b) => b.activePackageId ?? "" },
          ]}
          columns={[
            {
              key: "business",
              label: a.business,
              value: (b) => b.name,
              render: (b) => <Identity name={b.name} square photo={b.thumbnailUrl ?? b.coverUrl} />,
            },
            { key: "plan", label: e.package, value: (b) => planFor(b)?.name ?? e.packageNone },
            {
              key: "start",
              label: e.start,
              value: (b) => jalali(b.packageStartsAt),
              sort: (b) => b.packageStartsAt ?? "",
            },
            {
              key: "end",
              label: e.end,
              value: (b) => jalali(b.packageExpiresAt),
              sort: (b) => b.packageExpiresAt ?? "",
            },
            {
              key: "status",
              label: a.status,
              value: (b) => states[b.packageStatus],
              render: (b) => (
                <Badge
                  tone={b.packageStatus === "active" ? "green" : b.packageStatus === "expired" ? "red" : "muted"}
                >
                  {states[b.packageStatus]}
                </Badge>
              ),
            },
          ]}
          detail={(b) => (
            <Info
              items={[
                [a.business, b.name],
                [e.package, planFor(b)?.name ?? e.packageNone],
                [a.status, states[b.packageStatus]],
                [e.start, jalali(b.packageStartsAt)],
                [e.end, jalali(b.packageExpiresAt)],
                [c.features, b.entitlements ? packageFeatures(b.entitlements).join("\n") : a.none],
              ]}
            />
          )}
        />
      )}
      <p className="text-data text-quiet">{c.planHint}</p>
    </Page>
  );
}
