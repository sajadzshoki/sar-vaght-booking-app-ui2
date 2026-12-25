export interface Point {
  x: number;
  y: number;
}

/** Maps a numeric series onto a width × height box (SVG user units), left → right. */
export function toPoints(series: number[], width: number, height: number, padding: number): Point[] {
  const min = Math.min(...series);
  const span = Math.max(...series) - min || 1;
  const step = (width - padding * 2) / Math.max(series.length - 1, 1);
  return series.map((value, index) => ({
    x: padding + index * step,
    y: height - padding - ((value - min) / span) * (height - padding * 2),
  }));
}

const round = (value: number) => Math.round(value * 100) / 100;

/** Smooth SVG path through the points (Catmull-Rom converted to cubic Béziers). */
export function smoothPath(points: Point[]): string {
  if (points.length === 0) return "";
  let d = `M${round(points[0].x)},${round(points[0].y)}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[Math.max(i - 1, 0)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(i + 2, points.length - 1)];
    const c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 };
    const c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 };
    d += ` C${round(c1.x)},${round(c1.y)} ${round(c2.x)},${round(c2.y)} ${round(p2.x)},${round(p2.y)}`;
  }
  return d;
}
