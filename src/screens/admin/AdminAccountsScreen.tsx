import { IconBan, IconCheck, IconEdit, IconPlus, IconShieldCheck, IconTrash } from "@tabler/icons-react";
import { choice, multi, named, question, useActions } from "@/components/admin/Actions";
import { ActiveBadge, AdminTabs, Badge, Btn, Heading, Identity, Info, Page } from "@/components/admin/Controls";
import { DataTable, type RowAction } from "@/components/admin/DataTable";
import {
  a,
  activeOptions,
  activeValue,
  dateTime,
  digits,
  fmt,
  jalali,
  normalize,
  option,
} from "@/components/admin/format";
import { changeQuery, go, showTab, useRoute } from "@/components/admin/route";
import s from "@/i18n/system.fa.json";
import e from "@/i18n/entities.fa.json";
import labels from "@/i18n/adminData.fa.json";
import { adminRole, useCan } from "@/services/access";
import { removeRole, restrictManagers, saveManager, saveRole } from "@/services/accounts";
import { getCurrentUser, useDb } from "@/services/store";
import type { User } from "@/types/domain";
import { areas, type AdminRole, type Area } from "@/types/admin";

const links = areas.map((k) => option(k, a.nav[k]));
const writable = links.filter((item) => item.id !== "overview" && item.id !== "audit");

function Permissions({ role }: { role: AdminRole }) {
  return (
    <>
      <Heading title={s.allow} />
      <Info
        items={areas.map((k) => [
          a.nav[k],
          role.permissions[k] ? (
            <Badge tone={role.permissions[k] === "edit" ? "green" : "blue"} dot={false}>
              {role.permissions[k] === "edit" ? s.write : s.view}
            </Badge>
          ) : (
            <span className="text-quiet">{s.noPermission}</span>
          ),
        ])}
      />
    </>
  );
}
export function AdminAccountsScreen() {
  const db = useDb();
  const isEditor = useCan("admins");
  const audit = useCan("audit", false);
  const self = getCurrentUser(db)!;
  const { edit, confirm } = useActions();
  const { query } = useRoute();
  const tab = query.get("tab") === "roles" ? "roles" : "accounts";
  const accounts = db.users.filter((u) => u.role === "admin");
  const count = (role: AdminRole) => accounts.filter((u) => u.adminRoleId === role.id).length;
  const showAccount = (manager?: User) =>
    edit({
      title: manager ? s.editAdmin : s.addAdmin,
      intro: s.adminHint,
      fields: [
        named("name", a.name),
        { ...named("phone", a.phone), type: "phone" },
        choice("role", a.role, db.adminRoles),
      ],
      initial: { name: manager?.name ?? "", phone: manager?.phone ?? "", role: manager?.adminRoleId ?? "" },
      validate: (v) => ({
        phone: db.users.some((u) => u.phone === v.phone && u.id !== manager?.id) ? a.duplicate : undefined,
      }),
      confirm: s.confirmation,
      save: (v) => saveManager(v.name, v.phone, v.role, manager?.id),
    });
  const showRole = (role?: AdminRole) =>
    edit({
      title: role ? s.editRole : s.addRole,
      intro: s.roleHint,
      fields: [
        named("name", s.nameRole),
        { key: "view", label: s.view, type: "multi", options: links },
        { key: "edit", label: s.write, type: "multi", options: writable },
      ],
      initial: {
        name: role?.name ?? "",
        view: areas.filter((k) => role?.permissions[k] === "view").join(","),
        edit: areas.filter((k) => role?.permissions[k] === "edit").join(","),
      },
      validate: (v) => ({
        name: db.adminRoles.some((r) => r.id !== role?.id && normalize(r.name) === normalize(v.name))
          ? a.duplicate
          : undefined,
        view: v.view || v.edit ? undefined : s.roleValidation,
      }),
      confirm: s.confirmation,
      save: (v) => saveRole(v.name, multi(v.view) as Area[], multi(v.edit) as Area[], role?.id),
    });
  const manageRole = (role: AdminRole): RowAction[] => {
    if (!isEditor || role.id === "root" || role.id === self.adminRoleId) return [];
    return [
      { label: a.edit, icon: IconEdit, run: () => showRole(role) },
      {
        label: a.remove,
        icon: IconTrash,
        danger: true,
        run: () =>
          confirm({
            title: a.remove,
            body: count(role) ? labels.inUseRole : question(a.remove, [role.name]),
            danger: true,
            run: count(role)
              ? undefined
              : () => {
                  removeRole(role);
                  changeQuery({ detail: null }, true);
                },
          }),
      },
    ];
  };
  const manage = (users: User[]) => {
    const ops: RowAction[] = [];
    if (!isEditor) return ops;
    if (users.length === 1 && users[0].id !== self.id)
      ops.push({ label: a.edit, icon: IconEdit, run: () => showAccount(users[0]) });
    for (const block of [true, false]) {
      const targets = users.filter((u) => !!u.blocked !== block && u.id !== self.id);
      const title = block ? e.block : e.unblock;
      if (targets.length)
        ops.push({
          label: title,
          danger: block,
          icon: block ? IconBan : IconCheck,
          run: () =>
            confirm({
              title,
              danger: block,
              body: question(
                title,
                targets.map((r) => r.name),
              ),
              run: () => restrictManagers(targets, block),
            }),
        });
    }
    return ops;
  };
  const last = (u: User) => db.audit.find((r) => r.actorId === u.id)?.at;
  return (
    <Page
      action={
        isEditor && (
          <Btn tone="solid" icon={IconPlus} onClick={() => (tab === "roles" ? showRole() : showAccount())}>
            {tab === "roles" ? s.addRole : s.addAdmin}
          </Btn>
        )
      }
    >
      <AdminTabs
        active={tab}
        items={[option("accounts", s.accounts), option("roles", s.roles)]}
        onChange={showTab}
      />
      {tab === "roles" ? (
        <DataTable
          key="roles"
          title={s.roles}
          rows={db.adminRoles}
          filters={[
            {
              key: "scope",
              label: s.section,
              options: links,
              value: (r) => Object.keys(r.permissions).join(","),
              multiple: true,
            },
          ]}
          columns={[
            {
              key: "role",
              label: s.nameRole,
              value: (r) => r.name,
              render: (r) => (
                <Identity icon={IconShieldCheck} name={r.name} sub={r.id === "root" ? s.protected : undefined} />
              ),
            },
            { key: "admins", label: s.admins, value: count, align: "center" },
            {
              key: "view",
              label: s.view,
              value: (r) => areas.filter((k) => r.permissions[k] === "view").length,
              align: "center",
            },
            {
              key: "manage",
              label: s.write,
              value: (r) => areas.filter((k) => r.permissions[k] === "edit").length,
              align: "center",
            },
          ]}
          actions={manageRole}
          detail={(r) => (
            <>
              <Info
                items={[
                  [a.role, r.name],
                  [s.admins, fmt(count(r))],
                ]}
              />
              <Btn onClick={() => go("admins", { role: r.id })}>{s.accounts}</Btn>
              <Permissions role={r} />
            </>
          )}
        />
      ) : (
        <DataTable
          key="accounts"
          title={s.accounts}
          rows={accounts}
          pageSize={5}
          filters={[
            { key: "role", label: a.role, options: db.adminRoles, value: (u) => u.adminRoleId! },
            { key: "status", label: a.status, options: activeOptions, value: (u) => activeValue(!u.blocked) },
          ]}
          columns={[
            {
              key: "name",
              label: a.fullName,
              value: (u) => u.name,
              render: (u) => (
                <Identity name={u.name} photo={u.avatarUrl} sub={u.id === self.id ? s.self : undefined} />
              ),
            },
            { key: "phone", label: a.phone, value: (u) => digits(u.phone) },
            { key: "role", label: a.role, value: (u) => adminRole(db, u)?.name ?? a.none },
            {
              key: "status",
              label: s.status,
              value: (u) => (u.blocked ? a.disabled : a.enabled),
              render: (u) => <ActiveBadge active={!u.blocked} />,
            },
            {
              key: "date",
              label: s.last,
              value: (u) => (last(u) ? dateTime(last(u)!) : a.none),
              sort: (u) => last(u) ?? "",
            },
          ]}
          actions={(u) => manage([u])}
          bulk={manage}
          detail={(u) => (
            <>
              <Identity name={u.name} sub={adminRole(db, u)?.name} photo={u.avatarUrl} />
              <Info
                items={[
                  [a.phone, digits(u.phone)],
                  [a.created, jalali(u.createdAt)],
                  [s.status, <ActiveBadge active={!u.blocked} />],
                ]}
              />
              {audit && <Btn onClick={() => go("audit", { actor: u.id })}>{s.entries}</Btn>}
              {adminRole(db, u) && <Permissions role={adminRole(db, u)!} />}
            </>
          )}
        />
      )}
    </Page>
  );
}
