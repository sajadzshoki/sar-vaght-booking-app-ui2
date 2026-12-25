import { areas, type AdminRole, type Area } from "@/types/admin";
import type { User } from "@/types/domain";
import labels from "@/i18n/adminData.fa.json";
import a from "@/i18n/admin.fa.json";
import { commit, uid } from "./access";
import { getCurrentUser, getDb } from "./store";
import { reference, userDraft } from "./businessAdmin";

export function saveManager(name: string, phone: string, roleId: string, id?: string) {
  commit(
    "admins",
    id ? "update" : "create",
    name,
    (db) => {
      const role = reference(db.adminRoles, roleId);
      if (id === db.currentUserId) throw new Error(labels.self);
      const user = id ? reference(db.users, id) : userDraft(db, name, phone, "admin", db.selectedCityId);
      if (user.role !== "admin") throw new Error(a.accessDenied);
      if (db.users.some((u) => u.phone === phone && u.id !== user.id)) throw new Error(a.duplicate);
      Object.assign(user, { name, phone, adminRoleId: role.id });
    },
    a.role + ": " + reference(getDb().adminRoles, roleId).name,
  );
}

export function restrictManagers(users: User[], block: boolean) {
  commit("admins", block ? "block" : "unblock", users.map((u) => u.name).join(" / "), (db) => {
    for (const row of users) {
      const target = reference(db.users, row.id);
      if (target.id === db.currentUserId || target.role !== "admin") throw new Error(labels.self);
      target.blocked = block;
    }
    if (!db.users.some((u) => u.role === "admin" && u.adminRoleId === "root" && !u.blocked))
      throw new Error(labels.protected);
  });
}

export function saveRole(name: string, read: Area[], edit: Area[], id?: string) {
  const permissions: AdminRole["permissions"] = {};
  for (const key of areas) {
    if (edit.includes(key) && key !== "audit" && key !== "overview") permissions[key] = "edit";
    else if (read.includes(key)) permissions[key] = "view";
  }
  const summary = areas
    .filter((k) => permissions[k])
    .map((k) => `${a.nav[k]} (${permissions[k] === "edit" ? a.edit : a.open})`)
    .join(" / ");
  commit(
    "admins",
    id ? "update" : "create",
    name,
    (db) => {
      if (!summary) throw new Error(a.invalid);
      if (id && (id === "root" || id === getCurrentUser(db)?.adminRoleId)) throw new Error(labels.protected);
      if (db.adminRoles.some((role) => role.id !== id && role.name === name)) throw new Error(a.duplicate);
      if (id) Object.assign(reference(db.adminRoles, id), { name, permissions });
      else db.adminRoles.push({ id: uid("role"), name, permissions });
    },
    summary,
  );
}

export function removeRole(role: AdminRole) {
  commit("admins", "delete", role.name, (db) => {
    if (role.id === "root" || db.users.some((u) => u.adminRoleId === role.id)) throw new Error(labels.inUseRole);
    db.adminRoles = db.adminRoles.filter((item) => item.id !== role.id);
  });
}
