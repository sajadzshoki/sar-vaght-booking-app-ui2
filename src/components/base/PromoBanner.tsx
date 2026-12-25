import { IconSparkles } from "@tabler/icons-react";
import type { ReactNode } from "react";
import { cn } from "@/utils/cn";

interface PromoBannerProps {
  title: string;
  subtitle: string;
  action: ReactNode;
  /** `stack`: title, subtitle, action stacked beside a cut-out photo. `inline`: text and action in one row. */
  layout?: "stack" | "inline";
  /** Orange title — for discounts only. */
  accentTitle?: boolean;
  icon?: ReactNode;
  /** Transparent cut-out, anchored to the bottom end corner (stack layout). It has no edges to blend. */
  imageUrl?: string;
}

const highlight = "pointer-events-none absolute -z-10 size-32 rounded-full bg-on-primary/10";

/**
 * Decoration is static and limited: a soft highlight in the top corner, plus
 * a spark of orange and one sparkle (stack) or a second highlight (inline).
 */
export function PromoBanner({
  title,
  subtitle,
  action,
  layout = "stack",
  accentTitle = false,
  icon,
  imageUrl,
}: PromoBannerProps) {
  return (
    <section className="relative isolate overflow-hidden rounded-lg bg-gradient-promo text-on-primary shadow-card">
      <span aria-hidden="true" className={cn(highlight, "-start-8 -top-14")} />
      {layout === "stack" ? (
        <>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-8 -end-6 -z-10 size-28 rounded-full bg-gradient-orb"
          />
          {imageUrl && (
            <img src={imageUrl} alt="" className="pointer-events-none absolute bottom-0 end-3 h-11/12 w-auto" />
          )}
          <IconSparkles
            aria-hidden="true"
            className="icon-md pointer-events-none absolute end-1/3 top-3 text-accent-bright"
          />
          <div className="relative flex w-3/5 flex-col items-start p-4">
            <h2 className={cn("text-title", accentTitle && "text-accent-bright")}>{title}</h2>
            <p className="text-small">{subtitle}</p>
            <div className="mt-2">{action}</div>
          </div>
        </>
      ) : (
        <>
          <span aria-hidden="true" className={cn(highlight, "-bottom-16 -end-8")} />
          <div className="relative flex items-center gap-3 p-4">
            <div className="flex min-w-0 flex-1 items-start gap-2">
              {icon}
              <div className="min-w-0">
                <h2 className="text-section">{title}</h2>
                <p className="text-balance text-small">{subtitle}</p>
              </div>
            </div>
            <div className="shrink-0">{action}</div>
          </div>
        </>
      )}
    </section>
  );
}
