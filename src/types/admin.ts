import type { AppointmentStatus, NotificationEventType, Role } from "./domain";
import type fa from "@/i18n/admin.fa.json";

export const areas = [
  "overview",
  "businesses",
  "users",
  "bookings",
  "finance",
  "packages",
  "campaigns",
  "locations",
  "categories",
  "reviews",
  "notifications",
  "settings",
  "admins",
  "audit",
] as const;
export type Area = (typeof areas)[number];
export type Access = "view" | "edit";
export interface AdminRole {
  id: string;
  name: string;
  permissions: Partial<Record<Area, Access>>;
}
export interface Terms {
  windowHours: number;
  earlyRefund: number;
  lateRefund: number;
  minDeposit: number;
  maxDeposit: number;
  commission: number;
  defaultDeposit: number;
}
export interface BookingTerms extends Terms {
  depositAmount: number;
  depositPercent: number;
}
export interface HistoryEntry {
  at: string;
  status: AppointmentStatus | "refund";
  by: string;
  note?: string;
}
export interface Entitlements {
  maxStaff: number;
  maxServices: number;
  extendedCalendar: boolean;
  featured: boolean;
}
export interface Settlement {
  id: string;
  businessId: string;
  amount: number;
  at: string;
  by: string;
  reference: string;
}
export interface MessageTemplate {
  id: string;
  event: NotificationEventType;
  active: boolean;
  recipients: Role[];
  title: string;
  body: string;
}
export type Operation = keyof typeof fa.auditActions;
export interface AuditEntry {
  id: string;
  actorId: string;
  actor: string;
  at: string;
  area: Area;
  action: Operation;
  target: string;
  description: string;
}
export interface AdminData {
  schema: number;
  terms: Terms;
  settlements: Settlement[];
  adminRoles: AdminRole[];
  audit: AuditEntry[];
  templates: MessageTemplate[];
  mutedEvents: NotificationEventType[];
}
