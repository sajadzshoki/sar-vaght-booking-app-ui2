import a from "@/i18n/admin.fa.json";
import { formatDigits, formatNumber, formatTime, toAsciiDigits, toTehranDateKey } from "@/lib/format";

export { a };
export const fmt = formatNumber;
export const digits = formatDigits;
export const money = (n: number) => `${fmt(n)} ${a.toman}`;
const asPercent = new Intl.NumberFormat("fa-IR", { style: "percent", maximumFractionDigits: 2 });
export const percent = (n: number) => asPercent.format(n / 100);
export const template = (text: string, values: Record<string, string | number>) =>
  text.replace(/\{(\w+)\}/g, (s, key) => String(values[key] ?? s));
export { normalizeSearchText as normalize } from "@/lib/format";
export const option = (id: string, name: string) => ({ id, name });
export type Option = ReturnType<typeof option>;
export const activeOptions = [option("active", a.enabled), option("inactive", a.disabled)];
export const activeValue = (enabled?: boolean) => (enabled === false ? "inactive" : "active");

const tz = "Asia/Tehran";
const full = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
  year: "numeric",
  month: "long",
  day: "numeric",
  timeZone: tz,
});
const numeric = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  timeZone: tz,
});
const date = (s: string) => new Date(s.length === 10 ? `${s}T12:00:00+03:30` : s);
export const jalali = (s?: string) => (s ? full.format(date(s)) : a.none);
export const shortDate = (s: string) => numeric.format(date(s));
export const dateTime = (s: string) => `${jalali(s)} ${formatTime(s)}`;
const timestamp = new Intl.DateTimeFormat("fa-IR", {
  timeZone: tz,
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});
export const preciseDateTime = (s: string) => `${shortDate(s)} ${timestamp.format(date(s))}`;
export const dayKey = toTehranDateKey;
export const shift = (day: string, count: number) =>
  dayKey(new Date(date(day).getTime() + count * 86400000).toISOString());

// Resolve a user-entered Jalali date with the same calendar used for display.
export function parseJalali(value: string) {
  const match = /^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/.exec(toAsciiDigits(value.trim()));
  if (!match) return "";
  const [, y, m, d] = match.map(Number);
  const expected = y * 10000 + m * 100 + d;
  let low = Date.UTC(y + 621, 2, 18, 12) / 86400000;
  let high = low + 372;
  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    const key = new Date(mid * 86400000).toISOString().slice(0, 10);
    const test = Number(toAsciiDigits(shortDate(key)).replace(/\D/g, ""));
    if (test === expected) return key;
    if (test < expected) low = mid + 1;
    else high = mid - 1;
  }
  return "";
}
