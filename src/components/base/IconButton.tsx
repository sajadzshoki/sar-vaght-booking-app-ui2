import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/utils/cn";

type Variant = "plain" | "scrim";
type Size = "sm" | "md";

// `sm` is visually 36px; the ::after extends the touch target to 44px.
const sizeClass: Record<Size, string> = {
  sm: "size-9 after:absolute after:-inset-1",
  md: "size-11",
};

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Accessible name; icon-only buttons always need one. */
  label: string;
  /** `scrim` sits over photos: a dark translucent circle with a white icon. */
  variant?: Variant;
  size?: Size;
  /** Small unread dot. */
  dot?: boolean;
  /** `scrim` only: the button now sits on a glass bar instead of a photo, so the circle fades out. */
  onSurface?: boolean;
}

export function IconButton({
  label,
  variant = "plain",
  size = "md",
  dot = false,
  onSurface = false,
  className,
  children,
  ...rest
}: IconButtonProps) {
  const overPhoto = variant === "scrim" && !onSurface;

  return (
    <button
      type="button"
      aria-label={label}
      className={cn(
        "pressable relative inline-flex shrink-0 items-center justify-center rounded-full",
        overPhoto ? "text-on-primary" : "text-text",
        sizeClass[size],
        className,
      )}
      {...rest}
    >
      {variant === "scrim" && (
        <span
          aria-hidden="true"
          className={cn("absolute inset-0 rounded-full bg-scrim transition-motion", onSurface && "opacity-0")}
        />
      )}
      <span className="relative grid place-items-center">{children}</span>
      {dot && <span className="absolute start-2.5 top-2 size-2.5 rounded-full bg-danger ring-2 ring-bg" />}
    </button>
  );
}
