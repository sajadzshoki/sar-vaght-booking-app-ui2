import type { TextareaHTMLAttributes } from "react";
import { cn } from "@/utils/cn";

export function TextArea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        "w-full rounded-md border border-border bg-gradient-card px-3.5 py-2.5 text-body text-text shadow-card outline-none placeholder:text-text-muted focus:border-primary",
        className,
      )}
      {...rest}
    />
  );
}
