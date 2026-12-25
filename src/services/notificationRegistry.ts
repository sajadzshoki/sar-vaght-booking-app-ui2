import { formatDigits, formatJalaliDayMonth, formatNumber, formatTime } from "@/lib/format";
import { t } from "@/i18n";
import m from "@/i18n/messaging.fa.json";
import a from "@/i18n/admin.fa.json";
import errors from "@/i18n/adminData.fa.json";
import type { MessageTemplate } from "@/types/admin";
import type { AppNotification, NotificationEventType, Role, SarVaghtDb, User } from "@/types/domain";
import { getCurrentUser, getDb, pushToast, updateDb } from "./store";
import { commit, uid } from "./access";

type Variables = typeof m.sample;
interface EventPayload {
  businessId?: string;
  businessName?: string;
  customerUserId?: string;
  customerName?: string;
  staffUserId?: string;
  serviceName?: string;
  startsAt?: string;
  statusLabel?: string;
  rating?: number;
  packageName?: string;
  amount?: number;
  code?: string;
  used?: number;
  max?: number;
}
type EventRule = { roles: Role[]; variables: (keyof Variables)[] };
const bookingRoles: Role[] = ["customer", "business", "staff", "admin"];
const bookingVars: (keyof Variables)[] = ["business", "customer", "date", "time", "service"];
export const NOTIFICATION_EVENTS: Record<NotificationEventType, EventRule> = {
  "booking.created": { roles: bookingRoles, variables: bookingVars },
  "booking.status_changed": { roles: bookingRoles, variables: [...bookingVars, "status"] },
  "booking.cancelled": { roles: bookingRoles, variables: bookingVars },
  "review.created": { roles: ["business", "admin", "customer"], variables: ["business", "customer", "rating"] },
  "package.activated": { roles: ["business", "admin"], variables: ["business", "package", "amount"] },
  "campaign.used": {
    roles: ["business", "admin", "customer"],
    variables: ["business", "customer", "code", "used", "max"],
  },
  "manual.sent": { roles: bookingRoles, variables: [] },
};
export const events = Object.keys(NOTIFICATION_EVENTS) as NotificationEventType[];
export const roles = bookingRoles;
const keys = Object.keys(m.tokens) as (keyof Variables)[];
const parseKey = (s: string) => keys.find((key) => key === s || m.tokens[key] === s);
export function renderTemplate(text: string, variables: Variables = m.sample) {
  return text.replace(/\{([^{}]+)\}/g, (whole, key) => {
    const token = parseKey(key);
    return token ? variables[token] : whole;
  });
}
export function validText(text: string, event: NotificationEventType) {
  const result = text.replace(/\{([^{}]+)\}/g, (whole, k) => {
    const token = parseKey(k);
    return token && NOTIFICATION_EVENTS[event].variables.includes(token) ? "" : whole;
  });
  return !/[{}]/.test(result);
}
export function reachable(user: User, db: SarVaghtDb) {
  return (
    !user.muteMessages &&
    !user.blocked &&
    (user.role !== "staff" || db.staff.some((s) => s.userId === user.id && s.active))
  );
}
export function messageFor(n: AppNotification, u: User) {
  return (
    n.recipientRole === u.role &&
    (n.recipientUserId
      ? n.recipientUserId === u.id
      : u.role === "business"
        ? n.businessId === u.businessId
        : u.role === "admin")
  );
}

/** Resolve role-based templates against the actual people related to the event. */
export function emitNotificationEvent(event: NotificationEventType, p: EventPayload) {
  const db = getDb();
  if (db.mutedEvents.includes(event)) return;
  const company = db.businesses.find((b) => b.id === p.businessId);
  const targets: Record<Role, User[]> = {
    customer: db.users.filter((u) => u.id === p.customerUserId && u.role === "customer"),
    business: db.users.filter((u) => u.id === company?.ownerId && u.role === "business"),
    staff: db.users.filter((u) => u.id === p.staffUserId && u.role === "staff"),
    admin: db.users.filter((u) => u.role === "admin"),
  };
  const vars: Variables = {
    business: p.businessName ?? company?.name ?? "",
    customer: p.customerName ?? "",
    service: p.serviceName ?? "",
    date: p.startsAt ? formatJalaliDayMonth(p.startsAt) : "",
    time: p.startsAt ? formatTime(p.startsAt) : "",
    status: p.statusLabel ?? "",
    rating: formatNumber(p.rating ?? 0),
    package: p.packageName ?? "",
    amount: t("common.price", { amount: formatNumber(p.amount ?? 0) }),
    code: formatDigits(p.code ?? ""),
    used: formatNumber(p.used ?? 0),
    max: formatNumber(p.max ?? 0),
  };
  const messages: AppNotification[] = [];
  for (const tpl of db.templates.filter((r) => r.active && r.event === event)) {
    for (const role of tpl.recipients) {
      for (const u of targets[role].filter((user) => reachable(user, db))) {
        messages.push({
          id: uid("msg"),
          templateId: tpl.id,
          eventType: event,
          businessId: company?.id,
          recipientUserId: u.id,
          recipientRole: role,
          title: renderTemplate(tpl.title, vars),
          body: renderTemplate(tpl.body, vars),
          createdAt: db.serverTime,
          read: false,
          status: "sent",
        });
      }
    }
  }
  if (!messages.length) return;
  updateDb((current) => ({ ...current, notifications: [...messages, ...current.notifications] }));
  const live = messages.find((item) => item.recipientUserId === db.currentUserId);
  if (live && live.recipientRole !== "admin") pushToast({ title: live.title, body: live.body });
}

export function hasConflict(items: MessageTemplate[], next: MessageTemplate) {
  return (
    next.active &&
    items.some(
      (r) =>
        r.active &&
        r.event === next.event &&
        r.id !== next.id &&
        r.recipients.some((k) => next.recipients.includes(k)),
    )
  );
}
export function saveTemplate(input: MessageTemplate) {
  commit(
    "notifications",
    input.id ? "update" : "create",
    input.title,
    (db) => {
      if (hasConflict(db.templates, input)) throw new Error(m.duplicate);
      if (
        !validText(input.title + input.body, input.event) ||
        !input.recipients.length ||
        !input.recipients.every((r) => NOTIFICATION_EVENTS[input.event].roles.includes(r))
      )
        throw new Error(a.invalid);
      if (input.id) db.templates = db.templates.map((r) => (r.id === input.id ? input : r));
      else db.templates.unshift({ ...input, id: uid("template") });
    },
    m.labels[input.event],
  );
}
export function toggleMessaging(
  table: "templates" | "events" | "recipients",
  ids: string[],
  active: boolean,
  names: string,
) {
  commit(
    "notifications",
    active ? "enable" : "disable",
    names,
    (db) => {
      if (table === "templates") {
        for (const tpl of db.templates.filter((r) => ids.includes(r.id))) {
          tpl.active = active;
          if (hasConflict(db.templates, tpl)) throw new Error(m.duplicate);
        }
      } else if (table === "events") {
        db.mutedEvents = events.filter((k) => (ids.includes(k) ? !active : db.mutedEvents.includes(k)));
      } else
        db.users.forEach((u) => {
          if (ids.includes(u.id)) u.muteMessages = !active;
        });
    },
    m[table],
  );
}
export function sendManual(ids: string[], title: string, body: string) {
  commit(
    "notifications",
    "send",
    title,
    (db) => {
      const users = db.users.filter((u) => ids.includes(u.id) && reachable(u, db));
      if (!users.length || db.mutedEvents.includes("manual.sent")) throw new Error(errors.noRecipients);
      for (const user of users)
        db.notifications.unshift({
          id: uid("msg"),
          eventType: "manual.sent",
          recipientRole: user.role,
          recipientUserId: user.id,
          businessId: user.businessId,
          title,
          body,
          createdAt: db.serverTime,
          read: false,
          status: "sent",
        });
    },
    `${m.recipients}: ${formatNumber(ids.length)}`,
  );
}
export function retryFailed(rows: AppNotification[]) {
  commit(
    "notifications",
    "send",
    m.retry,
    (db) => {
      for (const item of rows) {
        const n = db.notifications.find((r) => r.id === item.id);
        if (
          !n ||
          n.status !== "failed" ||
          db.mutedEvents.includes(n.eventType) ||
          !db.users.some((u) => messageFor(n, u) && reachable(u, db))
        )
          throw new Error(errors.noRecipients);
        n.status = "sent";
        n.createdAt = db.serverTime;
        n.read = false;
      }
    },
    formatNumber(rows.length),
  );
}
export function markRead(ids: string[]) {
  commit(
    "notifications",
    "read",
    m.read,
    (db) => {
      const user = getCurrentUser(db)!;
      db.notifications.forEach((n) => {
        if (ids.includes(n.id) && messageFor(n, user)) n.read = true;
      });
    },
    formatNumber(ids.length),
  );
}
