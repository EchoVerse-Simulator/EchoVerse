export type Unit = 'mm' | 'cm' | 'm' | 'mm2' | 'cm2' | 'ml' | 'deg' | 'ratio';
const LENGTH: Record<string, number> = { mm: 1, cm: 10, m: 1000 };
const AREA: Record<string, number> = { mm2: 1, cm2: 100 };

export class UnitError extends Error {}

/** Convert between compatible units (length with length, area with area). Throws on anything else rather than guessing. */
export function convert(value: number, from: Unit, to: Unit): number {
  if (from === to) return value;
  if (from in LENGTH && to in LENGTH) return (value * LENGTH[from]!) / LENGTH[to]!;
  if (from in AREA && to in AREA) return (value * AREA[from]!) / AREA[to]!;
  throw new UnitError(`Cannot convert ${from} to ${to}`);
}
export const isCompatible = (a: Unit, b: Unit) => a === b || (a in LENGTH && b in LENGTH) || (a in AREA && b in AREA);
