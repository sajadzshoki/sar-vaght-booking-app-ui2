import { IconBan, IconEdit, IconUserCheck, IconUserPlus } from "@tabler/icons-react";
import { choice, named, question, useActions } from "@/components/admin/Actions";
import { Badge, Btn, Heading, Identity, Info, Page } from "@/components/admin/Controls";
import { DataTable, type RowAction } from "@/components/admin/DataTable";
import { businessName } from "@/components/admin/Records";
import { a, digits, jalali, option } from "@/components/admin/format";
import e from "@/i18n/entities.fa.json";
import { useCan } from "@/services/access";
import { blockUsers, saveCustomer } from "@/services/businessAdmin";
import { useDb } from "@/services/store";
import type { User } from "@/types/domain";
import { HistoryTable } from "./RelatedTables";

const label = (u: User) => (u.role === "staff" ? a.staff : a.customer);
const state = (u: User) => (u.blocked ? e.blocked : a.enabled);
export function AdminUsersScreen() {
  const db = useDb();
  const write = useCan("users");
  const history = useCan("bookings", false);
  const { confirm, edit } = useActions();
  const users = db.users.filter((u) => u.role === "customer" || u.role === "staff");
  const city = (u: User) => db.cities.find((c) => c.id === u.cityId)?.name ?? a.none;
  const visits = (u: User) =>
    db.appointments.filter((r) => (u.role === "staff" ? r.staffId === u.staffId : r.customerId === u.id));
  const open = (u?: User) =>
    edit({
      title: u ? e.editUser : e.newUser,
      fields: [
        named("name", a.name),
        { ...named("phone", a.phone), type: "phone" },
        choice(
          "city",
          a.city,
          db.cities.filter((c) => c.active && db.provinces.find((p) => p.id === c.provinceId)?.active),
        ),
        named("address", a.address, false),
      ],
      initial: u ? { name: u.name, phone: u.phone, city: u.cityId, address: u.address ?? "" } : undefined,
      validate: (v) => ({
        phone: db.users.some((x) => x.id !== u?.id && x.phone === v.phone) ? a.duplicate : undefined,
      }),
      confirm: u ? e.confirmEdit : undefined,
      save: (v) => saveCustomer(v.name, v.phone, v.city, v.address, u?.id),
    });
  const commands = (items: User[]) => {
    const ops: RowAction[] = [];
    if (!write) return ops;
    if (items.length === 1 && items[0].role === "customer")
      ops.push({ label: a.edit, run: () => open(items[0]), icon: IconEdit });
    for (const block of [true, false]) {
      const targets = items.filter((u) => !!u.blocked !== block);
      if (!targets.length) continue;
      const title = block ? e.block : e.unblock;
      ops.push({
        label: title,
        danger: block,
        icon: block ? IconBan : IconUserCheck,
        run: () =>
          confirm({
            title,
            label: title,
            danger: block,
            body: (
              <>
                {question(
                  title,
                  targets.map((u) => u.name),
                )}
                {block && <p className="mt-2 text-data">{e.blockedAlert}</p>}
              </>
            ),
            run: () => blockUsers(targets, block),
          }),
      });
    }
    return ops;
  };
  return (
    <Page
      action={
        write && (
          <Btn icon={IconUserPlus} tone="solid" onClick={() => open()}>
            {e.newUser}
          </Btn>
        )
      }
    >
      <DataTable
        title={a.nav.users}
        rows={users}
        wide
        filters={[
          {
            key: "role",
            label: e.userType,
            options: [option("customer", a.customer), option("staff", a.staff)],
            value: (u) => u.role,
          },
          {
            key: "status",
            label: a.status,
            options: [option("active", a.enabled), option("blocked", e.blocked)],
            value: (u) => (u.blocked ? "blocked" : "active"),
          },
          { key: "city", label: a.city, options: db.cities, value: (u) => u.cityId },
        ]}
        date={(u) => u.createdAt!}
        columns={[
          {
            key: "name",
            label: a.user,
            value: (u) => u.name,
            render: (u) => <Identity name={u.name} photo={u.avatarUrl} />,
          },
          { key: "phone", label: a.phone, value: (u) => digits(u.phone) },
          {
            key: "role",
            label: e.userType,
            value: label,
            render: (u) => (
              <Badge dot={false} tone={u.role === "staff" ? "blue" : "primary"}>
                {label(u)}
              </Badge>
            ),
          },
          { key: "city", label: a.city, value: city },
          { key: "count", label: e.bookings, value: (u) => visits(u).length, align: "center" },
          {
            key: "status",
            label: a.status,
            value: state,
            render: (u) => <Badge tone={u.blocked ? "red" : "green"}>{state(u)}</Badge>,
          },
          {
            key: "joined",
            secondary: true,
            label: a.created,
            value: (u) => jalali(u.createdAt),
            sort: (u) => Date.parse(u.createdAt!),
          },
        ]}
        actions={(u) => commands([u])}
        bulk={commands}
        detail={(u) => (
          <>
            <Identity name={u.name} photo={u.avatarUrl} sub={label(u)} />
            <Info
              items={[
                [a.phone, digits(u.phone)],
                [a.status, state(u)],
                [a.city, city(u)],
                [a.address, u.address],
                [
                  u.role === "staff" ? e.staffOf : a.neighborhood,
                  u.businessId
                    ? businessName(db, u.businessId)
                    : db.neighborhoods.find((n) => n.id === u.neighborhoodId)?.name,
                ],
                [a.created, jalali(u.createdAt)],
              ]}
            />
            {history && (
              <>
                <Heading title={e.bookingHistory} />
                <HistoryTable rows={visits(u)} />
              </>
            )}
          </>
        )}
      />
    </Page>
  );
}
