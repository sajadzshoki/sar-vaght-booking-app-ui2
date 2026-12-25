import a from "@/i18n/admin.fa.json";
import type { Area, Operation } from "@/types/admin";
import type { SarVaghtDb, User } from "@/types/domain";
import { formatNumber } from "@/lib/format";
import { getCurrentUser, getDb, updateDb, useDb } from "./store";

export const uid = (prefix: string) => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
export function adminRole(db: SarVaghtDb, user = getCurrentUser(db)) {
  return db.adminRoles.find((r) => r.id === user?.adminRoleId);
}
export function allowed(db: SarVaghtDb, area: Area, write = false) {
  const user = getCurrentUser(db);
  if (!user || user.role !== "admin" || user.blocked) return false;
  const permission = adminRole(db, user)?.permissions[area];
  return write ? permission === "edit" : Boolean(permission);
}
export function useCan(area: Area, write = true) {
  return allowed(useDb(), area, write);
}
export function requireAccess(db: SarVaghtDb, area: Area, write = true) {
  if (!allowed(db, area, write)) throw new Error(a.accessDenied);
}

const sessionStart = Date.now();
export function record(
  db: SarVaghtDb,
  area: Area,
  action: Operation,
  target: string,
  description = "",
  user: User | null = getCurrentUser(db),
) {
  if (user?.role !== "admin") return;
  const clock = Date.parse(db.serverTime) + (Date.now() - sessionStart);
  const at = new Date(Math.max(clock, db.audit.length ? Date.parse(db.audit[0].at) + 1 : 0)).toISOString();
  db.audit.unshift({
    id: uid("audit"),
    actorId: user.id,
    actor: user.name,
    action,
    area,
    target,
    description,
    at,
  });
}

/** Validate and commit a complete change set, including its audit entry, or leave the store untouched. */
export function commit(
  area: Area,
  action: Operation,
  target: string,
  mutate: (draft: SarVaghtDb) => void,
  description = "",
) {
  updateDb((source) => {
    requireAccess(source, area);
    const draft = structuredClone(source);
    mutate(draft);
    record(draft, area, action, target, description, getCurrentUser(source));
    return draft;
  });
}

export function logReadAction(area: Area, action: Operation, target: string, count?: number) {
  requireAccess(getDb(), area, false);
  updateDb((db) => {
    const next = { ...db, audit: [...db.audit] };
    record(next, area, action, target, count != null ? `${a.count}: ${formatNumber(count)}` : "");
    return next;
  });
}
