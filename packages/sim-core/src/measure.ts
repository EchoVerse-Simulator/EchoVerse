/** Caliper maths in IMAGE millimetres: a point is [u, d] = [lateral offset from the probe centre-line, depth below the probe face]. */
export type Pt = [number, number];
export type Tool = 'distance' | 'ellipse';
export type MeasureUnit = 'mm' | 'cm' | 'mm2' | 'cm2';

export const TOOLS: Tool[] = ['distance', 'ellipse'];
export const TOOL_POINTS: Record<Tool, number> = { distance: 2, ellipse: 3 };
export const TOOL_LABEL: Record<Tool, string> = { distance: 'Distance', ellipse: 'Ellipse (area)' };
export const TOOL_UNITS: Record<Tool, MeasureUnit[]> = { distance: ['mm', 'cm'], ellipse: ['mm2', 'cm2'] };

export class MeasureError extends Error {}

export const distanceMm = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);

export interface EllipseResult { majorMm: number; minorMm: number; areaMm2: number; circumferenceMm: number; centre: Pt; angleRad: number }
/** p1,p2 = ends of the major axis; p3 = a point on the minor axis edge (its perpendicular distance from the major axis is the semi-minor axis). */
export function ellipse(p1: Pt, p2: Pt, p3: Pt): EllipseResult {
  const major = distanceMm(p1, p2); if (major === 0) throw new MeasureError('major axis has zero length');
  const centre: Pt = [(p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2];
  const ux = (p2[0] - p1[0]) / major, uy = (p2[1] - p1[1]) / major;
  const b = Math.abs((p3[0] - centre[0]) * -uy + (p3[1] - centre[1]) * ux);          // perpendicular distance to the major axis line
  const a = major / 2;
  const h = ((a - b) / (a + b)) ** 2;
  const circumference = Math.PI * (a + b) * (1 + (3 * h) / (10 + Math.sqrt(4 - 3 * h))); // Ramanujan II
  return { majorMm: major, minorMm: 2 * b, areaMm2: Math.PI * a * b, circumferenceMm: circumference, centre, angleRad: Math.atan2(uy, ux) };
}

export const pointsOk = (tool: Tool, pts: Pt[]) =>
  pts.length === TOOL_POINTS[tool] && pts.every(p => p.length === 2 && Number.isFinite(p[0]) && Number.isFinite(p[1]));

/** The measured quantity in mm (distance) or mm^2 (ellipse area). */
export function baseValue(tool: Tool, pts: Pt[]): number {
  if (!pointsOk(tool, pts)) throw new MeasureError(`${tool} needs ${TOOL_POINTS[tool]} valid points`);
  return tool === 'distance' ? distanceMm(pts[0]!, pts[1]!) : ellipse(pts[0]!, pts[1]!, pts[2]!).areaMm2;
}
export function measure(tool: Tool, pts: Pt[], unit: MeasureUnit): number {
  if (!TOOL_UNITS[tool].includes(unit)) throw new MeasureError(`unit ${unit} is not valid for ${tool}`);
  const v = baseValue(tool, pts);
  return unit === 'cm' ? v / 10 : unit === 'cm2' ? v / 100 : v;
}
export const round2 = (p: Pt): Pt => [Math.round(p[0] * 100) / 100, Math.round(p[1] * 100) / 100];
