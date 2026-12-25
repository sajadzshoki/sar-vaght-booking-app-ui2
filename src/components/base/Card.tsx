import type { HTMLAttributes } from "react";
import { cn } from "@/utils/cn";

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  radius?: "md" | "lg";
}

/** The standard surface: soft gradient, 1px border, card shadow. */
export function Card({ radius = "lg", className, ...rest }: CardProps) {
  return (
    <div
      className={cn(
        "border border-border bg-gradient-card shadow-card",
        radius === "md" ? "rounded-md" : "rounded-lg",
        className,
      )}
      {...rest}
    />
  );
}
