import { IconStarFilled } from "@tabler/icons-react";
import type { ReactNode } from "react";
import { cn } from "@/utils/cn";

interface RatingProps {
  children: ReactNode;
  className?: string;
}

/** Star + rating text, e.g. «۴٫۹ (۳۸۶ نظر)». */
export function Rating({ children, className }: RatingProps) {
  return (
    <span className={cn("inline-flex items-center gap-1 text-small font-bold text-text", className)}>
      <IconStarFilled className="icon-sm text-rating" aria-hidden="true" />
      <span>{children}</span>
    </span>
  );
}
