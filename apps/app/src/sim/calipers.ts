import { TOOL_POINTS, measure, round2, type MeasureUnit, type Pt, type Tool } from '@usim/sim-core';

/** Caliper state in IMAGE millimetres [u, d]. Pure and immutable so it is easy to test and to record. */
export interface Calipers { tool: Tool; points: Pt[] }
export const emptyCalipers = (tool: Tool): Calipers => ({ tool, points: [] });
export const isComplete = (c: Calipers) => c.points.length === TOOL_POINTS[c.tool];
export const placePoint = (c: Calipers, p: Pt): Calipers => (isComplete(c) ? c : { ...c, points: [...c.points, round2(p)] });
export const movePoint = (c: Calipers, i: number, p: Pt): Calipers => (i < 0 || i >= c.points.length ? c : { ...c, points: c.points.map((q, j) => (j === i ? round2(p) : q)) });
export const undoPoint = (c: Calipers): Calipers => ({ ...c, points: c.points.slice(0, -1) });

export function nearestHandle(c: Calipers, p: Pt, radiusMm: number): number | null {
  let best: number | null = null, bd = radiusMm;
  c.points.forEach((q, i) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d <= bd) { bd = d; best = i; } });
  return best;
}
/** null until the tool has all its points (or if the points are degenerate). */
export function currentValue(c: Calipers, unit: MeasureUnit): number | null {
  if (!isComplete(c)) return null;
  try { return measure(c.tool, c.points, unit); } catch { return null; }
}
/** Pointer position on the screen -> position in the canvas's own pixel grid (the element may be CSS-scaled). */
export function clientToPixel(rect: { left: number; top: number; width: number; height: number }, size: { width: number; height: number }, cx: number, cy: number): Pt {
  if (rect.width <= 0 || rect.height <= 0) return [cx - rect.left, cy - rect.top];
  return [((cx - rect.left) * size.width) / rect.width, ((cy - rect.top) * size.height) / rect.height];
}
