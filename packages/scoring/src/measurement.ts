import type { MeasurementTask, ToleranceCurve } from '@usim/case-schema';
import { convert, isCompatible, type Unit } from './units';
import { fb, type Feedback } from './feedback';

export interface MeasurementSubmission {
  taskId: string; value: number; unit: Unit;
  method: MeasurementTask['method'];
  caliperPoints?: [number, number][]; // image-space mm
  enteredManually?: boolean;
}
export interface MeasurementScore {
  taskId: string; earned: number; possible: 1;
  parts: { method: number; unit: number; placement: number; numeric: number };
  absoluteError: number | null; percentError: number | null; feedback: Feedback[];
}

/** 1 inside fullBand, linear to 0 at zeroBand, 0 beyond. */
export function toleranceScore(error: number, t: ToleranceCurve): number {
  const e = Math.abs(error);
  if (e <= t.fullBand) return 1;
  if (e >= t.zeroBand) return 0;
  return 1 - (e - t.fullBand) / (t.zeroBand - t.fullBand);
}

/** Distance from value to accepted interval (0 if inside); for point targets the distance to the point. */
export function distanceToReference(value: number, ref: MeasurementTask['reference']): number {
  if ('value' in ref) return value - ref.value;
  if (value < ref.low) return value - ref.low;
  if (value > ref.high) return value - ref.high;
  return 0;
}

// Part weights inside one measurement (sum to 1).
const W = { method: 0.2, unit: 0.1, placement: 0.3, numeric: 0.4 };

export function scoreMeasurement(task: MeasurementTask, s: MeasurementSubmission): MeasurementScore {
  const feedback: Feedback[] = [];
  const tid = { taskId: task.id };
  const methodOk = s.method === task.method;
  if (!methodOk) feedback.push(fb('meas.wrongMethod', { ...tid, expected: task.method, got: s.method }));

  const unitOk = isCompatible(s.unit, task.unit as Unit);
  if (!unitOk) feedback.push(fb('meas.badUnit', { ...tid, got: s.unit, expected: task.unit }));

  // Placement: required unless the task opts out. Manual entry cannot bypass a caliper-placement task.
  let placement = 1;
  if (task.requiresCaliperPlacement) {
    if (s.enteredManually || !s.caliperPoints?.length) {
      placement = 0; feedback.push(fb('meas.needsCalipers', tid));
    } else if (task.expectedPointsMm && task.pointToleranceMm) {
      const exp = task.expectedPointsMm;
      if (s.caliperPoints.length !== exp.length) { placement = 0; feedback.push(fb('meas.wrongPoints', tid)); }
      else {
        const errs = exp.map((p, i) => Math.hypot(p[0] - s.caliperPoints![i]![0], p[1] - s.caliperPoints![i]![1]));
        const ok = errs.filter(e => e <= task.pointToleranceMm!).length;
        placement = ok / exp.length;
        if (placement < 1) feedback.push(fb('meas.endpointsOutside', tid));
      }
    }
  }

  let numeric = 0, abs: number | null = null, pct: number | null = null;
  if (unitOk) {
    const v = convert(s.value, s.unit, task.unit as Unit);
    const d = distanceToReference(v, task.reference);
    abs = Math.abs(d);
    const centre = 'value' in task.reference ? task.reference.value : (task.reference.low + task.reference.high) / 2;
    pct = centre !== 0 ? (abs / Math.abs(centre)) * 100 : null;
    numeric = toleranceScore(d, task.tolerance);
    if (numeric < 1) feedback.push(fb('meas.outOfTolerance', { ...tid, error: Number(abs.toFixed(2)), unit: task.unit }));
  }

  const parts = { method: methodOk ? 1 : 0, unit: unitOk ? 1 : 0, placement, numeric };
  const earned = W.method * parts.method + W.unit * parts.unit + W.placement * parts.placement + W.numeric * parts.numeric;
  return { taskId: task.id, earned, possible: 1, parts, absoluteError: abs, percentError: pct, feedback };
}
