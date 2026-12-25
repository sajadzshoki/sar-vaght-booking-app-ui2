import { IconArrowLeft, type Icon } from "@tabler/icons-react";

interface SectionHeaderProps {
  title: string;
  icon?: Icon;
  /** Label of the trailing link, e.g. «مشاهده همه». */
  actionLabel?: string;
  onAction?: () => void;
}

/**
 * The row is exactly as tall as its title, so the gaps above and below stay on the rhythm.
 * The link keeps a 44px touch target through its ::after.
 */
export function SectionHeader({ title, icon: TitleIcon, actionLabel, onAction }: SectionHeaderProps) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 className="flex items-center gap-2 text-section text-text">
        {TitleIcon && <TitleIcon className="icon-md text-primary" aria-hidden="true" />}
        {title}
      </h2>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="pressable relative inline-flex items-center gap-1 text-small font-bold text-primary after:absolute after:-inset-x-2 after:-inset-y-3.5"
        >
          {actionLabel}
          <IconArrowLeft className="icon-sm" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
