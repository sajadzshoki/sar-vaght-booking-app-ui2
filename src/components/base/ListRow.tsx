import type { ReactNode } from "react";

interface ListRowProps {
  leading: ReactNode;
  title: string;
  subtitle: ReactNode;
  trailing?: ReactNode;
}

/** Leading media, title + subtitle, trailing slot. Radius lg with 8px padding nests a radius-sm thumb. */
export function ListRow({ leading, title, subtitle, trailing }: ListRowProps) {
  return (
    <div className="flex items-center gap-2 rounded-lg border border-border bg-gradient-card p-2 shadow-card">
      {leading}
      <div className="min-w-0 flex-1 ps-1">
        <p className="truncate text-body font-bold text-text">{title}</p>
        <p className="flex items-center gap-1 truncate text-small text-text-muted">{subtitle}</p>
      </div>
      {trailing}
    </div>
  );
}
