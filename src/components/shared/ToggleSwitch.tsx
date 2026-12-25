import { cn } from "@/utils/cn";

interface ToggleSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
}

export function ToggleSwitch({ checked, onChange, label }: ToggleSwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        "pressable relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border border-border p-0.5 after:absolute after:-inset-2",
        checked ? "bg-primary" : "bg-surface-2",
      )}
    >
      <span
        className={cn(
          "size-5.5 rounded-full bg-on-primary shadow-card transition-motion",
          checked ? "-translate-x-5" : "translate-x-0",
        )}
      />
    </button>
  );
}
