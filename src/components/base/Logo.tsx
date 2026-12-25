import { t } from "@/i18n";

/** Violet calendar with an orange check, next to «سر وقت». The only custom SVG in the app. */
export function Logo() {
  return (
    <span className="inline-flex items-center gap-2">
      <svg viewBox="0 0 32 32" className="size-8" aria-hidden="true" fill="none">
        <rect x="9" y="2" width="3.5" height="7" rx="1.75" className="fill-primary-strong" />
        <rect x="17.5" y="2" width="3.5" height="7" rx="1.75" className="fill-primary-strong" />
        <rect x="3.6" y="6.6" width="22.8" height="21.8" rx="6.5" className="stroke-primary" strokeWidth="3.2" />
        <path d="M5 12.6h20" className="stroke-primary" strokeWidth="3.2" />
        <path
          d="M10.5 19.5l4.5 4.5L28.5 9"
          className="stroke-bg"
          strokeWidth="7.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M10.5 19.5l4.5 4.5L28.5 9"
          className="stroke-accent"
          strokeWidth="3.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className="text-title text-text">{t("app.name")}</span>
    </span>
  );
}
