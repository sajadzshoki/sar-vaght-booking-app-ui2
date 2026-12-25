import { IconCalendarMonth, IconChevronDown } from "@tabler/icons-react";
import { useState } from "react";
import { useDb } from "@/services/store";
import { cn } from "@/utils/cn";
import { a, dayKey, digits, fmt, parseJalali, shift, shortDate, template } from "./format";
import { Btn, inputClass, Overlay } from "./Controls";
import { useRoute, changeQuery } from "./route";

export type Period = { from: string; to: string; days: number };
export function usePeriod(prefix = "", fallback = 0): Period {
  const { query } = useRoute();
  const today = dayKey(useDb().serverTime);
  const from = query.get(prefix + "from") ?? "";
  const to = query.get(prefix + "to") ?? "";
  const days = (Date.parse(to) - Date.parse(from)) / 86400000 + 1;
  if (
    days >= 1 &&
    days <= 366 &&
    [from, to].every((k) => /^\d{4}-\d{2}-\d{2}$/.test(k) && new Date(k).toISOString().startsWith(k))
  )
    return { from, to, days };
  return { from: fallback ? shift(today, 1 - fallback) : "", to: fallback ? today : "", days: fallback };
}

export function RangePicker({ prefix = "", fallback = 0 }: { prefix?: string; fallback?: number }) {
  const period = usePeriod(prefix, fallback);
  const today = dayKey(useDb().serverTime);
  const [open, setOpen] = useState(false);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [error, setError] = useState(false);
  const presets = [7, 14, 30, 90];
  const apply = (first: string, last: string) => {
    if (!first || !last || first > last || shift(first, 365) < last) {
      setError(true);
      return;
    }
    changeQuery({ [prefix + "from"]: first, [prefix + "to"]: last, [prefix + "page"]: null });
    setOpen(false);
  };
  const label = (n: number) => template(a.range, { n: fmt(n) });
  return (
    <>
      <Btn
        icon={IconCalendarMonth}
        onClick={() => {
          setFrom(shortDate(period.from || shift(today, -29)));
          setTo(shortDate(period.to || today));
          setError(false);
          setOpen(true);
        }}
      >
        {!period.from ? (
          a.dateRange
        ) : period.to === today && presets.includes(period.days) ? (
          label(period.days)
        ) : (
          <bdi dir="ltr">
            {shortDate(period.from)} - {shortDate(period.to)}
          </bdi>
        )}
        <IconChevronDown className="icon-sm text-quiet" />
      </Btn>
      {open && (
        <Overlay title={a.dateRange} size="confirm" close={() => setOpen(false)}>
          <div className="grid grid-cols-2 gap-2">
            {presets.map((n) => (
              <Btn
                key={n}
                className={cn(period.days === n && today === period.to && "bg-tint text-primary")}
                onClick={() => apply(shift(today, 1 - n), today)}
              >
                {label(n)}
              </Btn>
            ))}
          </div>
          <form
            className="flex flex-col gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              apply(parseJalali(from), parseJalali(to));
            }}
          >
            <h3 className="font-semibold">{a.custom}</h3>
            <div className="grid grid-cols-2 gap-3">
              <label className="text-data text-text-muted">
                {a.from}
                <input
                  className={inputClass}
                  dir="ltr"
                  value={from}
                  placeholder={a.dateExample}
                  onChange={(e) => setFrom(digits(e.target.value))}
                />
              </label>
              <label className="text-data text-text-muted">
                {a.to}
                <input
                  className={inputClass}
                  dir="ltr"
                  value={to}
                  placeholder={a.dateExample}
                  onChange={(e) => setTo(digits(e.target.value))}
                />
              </label>
            </div>
            {error && (
              <p role="alert" className="text-small text-danger">
                {a.invalidDates}
              </p>
            )}
            <Btn type="submit" tone="solid">
              {a.apply}
            </Btn>
          </form>
        </Overlay>
      )}
    </>
  );
}
