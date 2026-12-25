/**
 * All number, money and date formatting. Persian digits, «٬» thousands, «٫» decimals,
 * Jalali calendar, Tehran time. Never format by hand in components.
 */
const LOCALE = "fa-IR";
const TIME_ZONE = "Asia/Tehran";
const TEHRAN_OFFSET = "+03:30";
const PERCENT_SIGN = "\u066A";

const integerFormat = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const decimalFormat = new Intl.NumberFormat(LOCALE, {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const timeFormat = new Intl.DateTimeFormat(LOCALE, {
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: TIME_ZONE,
});
const tehranTimeKeyFormat = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: TIME_ZONE,
});
const jalaliDayMonthFormat = new Intl.DateTimeFormat(`${LOCALE}-u-ca-persian`, {
  day: "numeric",
  month: "long",
  timeZone: TIME_ZONE,
});
const jalaliWeekdayFormat = new Intl.DateTimeFormat(`${LOCALE}-u-ca-persian`, {
  weekday: "long",
  timeZone: TIME_ZONE,
});
const jalaliFullFormat = new Intl.DateTimeFormat(`${LOCALE}-u-ca-persian`, {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: TIME_ZONE,
});
const dayKeyFormat = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE });

/** Converts Persian/Arabic digits to ASCII digits for parsing inputs. */
export function toAsciiDigits(value: string): string {
  return value
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660));
}

/** Lowercases and folds Persian/Arabic variants, diacritics and separators before matching. */
export function normalizeSearchText(value: string): string {
  return toAsciiDigits(value)
    .toLowerCase()
    .replace(/\u064a/g, "\u06cc")
    .replace(/\u0643/g, "\u06a9")
    .replace(/[\u200c\u0640\u066c,\s]/g, "");
}

/** Formats raw phone or digit sequences with Persian digits without separators. */
export function formatDigits(value: string): string {
  const persian = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];
  return toAsciiDigits(value).replace(/\d/g, (d) => persian[Number(d)] ?? d);
}

/** 1250000 → ۱٬۲۵۰٬۰۰۰ */
export function formatNumber(value: number): string {
  return integerFormat.format(value);
}

/** 4.9 → ۴٫۹ */
export function formatDecimal(value: number): string {
  return decimalFormat.format(value);
}

/** 12 → ۱۲٪ */
export function formatPercent(value: number): string {
  return `${integerFormat.format(value)}${PERCENT_SIGN}`;
}

/** ISO → ۱۰:۳۰ */
export function formatTime(iso: string): string {
  return timeFormat.format(new Date(iso));
}

/** "09:30" → "۰۹:۳۰" */
export function formatClockString(hhmm: string): string {
  return formatDigits(hhmm);
}

/** ISO → ۱۹ آذر */
export function formatJalaliDayMonth(iso: string): string {
  return jalaliDayMonthFormat.format(new Date(iso));
}

/** ISO → چهارشنبه */
export function formatJalaliWeekday(iso: string): string {
  return jalaliWeekdayFormat.format(new Date(iso));
}

/** ISO → چهارشنبه ۱۹ آذر */
export function formatJalaliFull(iso: string): string {
  return jalaliFullFormat.format(new Date(iso));
}

/** Same calendar day in Tehran. */
export function isSameDay(isoA: string, isoB: string): boolean {
  return dayKeyFormat.format(new Date(isoA)) === dayKeyFormat.format(new Date(isoB));
}

/** YYYY-MM-DD in Asia/Tehran. */
export function toTehranDateKey(iso: string): string {
  return dayKeyFormat.format(new Date(iso));
}

/** HH:MM in Asia/Tehran. */
export function toTehranTimeKey(iso: string): string {
  return tehranTimeKeyFormat.format(new Date(iso));
}

/** Builds an Asia/Tehran ISO string from a YYYY-MM-DD date key and HH:MM clock. */
export function combineTehranDateTime(dateKey: string, timeHHMM: string): string {
  return `${dateKey}T${timeHHMM}:00${TEHRAN_OFFSET}`;
}

/** Adds minutes to an ISO timestamp and returns an Asia/Tehran ISO string. */
export function addMinutesIso(iso: string, minutes: number): string {
  const date = new Date(new Date(iso).getTime() + minutes * 60_000);
  return `${dayKeyFormat.format(date)}T${tehranTimeKeyFormat.format(date)}:00${TEHRAN_OFFSET}`;
}

/** Generates `count` consecutive Tehran date keys starting at `baseIso`. */
export function getUpcomingDateKeys(baseIso: string, count: number): { dateKey: string; iso: string }[] {
  const startKey = toTehranDateKey(baseIso);
  const startMidnight = new Date(`${startKey}T12:00:00${TEHRAN_OFFSET}`);
  return Array.from({ length: count }, (_, idx) => {
    const d = new Date(startMidnight.getTime() + idx * 86_400_000);
    const dateKey = dayKeyFormat.format(d);
    return { dateKey, iso: `${dateKey}T12:00:00${TEHRAN_OFFSET}` };
  });
}

/** Converts Date.getDay() (0=Sun..6=Sat) for a Tehran date key into weekday index (0=sat..6=fri). */
export function getPersianWeekdayIndex(dateKey: string): number {
  const day = new Date(`${dateKey}T12:00:00${TEHRAN_OFFSET}`).getUTCDay(); // 0 Sun..6 Sat
  // Sat(6)->0, Sun(0)->1, Mon(1)->2, Tue(2)->3, Wed(3)->4, Thu(4)->5, Fri(5)->6
  return (day + 1) % 7;
}
