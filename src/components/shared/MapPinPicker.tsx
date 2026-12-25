import { IconMapPinFilled } from "@tabler/icons-react";
import type { MouseEvent } from "react";
import { formatDecimal } from "@/lib/format";

interface MapPinPickerProps {
  lat: number;
  lng: number;
  onChange?: (lat: number, lng: number) => void;
  label?: string;
}

/** Calm token-based interactive map surface for choosing/previewing a location pin. */
export function MapPinPicker({ lat, lng, onChange, label }: MapPinPickerProps) {
  const handleClick = (e: MouseEvent<HTMLButtonElement>) => {
    if (!onChange) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const rx = (e.clientX - rect.left) / rect.width;
    const ry = (e.clientY - rect.top) / rect.height;
    const nextLat = Math.round((35.82 - ry * 0.22) * 1000) / 1000;
    const nextLng = Math.round((51.28 + rx * 0.28) * 1000) / 1000;
    onChange(nextLat, nextLng);
  };

  const posX = Math.min(88, Math.max(12, Math.round(((lng - 51.28) / 0.28) * 100)));
  const posY = Math.min(82, Math.max(18, Math.round(((35.82 - lat) / 0.22) * 100)));

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-gradient-card shadow-card">
      <button
        type="button"
        onClick={handleClick}
        aria-label={label ?? formatDecimal(lat)}
        disabled={!onChange}
        className="relative block h-36 w-full overflow-hidden bg-surface-2 text-start disabled:cursor-default"
      >
        <span aria-hidden="true" className="absolute inset-x-0 top-1/3 h-px bg-border" />
        <span aria-hidden="true" className="absolute inset-x-0 top-2/3 h-px bg-border" />
        <span aria-hidden="true" className="absolute inset-y-0 start-1/3 w-px bg-border" />
        <span aria-hidden="true" className="absolute inset-y-0 start-2/3 w-px bg-border" />
        <span
          aria-hidden="true"
          style={{ insetInlineStart: `${posX}%`, top: `${posY}%` }}
          className="absolute -translate-x-1/2 -translate-y-full transition-motion"
        >
          <span className="flex size-10 items-center justify-center rounded-full bg-primary text-on-primary shadow-raised">
            <IconMapPinFilled className="icon-md" aria-hidden="true" />
          </span>
        </span>
      </button>
      <div className="flex items-center justify-between px-3 py-2 text-small text-text-muted">
        <span>{label}</span>
        <span>
          {formatDecimal(lat)} / {formatDecimal(lng)}
        </span>
      </div>
    </div>
  );
}
