import { IconChevronDown } from "@tabler/icons-react";
import type { SelectHTMLAttributes } from "react";
import { cn } from "@/utils/cn";

export function SelectField({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div
      className={cn(
        "relative flex min-h-12 items-center rounded-md border border-border bg-gradient-card shadow-card focus-within:border-primary",
        className,
      )}
    >
      <select
        className="min-w-0 flex-1 appearance-none bg-transparent pe-9 ps-3.5 text-body text-text outline-none"
        {...rest}
      >
        {children}
      </select>
      <IconChevronDown className="icon-sm pointer-events-none absolute end-3 text-text-muted" aria-hidden="true" />
    </div>
  );
}
