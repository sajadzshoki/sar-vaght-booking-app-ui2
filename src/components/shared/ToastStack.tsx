import { IconBell, IconCheck, IconX } from "@tabler/icons-react";
import { dismissToast, useToasts } from "@/services/store";
import { cn } from "@/utils/cn";

/** Floating push/feedback toast banner at top of screen (uses shadow-float, zero extra blur). */
export function ToastStack() {
  const toasts = useToasts();
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-0 z-50 mx-auto flex w-full max-w-app flex-col gap-2 px-4 pt-safe"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="animate-screen pointer-events-auto flex items-start gap-2.5 rounded-lg border border-border bg-gradient-card p-3 shadow-float"
        >
          <span
            className={cn(
              "flex size-8 shrink-0 items-center justify-center rounded-full",
              toast.tone === "success"
                ? "bg-success-bg text-success"
                : toast.tone === "danger"
                  ? "bg-danger-bg text-danger"
                  : "bg-surface-2 text-primary",
            )}
          >
            {toast.tone === "success" ? (
              <IconCheck className="icon-sm" aria-hidden="true" />
            ) : (
              <IconBell className="icon-sm" aria-hidden="true" />
            )}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-body font-bold text-text">{toast.title}</p>
            {toast.body && <p className="text-pretty text-small text-text-muted">{toast.body}</p>}
          </div>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            className="pressable relative flex size-7 items-center justify-center rounded-full text-text-muted after:absolute after:-inset-2"
          >
            <IconX className="icon-sm" aria-hidden="true" />
          </button>
        </div>
      ))}
    </div>
  );
}
