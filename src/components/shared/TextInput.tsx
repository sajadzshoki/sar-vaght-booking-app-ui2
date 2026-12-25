import type { InputHTMLAttributes, ReactNode } from "react";
import { cn } from "@/utils/cn";

interface TextInputProps extends InputHTMLAttributes<HTMLInputElement> {
  leading?: ReactNode;
  trailing?: ReactNode;
}

export function TextInput({ leading, trailing, className, ...rest }: TextInputProps) {
  return (
    <div
      className={cn(
        "flex min-h-12 items-center gap-2.5 rounded-md border border-border bg-gradient-card px-3.5 shadow-card focus-within:border-primary",
        className,
      )}
    >
      {leading}
      <input
        className="min-w-0 flex-1 bg-transparent text-body text-text outline-none placeholder:text-text-muted"
        {...rest}
      />
      {trailing}
    </div>
  );
}
