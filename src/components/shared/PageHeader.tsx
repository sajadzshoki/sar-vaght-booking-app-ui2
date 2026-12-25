import { IconArrowRight } from "@tabler/icons-react";
import type { ReactNode } from "react";
import { t } from "@/i18n";
import { IconButton } from "@/components/base/IconButton";
import { StickyHeader } from "./StickyHeader";

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  trailing?: ReactNode;
}

/** Standard page header: sticky, transparent at rest, glass once content scrolls under it. */
export function PageHeader({ title, subtitle, onBack, trailing }: PageHeaderProps) {
  return (
    <StickyHeader className="-mx-4 flex items-center gap-2 px-4">
      {onBack && (
        <IconButton label={t("common.back")} onClick={onBack} className="-ms-2.5">
          <IconArrowRight className="icon-lg" aria-hidden="true" />
        </IconButton>
      )}
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-title text-text">{title}</h1>
        {subtitle && <p className="truncate text-small text-text-muted">{subtitle}</p>}
      </div>
      {trailing && <div className="flex shrink-0 items-center gap-1">{trailing}</div>}
    </StickyHeader>
  );
}
