import type { ReactNode } from "react";

interface FormFieldProps {
  label: string;
  htmlFor?: string;
  error?: string;
  hint?: string;
  children: ReactNode;
}

export function FormField({ label, htmlFor, error, hint, children }: FormFieldProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-small font-bold text-text">
        {label}
      </label>
      {children}
      {error ? (
        <p className="text-small text-danger">{error}</p>
      ) : (
        hint && <p className="text-small text-text-muted">{hint}</p>
      )}
    </div>
  );
}
