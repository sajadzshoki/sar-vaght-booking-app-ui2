import { IconSearch, IconX } from "@tabler/icons-react";
import type { FormEvent } from "react";
import { t } from "@/i18n";

interface SearchFieldProps {
  placeholder: string;
  value?: string;
  onChange?: (value: string) => void;
  onFocus?: () => void;
  onClick?: () => void;
  onSubmit?: () => void;
  readOnly?: boolean;
  autoFocus?: boolean;
}

export function SearchField({
  placeholder,
  value,
  onChange,
  onFocus,
  onClick,
  onSubmit,
  readOnly = false,
  autoFocus = false,
}: SearchFieldProps) {
  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit?.();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex min-h-12 items-center gap-3 rounded-full border border-border bg-gradient-card px-4 shadow-card focus-within:border-primary"
    >
      <IconSearch className="icon-md text-text" aria-hidden="true" />
      <input
        type="search"
        aria-label={placeholder}
        placeholder={placeholder}
        value={value}
        readOnly={readOnly}
        autoFocus={autoFocus}
        onFocus={onFocus}
        onClick={onClick}
        onChange={(e) => onChange?.(e.target.value)}
        className="min-w-0 flex-1 bg-transparent text-body text-text outline-none placeholder:text-text-muted"
      />
      {value && onChange && (
        <button
          type="button"
          aria-label={t("common.close")}
          onClick={() => onChange("")}
          className="pressable relative inline-flex size-6 items-center justify-center rounded-full bg-surface-2 text-text-muted after:absolute after:-inset-2"
        >
          <IconX className="icon-sm" aria-hidden="true" />
        </button>
      )}
    </form>
  );
}
