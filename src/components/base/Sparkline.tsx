import { useId } from "react";
import { smoothPath, toPoints } from "@/lib/chart";

// SVG user units (the drawing scales with its container).
const WIDTH = 120;
const HEIGHT = 64;
const PADDING = 7;

interface SparklineProps {
  series: number[];
  label: string;
  className?: string;
}

/**
 * Smooth line with a soft area fill. Time runs left → right in both directions of text.
 * On a screen's first visit the line draws once, then the area and dots fade in.
 */
export function Sparkline({ series, label, className }: SparklineProps) {
  const gradientId = `chart-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const points = toPoints(series, WIDTH, HEIGHT, PADDING);
  if (points.length < 2) return null;

  const line = smoothPath(points);
  const first = points[0];
  const last = points[points.length - 1];
  const area = `${line} L${last.x},${HEIGHT} L${first.x},${HEIGHT} Z`;
  const dots = [points[points.length - 3], last].filter((point) => point !== undefined);

  return (
    <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={label} className={className}>
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className="stop-chart-area" />
          <stop offset="1" className="stop-chart-area" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${gradientId})`} className="chart-reveal" />
      <path
        d={line}
        pathLength={1}
        fill="none"
        className="chart-line stroke-primary"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      {dots.map((dot) => (
        <circle
          key={dot.x}
          cx={dot.x}
          cy={dot.y}
          r="3"
          className="chart-reveal fill-surface-top stroke-primary"
          strokeWidth="2"
        />
      ))}
    </svg>
  );
}
