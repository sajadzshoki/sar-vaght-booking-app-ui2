/**
 * Shared SVG defs, rendered once in App:
 * - gradients for the filled category / quick-access icons (`icon-gradient`, `icon-gradient-health`)
 * - the curved photo edge used on the management business card (`clip-curve`)
 */
export function IconGradients() {
  return (
    <svg aria-hidden="true" focusable="false" className="pointer-events-none absolute size-0">
      <defs>
        <linearGradient id="icon-gradient-violet" gradientUnits="userSpaceOnUse" x1="4" y1="2" x2="20" y2="22">
          <stop offset="0" className="stop-icon-from" />
          <stop offset="1" className="stop-icon-to" />
        </linearGradient>
        <linearGradient id="icon-gradient-health" gradientUnits="userSpaceOnUse" x1="4" y1="2" x2="20" y2="22">
          <stop offset="0" className="stop-icon-health-from" />
          <stop offset="1" className="stop-icon-health-to" />
        </linearGradient>
        <clipPath id="clip-curve" clipPathUnits="objectBoundingBox">
          <path d="M0 0H0.9C0.68 0.26 1.04 0.58 0.82 1H0Z" />
        </clipPath>
      </defs>
    </svg>
  );
}
