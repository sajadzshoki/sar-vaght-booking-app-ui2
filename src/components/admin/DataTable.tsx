import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import {
  IconArrowDown,
  IconArrowUp,
  IconArrowsSort,
  IconChevronLeft,
  IconChevronRight,
  IconColumns,
  IconDots,
  IconDownload,
  IconEye,
  IconX,
  type Icon,
} from "@tabler/icons-react";
import { cn } from "@/utils/cn";
import { logReadAction } from "@/services/access";
import { pushToast, useListSimMode } from "@/services/store";
import type { Area } from "@/types/admin";
import { Btn, DataState, Find, Info, Overlay, Panel, Select } from "./Controls";
import { a, dayKey, fmt, normalize, option, template, type Option } from "./format";
import { changeQuery, useRoute, type Params } from "./route";
import { RangePicker, usePeriod } from "./RangePicker";
import { AdminToast, useActions } from "./Actions";

type Cell = string | number;
export interface Column<T> {
  key: string;
  label: string;
  value: (row: T) => Cell;
  sort?: (row: T) => Cell;
  render?: (row: T) => ReactNode;
  align?: "end" | "center";
  wrap?: boolean;
  secondary?: boolean;
}
export type Filter<T> = {
  key: string;
  label: string;
  value: (row: T) => string;
  options: Option[];
  multiple?: boolean;
};
export type RowAction = { label: string; run: () => void; icon?: Icon; danger?: boolean };
interface Props<T> {
  rows: T[];
  columns: Column<T>[];
  title: string;
  filters?: Filter<T>[];
  search?: (row: T) => string;
  date?: (row: T) => string;
  name?: (row: T) => string;
  actions?: (row: T) => RowAction[];
  bulk?: (rows: T[]) => RowAction[];
  onOpen?: (row: T) => void;
  detail?: (row: T) => ReactNode;
  wide?: boolean;
  prefix?: string;
  preview?: boolean;
  pageSize?: number;
}

export function downloadCsv(area: Area, name: string, headers: string[], records: Cell[][]) {
  const quote = (value: Cell) => {
    const text = typeof value === "number" ? fmt(value) : value;
    const safe = typeof value === "string" && /^\s*[=+@-]/.test(text) ? `'${text}` : text;
    return `"${safe.replace(/"/g, '""')}"`;
  };
  const csv = [headers, ...records].map((row) => row.map(quote).join(",")).join("\r\n");
  logReadAction(area, "export", name, records.length);
  const url = URL.createObjectURL(new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${name}.csv`;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  pushToast({ title: a.downloaded, tone: "success" });
}

function Menu({ actions, label }: { actions: RowAction[]; label: string }) {
  const id = useId();
  const ref = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const node = ref.current!;
    const hide = () => {
      if (node.matches(":popover-open")) node.hidePopover();
    };
    const show = () => {
      if (!node.matches(":popover-open")) return;
      const box = trigger.current!.getBoundingClientRect();
      node.style.insetInlineEnd = `${Math.max(0, Math.min(box.left, window.innerWidth - node.offsetWidth))}px`;
      node.style.top = `${box.bottom + node.offsetHeight > window.innerHeight ? Math.max(0, box.top - node.offsetHeight) : box.bottom}px`;
    };
    node.addEventListener("toggle", show);
    window.addEventListener("resize", hide);
    document.addEventListener("scroll", hide, true);
    return () => {
      node.removeEventListener("toggle", show);
      window.removeEventListener("resize", hide);
      document.removeEventListener("scroll", hide, true);
    };
  }, []);
  return (
    <>
      <button
        type="button"
        ref={trigger}
        aria-label={template(a.rowActions, { item: label })}
        className="pressable inline-grid size-9 place-items-center rounded-control text-quiet hover:bg-tint hover:text-primary"
        popoverTarget={id}
      >
        <IconDots className="icon-md" />
      </button>
      <div
        popover="auto"
        id={id}
        ref={ref}
        className="admin-popup fixed inset-auto m-0 min-w-44 rounded-sm border border-line bg-paper p-1 text-data text-text"
      >
        {actions.map(({ label: text, icon: Glyph, run, danger }) => (
          <button
            type="button"
            key={text}
            onClick={() => {
              ref.current?.hidePopover();
              run();
            }}
            className={cn(
              "flex min-h-10 w-full items-center gap-2 rounded-control px-3 text-start hover:bg-tint",
              danger && "text-danger",
            )}
          >
            {Glyph && <Glyph className="icon-sm" />}
            {text}
          </button>
        ))}
      </div>
    </>
  );
}

const collator = new Intl.Collator("fa", { numeric: true });
const alignClass = (align?: string) =>
  align === "end" ? "text-end" : align === "center" ? "text-center" : "text-start";
const display = (value: Cell) => (typeof value === "number" ? fmt(value) : value);

/** Nested tables have their own URL namespace, independent of the parent result set. */
export function DataTable<T extends { id: string }>({
  rows,
  columns,
  title,
  search,
  filters = [],
  date,
  name,
  actions,
  bulk,
  onOpen,
  detail,
  wide,
  prefix = "",
  preview = false,
  pageSize = 10,
}: Props<T>) {
  const { area, query } = useRoute();
  const mode = useListSimMode();
  const period = usePeriod(prefix);
  const [ids, setIds] = useState<string[]>([]);
  const [expanded, setExpanded] = useState(false);
  const { confirm } = useActions();
  const get = (key: string) => query.get(prefix + key) ?? "";
  const set = (patch: Params, replace = false) =>
    changeQuery(Object.fromEntries(Object.entries(patch).map(([k, v]) => [prefix + k, v])), replace);
  const titleOf = (item: T) => name?.(item) ?? String(display(columns[0].value(item)));
  const q = normalize(get("q"));
  const sort = columns.find((c) => c.key === get("sort"));
  const asc = get("order") !== "desc";
  const hasFilters = !!(q || (date && period.days) || filters.some((f) => get(f.key)));
  const clear = () =>
    set({ q: null, from: null, to: null, page: null, ...Object.fromEntries(filters.map((f) => [f.key, null])) });
  const filtered = preview
    ? rows
    : rows.filter((row) => {
        if (
          !filters.every(
            (f) =>
              !get(f.key) ||
              (f.multiple ? f.value(row).split(",").includes(get(f.key)) : f.value(row) === get(f.key)),
          )
        )
          return false;
        if (date && period.days) {
          const day = dayKey(date(row));
          if (day < period.from || day > period.to) return false;
        }
        return !q || normalize([row.id, search?.(row), ...columns.map((c) => c.value(row))].join(" ")).includes(q);
      });
  if (sort && !preview) {
    const key = sort.sort ?? sort.value;
    filtered.sort((r, s) => {
      const x = key(r),
        y = key(s);
      return (
        (asc ? 1 : -1) *
        (typeof x === "number" && typeof y === "number" ? x - y : collator.compare(String(x), String(y)))
      );
    });
  }
  const sizes = Array.from(new Set([pageSize, 5, 10, 20, 50])).sort((x, y) => x - y);
  const size = sizes.includes(+get("size")) ? +get("size") : pageSize;
  const pages = Math.max(1, Math.ceil(filtered.length / size));
  const page = Math.min(pages, Math.max(1, Math.floor(+get("page") || 1)));
  const start = (page - 1) * size;
  const visible = preview ? rows : filtered.slice(start, start + size);
  const selected = filtered.filter((r) => ids.includes(r.id));
  const all = visible.length > 0 && visible.every((r) => ids.includes(r.id));
  const bulkActions = selected.length ? (bulk?.(selected) ?? []) : [];
  const exportRows = (items: T[]) => {
    const run = () =>
      downloadCsv(
        area,
        title,
        columns.map((c) => c.label),
        items.map((row) => columns.map((c) => c.value(row))),
      );
    if (columns.some((c) => c.key === "phone"))
      confirm({ title: a.export, body: template(a.confirmExport, { count: fmt(items.length) }), run });
    else run();
  };
  const record = !preview && !onOpen ? rows.find((r) => r.id === get("detail")) : undefined;
  const open = (row: T) => (onOpen ? onOpen(row) : set({ detail: row.id }));
  const close = () => {
    if (prefix) set({ detail: null });
    else
      changeQuery({
        detail: null,
        ...Object.fromEntries([...query.keys()].filter((k) => k.startsWith("sub_")).map((k) => [k, null])),
      });
  };

  const table = (
    <DataState
      empty={!filtered.length}
      message={hasFilters ? a.filtered : a.empty}
      onClear={hasFilters ? clear : undefined}
    >
      <div className={cn("max-w-full overflow-x-auto", !expanded && "table-condensed")}>
        <table
          className={cn("w-full whitespace-nowrap text-data", columns.length >= 8 && "compact-cols")}
          aria-label={title}
        >
          <thead className="bg-canvas text-small text-quiet">
            <tr>
              {!preview && (
                <th className="w-10 px-2 py-2 text-start">
                  <input
                    type="checkbox"
                    aria-label={a.selectAll}
                    className="admin-check align-middle"
                    checked={all}
                    ref={(el) => {
                      if (el) el.indeterminate = !all && visible.some((row) => ids.includes(row.id));
                    }}
                    onChange={() =>
                      setIds(
                        all
                          ? ids.filter((id) => !visible.some((r) => r.id === id))
                          : [...new Set([...ids, ...visible.map((r) => r.id)])],
                      )
                    }
                  />
                </th>
              )}
              {columns.map((col) => (
                <th
                  scope="col"
                  key={col.key}
                  aria-sort={sort === col ? (asc ? "ascending" : "descending") : undefined}
                  className={cn("px-3 py-2 font-medium", alignClass(col.align), col.secondary && "secondary-col")}
                >
                  {preview ? (
                    col.label
                  ) : (
                    <button
                      className="inline-flex min-h-7 items-center gap-1 hover:text-primary"
                      onClick={() =>
                        set({ sort: col.key, order: sort === col && asc ? "desc" : "asc", page: null })
                      }
                      aria-label={template(a.sort, { field: col.label })}
                    >
                      {col.label}
                      {sort === col ? (
                        asc ? (
                          <IconArrowUp className="size-3.5 text-primary" />
                        ) : (
                          <IconArrowDown className="size-3.5 text-primary" />
                        )
                      ) : (
                        <IconArrowsSort className="size-3.5 opacity-55" />
                      )}
                    </button>
                  )}
                </th>
              ))}
              <th scope="col" className="sticky end-0 w-10 bg-canvas px-2 text-center font-medium">
                {!preview && a.actions}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {visible.map((row) => {
              const checked = ids.includes(row.id);
              const label = titleOf(row);
              const ops = actions?.(row) ?? [];
              return (
                <tr
                  key={row.id}
                  className={cn("cursor-pointer hover:bg-tint/60", checked && "bg-tint")}
                  onClick={(e) => {
                    if (!(e.target as Element).closest("button,input,select,a,label")) open(row);
                  }}
                >
                  {!preview && (
                    <td className="px-2">
                      <input
                        className="admin-check align-middle"
                        aria-label={template(a.selectRow, { item: label })}
                        type="checkbox"
                        checked={checked}
                        onChange={() => setIds(checked ? ids.filter((x) => x !== row.id) : [...ids, row.id])}
                      />
                    </td>
                  )}
                  {columns.map((col, i) => {
                    const cell = col.render?.(row) ?? display(col.value(row));
                    return (
                      <td
                        key={col.key}
                        className={cn(
                          "px-3 py-2.5",
                          alignClass(col.align),
                          col.wrap && "min-w-44 max-w-72 whitespace-normal wrap-anywhere",
                          col.secondary && "secondary-col",
                        )}
                      >
                        {i === 0 ? (
                          <button
                            type="button"
                            onClick={() => open(row)}
                            className="min-h-9 text-start font-semibold hover:text-primary"
                          >
                            {cell}
                          </button>
                        ) : (
                          cell
                        )}
                      </td>
                    );
                  })}
                  <td className={cn("sticky end-0 px-2 text-center", checked ? "bg-tint" : "bg-paper")}>
                    {ops.length ? (
                      <Menu
                        label={label}
                        actions={[{ label: a.details, run: () => open(row), icon: IconEye }, ...ops]}
                      />
                    ) : (
                      <Btn
                        small
                        tone="quiet"
                        aria-label={`${a.details} ${label}`}
                        icon={IconChevronLeft}
                        onClick={() => open(row)}
                      />
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </DataState>
  );

  if (preview) return table;
  return (
    <>
      <Panel className="admin-results overflow-hidden">
        <div className="flex flex-wrap items-center gap-2.5 p-4">
          <Find value={get("q")} onChange={(value) => set({ q: value, page: null }, true)} />
          {filters.map((f) => (
            <Select
              className="max-w-48"
              label={f.label}
              key={f.key}
              options={f.options}
              placeholder={f.label}
              value={get(f.key)}
              onChange={(e) => set({ [f.key]: e.target.value, page: null })}
            />
          ))}
          {date && <RangePicker prefix={prefix} />}
          {hasFilters && filtered.length > 0 && (
            <Btn tone="link" small onClick={clear} icon={IconX}>
              {a.clearFilters}
            </Btn>
          )}
          {columns.some((col) => col.secondary) && (
            <Btn
              className="column-toggle"
              icon={IconColumns}
              aria-label={a.moreColumns}
              aria-pressed={expanded}
              tone={expanded ? "solid" : "plain"}
              title={a.moreColumns}
              onClick={() => setExpanded(!expanded)}
            />
          )}
          <Btn
            icon={IconDownload}
            className="ms-auto"
            onClick={() => exportRows(filtered)}
            disabled={!filtered.length || mode !== "normal"}
          >
            {a.export}
          </Btn>
        </div>
        {!!selected.length && mode === "normal" && (
          <div className="flex flex-wrap items-center gap-2 border-t border-line bg-tint px-4 py-2">
            <Btn small tone="quiet" aria-label={a.clearSelection} icon={IconX} onClick={() => setIds([])} />
            <span className="me-auto text-small font-bold text-primary">
              {template(a.selected, { count: fmt(selected.length) })}
            </span>
            {bulkActions.map((item) => (
              <Btn
                small
                key={item.label}
                tone={item.danger ? "danger" : "plain"}
                onClick={() => {
                  item.run();
                  setIds([]);
                }}
                icon={item.icon}
              >
                {item.label}
              </Btn>
            ))}
            <Btn small onClick={() => exportRows(selected)}>
              {a.exportSelected}
            </Btn>
          </div>
        )}
        {table}
        {!!filtered.length && mode === "normal" && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3 text-small text-quiet">
            <span>
              {template(a.showing, {
                first: fmt(start + 1),
                last: fmt(start + visible.length),
                total: fmt(filtered.length),
              })}
            </span>
            <div className="flex items-center gap-1">
              <Btn
                small
                tone="quiet"
                icon={IconChevronRight}
                aria-label={a.prev}
                disabled={page === 1}
                onClick={() => set({ page: page - 1 })}
              />
              {Array.from({ length: pages }, (_, i) => i + 1).map((p) =>
                p === 1 || p === pages || Math.abs(p - page) < 2 ? (
                  <button
                    key={p}
                    aria-current={p === page ? "page" : undefined}
                    onClick={() => set({ page: p })}
                    className={cn(
                      "size-8 rounded-control font-bold",
                      p === page ? "bg-cta-solid text-on-primary" : "hover:bg-tint",
                    )}
                  >
                    {fmt(p)}
                  </button>
                ) : p === page + 2 || p === page - 2 ? (
                  <span key={p}>&hellip;</span>
                ) : null,
              )}
              <Btn
                small
                tone="quiet"
                icon={IconChevronLeft}
                aria-label={a.next}
                disabled={page === pages}
                onClick={() => set({ page: page + 1 })}
              />
            </div>
            <label className="flex items-center gap-2">
              {a.pageSize}
              <Select
                label={a.pageSize}
                options={sizes.map((n) => option(String(n), fmt(n)))}
                value={size}
                onChange={(e) => set({ size: e.target.value, page: null })}
              />
            </label>
          </div>
        )}
      </Panel>
      {record && (
        <Overlay
          title={template(a.detailsOf, { name: titleOf(record) })}
          close={close}
          size={wide ? "wide" : "drawer"}
          footer={
            <>
              {actions?.(record).map((op) => (
                <Btn key={op.label} small tone={op.danger ? "danger" : "plain"} icon={op.icon} onClick={op.run}>
                  {op.label}
                </Btn>
              ))}
              <Btn small className="ms-auto" tone="quiet" onClick={close}>
                {a.close}
              </Btn>
            </>
          }
        >
          {detail?.(record) ?? (
            <Info items={columns.map((col) => [col.label, col.render?.(record) ?? display(col.value(record))])} />
          )}
          <AdminToast />
        </Overlay>
      )}
    </>
  );
}
