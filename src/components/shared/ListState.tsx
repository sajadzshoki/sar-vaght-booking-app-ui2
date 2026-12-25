import { IconAlertCircle, IconInbox, type Icon } from "@tabler/icons-react";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/base/Button";
import { Card } from "@/components/base/Card";
import { t } from "@/i18n";
import { setListSimMode, useListSimMode } from "@/services/store";

interface ListStateProps {
  /** Data loading flag (OR forced via DevPanel list simulation). */
  loading?: boolean;
  /** Data error flag (OR forced via DevPanel list simulation). */
  error?: boolean;
  /** Empty condition when loaded without error. */
  isEmpty: boolean;
  /** Skeleton style matching the list shape. */
  skeleton?: "cards" | "rows" | "grid";
  emptyIcon?: Icon;
  emptyTitle?: string;
  emptySubtitle?: string;
  emptyActionLabel?: string;
  onEmptyAction?: () => void;
  onRetry?: () => void;
  children: ReactNode;
}

/** Consistent loading, error, and empty states for every list across all roles. */
export function ListState({
  loading = false,
  error = false,
  isEmpty,
  skeleton = "rows",
  emptyIcon: EmptyIcon = IconInbox,
  emptyTitle,
  emptySubtitle,
  emptyActionLabel,
  onEmptyAction,
  onRetry,
  children,
}: ListStateProps) {
  const simMode = useListSimMode();
  const [retrying, setRetrying] = useState(false);
  const showLoading = loading || retrying || simMode === "loading";
  const showError = !showLoading && (error || simMode === "error");

  const handleRetry = () => {
    setRetrying(true);
    window.setTimeout(() => {
      setRetrying(false);
      if (simMode === "error") setListSimMode("normal");
      onRetry?.();
    }, 220);
  };

  if (showLoading) {
    if (skeleton === "grid") {
      return (
        <div role="status" aria-label={t("states.loading")} className="grid grid-cols-2 gap-3">
          {[0, 1].map((idx) => (
            <Card key={idx} className="overflow-hidden">
              <div className="aspect-3/2 w-full bg-surface-2" />
              <div className="flex flex-col gap-2 p-3">
                <span className="block h-4 w-3/4 rounded-full bg-surface-2" />
                <span className="block h-3 w-1/2 rounded-full bg-surface-2" />
              </div>
            </Card>
          ))}
        </div>
      );
    }
    if (skeleton === "cards") {
      return (
        <div role="status" aria-label={t("states.loading")} className="flex flex-col gap-3">
          {[0, 1].map((idx) => (
            <Card key={idx} className="flex flex-col gap-2 p-4">
              <span className="block h-4 w-1/2 rounded-full bg-surface-2" />
              <span className="block h-3 w-5/6 rounded-full bg-surface-2" />
              <span className="block h-3 w-2/3 rounded-full bg-surface-2" />
            </Card>
          ))}
        </div>
      );
    }
    return (
      <div role="status" aria-label={t("states.loading")} className="flex flex-col gap-2">
        {[0, 1, 2].map((idx) => (
          <Card key={idx} className="flex items-center gap-3 p-2">
            <span className="size-12 shrink-0 rounded-sm bg-surface-2" />
            <div className="flex flex-1 flex-col gap-1.5">
              <span className="block h-3.5 w-1/2 rounded-full bg-surface-2" />
              <span className="block h-3 w-1/3 rounded-full bg-surface-2" />
            </div>
            <span className="h-7 w-20 rounded-full bg-surface-2" />
          </Card>
        ))}
      </div>
    );
  }

  if (showError) {
    return (
      <Card className="flex flex-col items-center gap-2 p-5 text-center">
        <span className="flex size-12 items-center justify-center rounded-full bg-danger-bg text-danger">
          <IconAlertCircle className="icon-lg" aria-hidden="true" />
        </span>
        <h3 className="text-section text-text">{t("states.errorTitle")}</h3>
        <p className="text-pretty text-small text-text-muted">{t("states.errorSubtitle")}</p>
        <Button variant="soft" size="sm" onClick={handleRetry} className="mt-1">
          {t("common.retry")}
        </Button>
      </Card>
    );
  }

  if (isEmpty) {
    return (
      <Card className="flex flex-col items-center gap-2 p-5 text-center">
        <span className="flex size-12 items-center justify-center rounded-full bg-surface-2 text-primary">
          <EmptyIcon className="icon-lg" aria-hidden="true" />
        </span>
        <h3 className="text-section text-text">{emptyTitle ?? t("states.emptyTitle")}</h3>
        <p className="text-pretty text-small text-text-muted">{emptySubtitle ?? t("states.emptySubtitle")}</p>
        {emptyActionLabel && onEmptyAction && (
          <Button variant="soft" size="sm" onClick={onEmptyAction} className="mt-1">
            {emptyActionLabel}
          </Button>
        )}
      </Card>
    );
  }

  return <>{children}</>;
}
