import {
  IconChevronDown,
  IconChevronLeft,
  IconHome,
  IconSearch,
  IconX,
  IconCheck,
  IconCircleCheck,
  IconAlertCircle,
  IconInbox,
  IconArrowLeft,
  type Icon,
} from "@tabler/icons-react";
import {
  useEffect,
  useId,
  useRef,
  type ReactNode,
  type ButtonHTMLAttributes,
  type SelectHTMLAttributes,
} from "react";
import { cn } from "@/utils/cn";
import { t } from "@/i18n";
import { Photo } from "@/components/base/Photo";
import { mediaUrl } from "@/lib/media";
import { setListSimMode, useListSimMode } from "@/services/store";
import { a, type Option } from "./format";
import { adminUrl, useRoute } from "./route";

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  icon?: Icon;
  tone?: "solid" | "plain" | "quiet" | "danger" | "link";
  small?: boolean;
};

export function Btn({ tone = "plain", icon: Glyph, small, className, children, ...props }: BtnProps) {
  return (
    <button
      type="button"
      className={cn(
        "pressable inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-control border font-semibold",
        small ? "min-h-9 text-small" : "min-h-10 text-data",
        children ? (small ? "px-3" : "px-4") : small ? "size-9" : "size-10",
        {
          solid: "border-cta-solid bg-cta-solid text-on-primary hover:opacity-90",
          plain: "border-line bg-paper text-text hover:bg-tint",
          quiet: "border-transparent text-text-muted hover:bg-tint hover:text-primary",
          danger: "border-transparent bg-danger-bg text-danger hover:opacity-85",
          link: "border-transparent text-primary hover:bg-tint",
        }[tone],
        className,
      )}
      {...props}
    >
      {Glyph && <Glyph className={small || children ? "icon-sm" : "icon-md"} aria-hidden />}
      {children}
    </button>
  );
}

export function Panel({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={cn("min-w-0 rounded-md border border-line bg-paper", className)}>{children}</section>;
}

export function Page({ title, children, action }: { title?: string; children: ReactNode; action?: ReactNode }) {
  const { area } = useRoute();
  return (
    <div className="flex min-w-0 flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-1.5 text-small text-quiet">
            <a href={adminUrl("overview")} className="inline-flex items-center gap-1.5 hover:text-primary">
              <IconHome className="icon-sm" />
              {a.panel}
            </a>
            <IconChevronLeft className="size-3.5" />
            {a.nav[area]}
          </div>
          <h1 className="text-hero">{title ?? a.nav[area]}</h1>
        </div>
        {action && <div className="flex flex-wrap items-center gap-2.5">{action}</div>}
      </div>
      {children}
    </div>
  );
}

export function Heading({
  title,
  children,
  onMore,
}: {
  title: string;
  children?: ReactNode;
  onMore?: () => void;
}) {
  return (
    <div className="flex min-h-10 flex-wrap items-center justify-between gap-2">
      <h2 className="text-section">{title}</h2>
      {children}
      {onMore && (
        <button
          className="pressable flex min-h-9 items-center gap-1.5 text-small font-bold text-primary"
          onClick={onMore}
        >
          {a.viewAll}
          <IconArrowLeft className="icon-sm" />
        </button>
      )}
    </div>
  );
}

export type Tone = "primary" | "green" | "blue" | "orange" | "red" | "muted";
export const tones: Record<Tone, string> = {
  green: "text-success bg-success-bg/70",
  blue: "text-info bg-info-bg/75",
  red: "text-danger bg-danger-bg/70",
  primary: "text-primary bg-tint",
  muted: "text-text-muted bg-line/50",
  orange: "text-accent bg-accent/10",
};
export function Badge({
  tone = "primary",
  dot = true,
  children,
}: {
  tone?: Tone;
  dot?: boolean;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-small font-semibold",
        tone === "orange" ? "bg-accent/10 text-warn-ink" : tones[tone],
      )}
    >
      {dot && <span className="size-1.5 shrink-0 rounded-full bg-current" />}
      {children}
    </span>
  );
}
export function ActiveBadge({ active = true }: { active?: boolean }) {
  return <Badge tone={active ? "green" : "muted"}>{active ? a.enabled : a.disabled}</Badge>;
}

export function Identity({
  name,
  sub,
  photo,
  icon: Glyph,
  square,
  verified,
}: {
  name: string;
  sub?: ReactNode;
  photo?: string;
  icon?: Icon;
  square?: boolean;
  verified?: boolean;
}) {
  const shape = square ? "rounded-control" : "rounded-full";
  return (
    <span className="inline-flex items-center gap-2.5 align-middle text-start">
      {photo ? (
        <Photo src={mediaUrl(photo)} className={cn("size-9 shrink-0", shape)} />
      ) : (
        <span className={cn("grid size-9 shrink-0 place-items-center bg-tint font-bold text-primary", shape)}>
          {Glyph ? <Glyph className="icon-md" /> : name.charAt(0)}
        </span>
      )}
      <span className="min-w-0">
        <span className="flex items-center gap-1 font-semibold text-text">
          {name}
          {verified && <IconCircleCheck aria-label={t("common.verified")} className="icon-sm text-primary" />}
        </span>
        {sub && <span className="block text-small font-normal text-quiet">{sub}</span>}
      </span>
    </span>
  );
}

export function Info({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="divide-y divide-line rounded-sm border border-line bg-paper px-4 text-data">
      {items.map(([key, value], i) => (
        <div key={`${key}-${i}`} className="flex flex-wrap items-start justify-between gap-x-5 gap-y-1 py-3">
          <dt className="text-quiet">{key}</dt>
          <dd className="max-w-full whitespace-pre-wrap text-end font-semibold wrap-anywhere">
            {value || value === 0 ? value : a.none}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function AdminTabs({
  items,
  active,
  onChange,
}: {
  items: Option[];
  active: string;
  onChange: (id: string) => void;
}) {
  return (
    <div role="tablist" className="flex flex-wrap gap-x-5 border-b border-line px-1">
      {items.map((item) => (
        <button
          type="button"
          key={item.id}
          role="tab"
          aria-selected={active === item.id}
          onClick={() => onChange(item.id)}
          className={cn(
            "pressable min-h-11 whitespace-nowrap border-b-2 text-data font-semibold",
            active === item.id
              ? "border-primary text-primary"
              : "border-transparent text-text-muted hover:text-primary",
          )}
        >
          {item.name}
        </button>
      ))}
    </div>
  );
}

export const inputClass =
  "min-h-11 min-w-0 w-full rounded-control border border-line bg-paper px-3 py-2 text-data text-text outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 aria-invalid:border-danger";

export function Select({
  options,
  label,
  placeholder,
  className,
  ...rest
}: SelectHTMLAttributes<HTMLSelectElement> & { options: Option[]; label: string; placeholder?: string }) {
  return (
    <div className={cn("relative flex min-w-0 items-center", className)}>
      <select aria-label={label} className={cn(inputClass, "cursor-pointer appearance-none pe-9")} {...rest}>
        {placeholder && <option value="">{placeholder}</option>}
        {options.map(({ id, name }) => (
          <option value={id} key={id}>
            {name}
          </option>
        ))}
      </select>
      <IconChevronDown className="icon-sm pointer-events-none absolute end-3 text-quiet" />
    </div>
  );
}

export function Find({
  value,
  placeholder = a.search,
  onChange,
}: {
  value: string;
  placeholder?: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex min-h-11 min-w-44 flex-1 items-center gap-2 rounded-control border border-line bg-paper px-3 focus-within:border-primary sm:max-w-80">
      <IconSearch className="icon-md text-quiet" />
      <input
        type="text"
        aria-label={placeholder}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="min-w-0 flex-1 bg-transparent text-data outline-none"
      />
      {value && (
        <button type="button" onClick={() => onChange("")} aria-label={a.close} className="text-quiet">
          <IconX className="icon-sm" />
        </button>
      )}
    </div>
  );
}

export function Switch({
  value,
  onChange,
  label,
}: {
  value: boolean;
  onChange: (value: boolean) => void;
  label: string;
}) {
  return (
    <button
      className={cn(
        "pressable relative flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 after:absolute after:-inset-y-2 after:inset-x-0",
        value ? "bg-cta-solid" : "bg-quiet/45",
      )}
      type="button"
      role="switch"
      aria-checked={value}
      aria-label={label}
      onClick={() => onChange(!value)}
    >
      <span
        className={cn(
          "grid size-5 place-items-center rounded-full bg-on-primary text-primary transition-motion",
          value && "-translate-x-5",
        )}
      >
        {value && <IconCheck className="size-3.5" />}
      </span>
    </button>
  );
}

export function DataState({
  children,
  empty,
  message = a.empty,
  onClear,
}: {
  children: ReactNode;
  empty?: boolean;
  message?: string;
  onClear?: () => void;
}) {
  const mode = useListSimMode();
  if (mode === "loading")
    return (
      <div role="status" aria-label={t("states.loading")} className="flex flex-col gap-4 p-6">
        {[0, 1, 2].map((i) => (
          <span className={cn("block h-6 rounded-key bg-line/65", i === 1 ? "w-5/6" : "w-full")} key={i} />
        ))}
      </div>
    );
  const failed = mode === "error";
  if (!failed && !empty) return <>{children}</>;
  const Glyph = failed ? IconAlertCircle : IconInbox;
  return (
    <div
      role={failed ? "alert" : "status"}
      className="flex flex-col items-center gap-3 px-4 py-10 text-center text-data text-text-muted"
    >
      <Glyph className={cn("icon-xl", failed && "text-danger")} />
      {failed ? t("states.errorTitle") : message}
      {failed ? (
        <Btn onClick={() => setListSimMode("normal")}>{t("common.retry")}</Btn>
      ) : (
        onClear && <Btn onClick={onClear}>{a.clearFilters}</Btn>
      )}
    </div>
  );
}

// Native dialogs trap focus, handle Escape, and restore focus to the invoking control.
export function Overlay({
  title,
  children,
  footer,
  close,
  size = "drawer",
}: {
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  close: () => void;
  size?: "drawer" | "wide" | "confirm" | "search" | "menu";
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const node = ref.current!;
    node.showModal();
    return () => node.close();
  }, []);
  const center = size === "confirm" || size === "search";
  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onClick={(event) => {
        if (event.target === ref.current) close();
      }}
      className={cn(
        "admin-dialog animate-screen overflow-hidden bg-paper text-text",
        center ? "m-auto rounded-md" : "tray h-dvh",
        size === "wide" ? "w-record" : size === "menu" ? "w-72" : size === "confirm" ? "w-app" : "w-drawer",
      )}
    >
      <div className={cn("flex max-h-dvh flex-col", !center && "h-full")}>
        <header className="flex shrink-0 items-center justify-between gap-2 border-b border-line px-5 py-3">
          <h2 id={id} className="text-section wrap-anywhere">
            {title}
          </h2>
          <Btn aria-label={a.close} icon={IconX} tone="quiet" onClick={close} />
        </header>
        <div className="admin-content flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto overscroll-contain p-5">
          {children}
        </div>
        {footer && (
          <footer className="flex shrink-0 flex-wrap items-center gap-2 border-t border-line p-4">{footer}</footer>
        )}
      </div>
    </dialog>
  );
}
