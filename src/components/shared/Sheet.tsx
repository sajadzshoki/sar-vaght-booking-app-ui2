import { IconX } from "@tabler/icons-react";
import { useEffect, type ReactNode } from "react";
import { IconButton } from "@/components/base/IconButton";
import { t } from "@/i18n";
import { cn } from "@/utils/cn";

interface SheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  /** Sticky action row pinned under the scrolling body. */
  footer?: ReactNode;
  wide?: boolean;
}

/**
 * Calm modal sheet using scrim backdrop (no extra blur, keeping blur budget <= 1).
 * Mobile-first bottom sheet; centered card on wider screens.
 */
export function Sheet({ open, onClose, title, subtitle, children, footer, wide = false }: SheetProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-40 flex items-end justify-center sm:items-center sm:p-4"
    >
      <div aria-hidden="true" onClick={onClose} className="animate-screen absolute inset-0 bg-scrim" />
      <div
        className={cn(
          "animate-screen relative flex max-h-dvh w-full flex-col overflow-hidden rounded-t-xl border border-border bg-bg shadow-float sm:rounded-lg",
          wide ? "max-w-xl" : "max-w-app",
        )}
      >
        <div className="flex items-start justify-between gap-3 border-b border-border px-4 py-3.5">
          <div className="min-w-0 flex-1">
            <h2 className="text-section text-text">{title}</h2>
            {subtitle && <p className="text-small text-text-muted">{subtitle}</p>}
          </div>
          <IconButton label={t("common.close")} size="sm" onClick={onClose}>
            <IconX className="icon-md" aria-hidden="true" />
          </IconButton>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4 pt-4">{children}</div>
        {footer && (
          <div className="flex shrink-0 items-center gap-2.5 border-t border-border px-4 pb-safe pt-3.5">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
