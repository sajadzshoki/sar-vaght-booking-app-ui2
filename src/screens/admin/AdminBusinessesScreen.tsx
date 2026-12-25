import {
  IconBan,
  IconBuildingStore,
  IconCheck,
  IconEdit,
  IconPlus,
  IconRosetteDiscountCheck,
  IconRestore,
} from "@tabler/icons-react";
import { question, useActions } from "@/components/admin/Actions";
import { ActiveBadge, AdminTabs, Badge, Btn, Heading, Identity, Info, Page } from "@/components/admin/Controls";
import { DataTable, type RowAction } from "@/components/admin/DataTable";
import { actorName, businessLocation } from "@/components/admin/Records";
import { a, activeOptions, activeValue, digits, jalali, money, option, percent } from "@/components/admin/format";
import { go, showTab, useRoute } from "@/components/admin/route";
import e from "@/i18n/entities.fa.json";
import { allowed, useCan } from "@/services/access";
import { changeCompanies } from "@/services/businessAdmin";
import { enabledBusiness, packageFeatures, rateFor } from "@/services/policy";
import { totals } from "@/services/reporting";
import { useDb } from "@/services/store";
import type { Business } from "@/types/domain";
import { companyForm, serviceForm, staffForm } from "./CompanyForms";
import { HistoryTable, PaymentTable, ReviewsTable } from "./RelatedTables";

export function CompanyRecord({ business: b }: { business: Business }) {
  const db = useDb();
  const { query } = useRoute();
  const { edit } = useActions();
  const canEdit = useCan("businesses");
  const owner = db.users.find((u) => u.id === b.ownerId);
  const services = db.services.filter((s) => s.businessId === b.id);
  const members = db.staff.filter((s) => s.businessId === b.id);
  const transactions = db.transactions.filter((r) => r.businessId === b.id);
  const plan = db.packages.find((p) => p.id === b.activePackageId);
  const tabs = [
    option("info", a.info),
    option("services", a.services),
    option("staff", a.team),
    ...(["bookings", "finance", "packages", "reviews"] as const)
      .filter((k) => allowed(db, k))
      .map((k) => option(k, k === "packages" ? e.package : a.nav[k])),
  ];
  const tab = tabs.find((item) => item.id === query.get("sub_tab"))?.id ?? "info";
  const net = totals(transactions);
  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <Identity
          name={b.name}
          sub={businessLocation(db, b)}
          photo={b.thumbnailUrl ?? b.coverUrl}
          square
          verified={b.isVerified}
        />
        <CompanyStatus company={b} />
      </div>
      <AdminTabs items={tabs} active={tab} onChange={(k) => showTab(k, true)} />
      {tab === "info" && (
        <>
          {b.status === "active" && !enabledBusiness(db, b) && (
            <p className="text-data text-danger">{e.notListed}</p>
          )}
          <Info
            items={[
              [e.owner, owner?.name],
              [e.ownerPhone, digits(owner?.phone ?? "")],
              [a.category, db.categories.find((c) => c.id === b.categoryId)?.name],
              [a.province, db.provinces.find((p) => p.id === b.provinceId)?.name],
              [e.location, businessLocation(db, b)],
              [a.address, b.address],
              [a.about, b.about],
              [e.paymentPolicy, e[b.paymentPolicy]],
              [e.percentDeposit, b.paymentPolicy === "deposit" ? percent(b.depositPercent) : a.none],
              [e.rate, `${percent(rateFor(b, db.terms))} ${b.commissionOverride == null ? `(${a.default})` : ""}`],
              [e.verification, b.isVerified ? e.verified : e.unverified],
              [a.created, jalali(b.createdAt)],
            ]}
          />
        </>
      )}
      {tab === "services" && (
        <>
          <Heading title={e.services}>
            {canEdit && (
              <Btn tone="solid" icon={IconPlus} onClick={() => edit(serviceForm(db, b))}>
                {e.newService}
              </Btn>
            )}
          </Heading>
          <DataTable
            prefix="sub_"
            title={a.services}
            rows={services}
            pageSize={5}
            filters={[
              { key: "status", label: a.status, options: activeOptions, value: (s) => activeValue(s.active) },
            ]}
            columns={[
              {
                key: "name",
                label: a.service,
                value: (s) => s.name,
                render: (s) => <Identity name={s.name} square photo={s.imageUrl} />,
              },
              { key: "duration", label: e.duration, value: (s) => s.durationMinutes },
              { key: "price", label: a.price, value: (s) => s.price, align: "end" },
              {
                key: "status",
                label: a.status,
                value: (s) => (s.active ? a.enabled : a.disabled),
                render: (s) => <ActiveBadge active={s.active} />,
              },
            ]}
            actions={
              canEdit
                ? (s) => [{ label: a.edit, run: () => edit(serviceForm(db, b, s)), icon: IconEdit }]
                : undefined
            }
          />
        </>
      )}
      {tab === "staff" && (
        <>
          <Heading title={a.team}>
            {canEdit && (
              <Btn tone="solid" icon={IconPlus} onClick={() => edit(staffForm(db, b))}>
                {e.staffNew}
              </Btn>
            )}
          </Heading>
          <DataTable
            prefix="sub_"
            title={a.team}
            rows={members}
            filters={[
              { key: "status", label: a.status, options: activeOptions, value: (s) => activeValue(s.active) },
            ]}
            columns={[
              {
                key: "name",
                label: a.name,
                value: (s) => s.name,
                render: (s) => <Identity name={s.name} photo={s.avatarUrl} />,
              },
              { key: "phone", label: a.phone, value: (s) => digits(s.phone) },
              { key: "title", label: e.expertise, value: (s) => s.roleTitle },
              {
                key: "status",
                label: a.status,
                value: (s) => (s.active ? a.enabled : a.disabled),
                render: (s) =>
                  db.users.find((u) => u.id === s.userId)?.blocked ? (
                    <Badge tone="red">{e.blocked}</Badge>
                  ) : (
                    <ActiveBadge active={s.active} />
                  ),
              },
            ]}
            actions={
              canEdit
                ? (s) => [{ label: a.edit, run: () => edit(staffForm(db, b, s)), icon: IconEdit }]
                : undefined
            }
            detail={(s) => (
              <Info
                items={[
                  [a.name, s.name],
                  [a.phone, digits(s.phone)],
                  [e.expertise, s.roleTitle],
                  [e.canManage, s.canManageAppointments ? a.yes : a.no],
                  [
                    a.services,
                    services
                      .filter((r) => !s.serviceIds.length || s.serviceIds.includes(r.id))
                      .map((r) => r.name)
                      .join(" / "),
                  ],
                ]}
              />
            )}
          />
        </>
      )}
      {tab === "bookings" && <HistoryTable rows={db.appointments.filter((r) => r.businessId === b.id)} />}
      {tab === "finance" && (
        <>
          <Info
            items={[
              [e.turnover, money(net.revenue)],
              [e.fee, money(net.fee)],
              [e.net, money(net.net)],
            ]}
          />
          <PaymentTable rows={transactions} />
        </>
      )}
      {tab === "packages" && (
        <>
          <Info
            items={[
              [e.package, plan?.name ?? e.packageNone],
              [
                a.status,
                b.packageStatus === "active"
                  ? a.enabled
                  : b.packageStatus === "expired"
                    ? e.expired
                    : e.packageNone,
              ],
              [e.start, jalali(b.packageStartsAt)],
              [e.end, jalali(b.packageExpiresAt)],
              [a.about, b.entitlements && packageFeatures(b.entitlements).join(" / ")],
            ]}
          />
          {allowed(db, "packages", true) && (
            <Btn tone="solid" onClick={() => go("packages", { tab: "subscriptions", detail: b.id })}>
              {e.assign}
            </Btn>
          )}
        </>
      )}
      {tab === "reviews" && <ReviewsTable rows={db.reviews.filter((r) => r.businessId === b.id)} />}
    </>
  );
}

function CompanyStatus({ company }: { company: Business }) {
  return company.status === "active" ? <ActiveBadge /> : <Badge tone="red">{e.suspended}</Badge>;
}

export function AdminBusinessesScreen() {
  const db = useDb();
  const canEdit = useCan("businesses");
  const { confirm, edit } = useActions();
  const commands = (rows: Business[]): RowAction[] => {
    if (!canEdit) return [];
    const invoke = (op: "suspend" | "restore" | "verify" | "unverify", items: Business[]) =>
      confirm({
        title: e[op],
        label: e[op],
        danger: op === "suspend" || op === "unverify",
        body: (
          <>
            {question(
              e[op],
              items.map((b) => b.name),
            )}
            {op === "suspend" && <p className="mt-2 text-data">{e.suspendNote}</p>}
          </>
        ),
        run: () => changeCompanies(items, op),
      });
    const active = rows.filter((b) => b.status === "active"),
      suspended = rows.filter((b) => b.status === "inactive");
    const unverified = rows.filter((b) => !b.isVerified);
    const ops: RowAction[] = [];
    if (rows.length === 1) ops.push({ label: a.edit, icon: IconEdit, run: () => edit(companyForm(db, rows[0])) });
    if (unverified.length)
      ops.push({ label: e.verify, icon: IconRosetteDiscountCheck, run: () => invoke("verify", unverified) });
    else ops.push({ label: e.unverify, icon: IconCheck, run: () => invoke("unverify", rows) });
    if (active.length)
      ops.push({ label: e.suspend, icon: IconBan, danger: true, run: () => invoke("suspend", active) });
    if (suspended.length)
      ops.push({ label: e.restore, icon: IconRestore, run: () => invoke("restore", suspended) });
    return ops;
  };
  return (
    <Page
      action={
        canEdit && (
          <Btn tone="solid" icon={IconPlus} onClick={() => edit(companyForm(db))}>
            {e.newBusiness}
          </Btn>
        )
      }
    >
      <DataTable
        title={a.nav.businesses}
        rows={db.businesses}
        wide
        search={(b) => `${actorName(db, b.ownerId)} ${b.address}`}
        filters={[
          {
            key: "status",
            label: a.status,
            options: [option("active", a.enabled), option("inactive", e.suspended)],
            value: (b) => b.status,
          },
          {
            key: "category",
            label: a.category,
            options: db.categories.filter((c) => c.id !== "all"),
            value: (b) => b.categoryId,
          },
          { key: "city", label: a.city, options: db.cities, value: (b) => b.cityId },
          {
            key: "verified",
            label: e.verification,
            options: [option("yes", e.verified), option("no", e.unverified)],
            value: (b) => (b.isVerified ? "yes" : "no"),
          },
        ]}
        columns={[
          {
            key: "name",
            label: a.business,
            value: (b) => b.name,
            render: (b) => (
              <Identity
                name={b.name}
                photo={b.thumbnailUrl ?? b.coverUrl}
                icon={IconBuildingStore}
                square
                verified={b.isVerified}
                sub={actorName(db, b.ownerId)}
              />
            ),
          },
          {
            key: "category",
            label: a.category,
            value: (b) => db.categories.find((c) => c.id === b.categoryId)?.name ?? b.category,
          },
          { key: "city", label: e.location, value: (b) => businessLocation(db, b) },
          {
            key: "bookings",
            secondary: true,
            label: e.bookings,
            value: (b) => db.appointments.filter((r) => r.businessId === b.id).length,
            align: "center",
          },
          {
            key: "fee",
            secondary: true,
            label: e.rate,
            value: (b) => percent(rateFor(b, db.terms)),
            sort: (b) => rateFor(b, db.terms),
            align: "center",
          },
          {
            key: "status",
            label: a.status,
            value: (b) => (b.status === "active" ? a.enabled : e.suspended),
            render: (b) => <CompanyStatus company={b} />,
          },
          {
            key: "date",
            secondary: true,
            label: a.created,
            value: (b) => jalali(b.createdAt),
            sort: (b) => b.createdAt ?? "",
          },
        ]}
        detail={(b) => <CompanyRecord business={b} />}
        actions={(b) => commands([b])}
        bulk={commands}
      />
    </Page>
  );
}
