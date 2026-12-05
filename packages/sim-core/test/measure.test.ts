import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { GradingManifest } from '@usim/case-schema';
import { scoreMeasurement } from '@usim/scoring';
import * as S from '../src';

const grading = GradingManifest.parse(JSON.parse(readFileSync(new URL('../../../content/demo-case-001/grading.json', import.meta.url), 'utf8')));
const task = grading.measurementTasks[0]!;
const A = S.DEMO_PHANTOM, src = new S.SyntheticPhantomSource(A);

describe('caliper maths', () => {
  it('distance is Euclidean in mm and converts to cm', () => {
    expect(S.measure('distance', [[0, 0], [3, 4]], 'mm')).toBe(5); expect(S.measure('distance', [[0, 0], [30, 40]], 'cm')).toBe(5);
  });
  it('ellipse: a circle of radius 10 gives area pi*100 and circumference 2*pi*10', () => {
    const e = S.ellipse([-10, 50], [10, 50], [0, 60]);
    expect(e.areaMm2).toBeCloseTo(Math.PI * 100, 6); expect(e.circumferenceMm).toBeCloseTo(2 * Math.PI * 10, 6); expect(e.majorMm).toBe(20); expect(e.minorMm).toBeCloseTo(20);
  });
  it('ellipse: 100 x 40 gives area pi*50*20, regardless of axis orientation or which side the third point is on', () => {
    const want = Math.PI * 50 * 20;
    expect(S.ellipse([-50, 60], [50, 60], [0, 80]).areaMm2).toBeCloseTo(want, 6);
    expect(S.ellipse([-50, 60], [50, 60], [0, 40]).areaMm2).toBeCloseTo(want, 6);
    const th = 0.7, c = Math.cos(th), s = Math.sin(th);       // rotated copy
    expect(S.ellipse([-50 * c, 60 - 50 * s], [50 * c, 60 + 50 * s], [-20 * s, 60 + 20 * c]).areaMm2).toBeCloseTo(want, 6);
  });
  it('ellipse circumference (Ramanujan) matches a numerical integral to 0.01%', () => {
    const a = 50, b = 20; let L = 0; const N = 200000; let [px, py] = [a, 0];
    for (let i = 1; i <= N; i++) { const t = (2 * Math.PI * i) / N, x = a * Math.cos(t), y = b * Math.sin(t); L += Math.hypot(x - px, y - py); px = x; py = y; }
    expect(Math.abs(S.ellipse([-a, 0], [a, 0], [0, b]).circumferenceMm - L) / L).toBeLessThan(1e-4);
  });
  it('area units: mm2 and cm2', () => {
    expect(S.measure('ellipse', [[-50, 60], [50, 60], [0, 80]], 'cm2')).toBeCloseTo((Math.PI * 1000) / 100, 6);
  });
  it('rejects wrong point counts, non-finite points, degenerate ellipses and mismatched units', () => {
    expect(() => S.measure('distance', [[0, 0]], 'mm')).toThrow(S.MeasureError);
    expect(() => S.measure('distance', [[0, 0], [NaN, 1]], 'mm')).toThrow(S.MeasureError);
    expect(() => S.measure('ellipse', [[1, 1], [1, 1], [2, 2]], 'mm2')).toThrow(S.MeasureError);
    expect(() => S.measure('distance', [[0, 0], [1, 1]], 'mm2')).toThrow(S.MeasureError);
    expect(() => S.measure('ellipse', [[0, 0], [1, 1], [2, 0]], 'mm')).toThrow(S.MeasureError);
  });
});

describe('pixel <-> mm calibration', () => {
  const frame = (probeId: string, presetId: string) => { const p = S.probeById(probeId), m = S.loadPreset(probeId, presetId);
    const plane = S.imagePlane(S.poseFromState({ ...S.INITIAL_PROBE_STATE, pressure: 0 }, A.skinY), p); return { f: src.render(plane, p, S.toSettings(m), 384), plane, p, m }; };
  it('round-trips pixel -> mm -> pixel', () => {
    for (const [pr, pre] of [['curvilinear', 'abdomen'], ['linear', 'superficial']] as const) {
      const { f } = frame(pr, pre);
      for (const [x, y] of [[0, 0], [10.5, 300], [f.width - 1, f.height - 1]] as const) { const q = S.imageMmToPixel(f, S.pixelToImageMm(f, x, y)); expect(q[0]).toBeCloseTo(x, 6); expect(q[1]).toBeCloseTo(y, 6); }
    }
  });
  it('the image centre column maps to u = 0 and the bottom edge to the depth setting', () => {
    const { f } = frame('curvilinear', 'abdomen');
    expect(Math.abs(S.pixelToImageMm(f, (f.width - 1) / 2, 0)[0])).toBeLessThan(f.lateralExtentMm / f.width); expect(S.pixelToImageMm(f, 0, f.height - 0.5 - 0.5)[1]).toBeCloseTo(f.depthMm - f.mmPerPixel / 2 * 0, 0);
  });
  it('END TO END: finding the wall centres in the rendered pixels and calibrating gives 100 mm within a pixel or two', () => {
    // The wall is drawn as a band centred on the true surface (+-6% of the semi-axis), so measure centre-to-centre of the band at each pole.
    const { f } = frame('curvilinear', 'abdomen');
    const y = Math.round(S.imageMmToPixel(f, [0, 60])[1]); const runs: [number, number][] = []; let start = -1;
    for (let x = 0; x <= f.width; x++) { const bright = x < f.width && f.data[y * f.width + x]! >= 100; if (bright && start < 0) start = x; if (!bright && start >= 0) { runs.push([start, x - 1]); start = -1; } }
    expect(runs.length).toBeGreaterThanOrEqual(3);                                  // left wall, central complex, right wall
    const first = runs[0]!, last = runs.at(-1)!;
    const a = S.pixelToImageMm(f, (first[0] + first[1]) / 2, y), b = S.pixelToImageMm(f, (last[0] + last[1]) / 2, y);
    expect(Math.abs(S.distanceMm(a, b) - 100)).toBeLessThan(2.5 * f.mmPerPixel + 0.5);
    expect(a[1]).toBeCloseTo(60, 0);                                                // the poles lie at depth 60 in the image
  });
});

describe('caliper placement against the grader (demo case)', () => {
  const score = (pts: S.Pt[], tool: S.Tool = 'distance', unit: S.MeasureUnit = 'mm') =>
    scoreMeasurement(task, { taskId: task.id, value: S.measure(tool, pts, unit), unit, method: tool, caliperPoints: pts });
  it('perfect placement on the poles earns full credit', () => expect(score([[-50, 60], [50, 60]]).earned).toBeCloseTo(1));
  it('the same measurement entered in cm is still full credit', () => expect(score([[-50, 60], [50, 60]], 'distance', 'cm').earned).toBeCloseTo(1));
  it('calipers 3 mm short at each end: still accepted for placement, numeric slightly reduced, high total', () => {
    const r = score([[-47, 60], [47, 60]]); expect(r.parts.placement).toBe(1); expect(r.parts.numeric).toBeCloseTo(0.9, 5); expect(r.earned).toBeGreaterThan(0.9); expect(r.earned).toBeLessThan(1);
  });
  it('calipers 8 mm short at each end: placement fails and the number is out of tolerance', () => {
    const r = score([[-42, 60], [42, 60]]); expect(r.parts.placement).toBe(0); expect(r.parts.numeric).toBe(0); expect(r.earned).toBeCloseTo(0.3, 5);
  });
  it('the right length measured in the wrong place (shifted 20 mm deep) still fails placement', () => {
    const r = score([[-50, 80], [50, 80]]); expect(r.parts.numeric).toBe(1); expect(r.parts.placement).toBe(0);
  });
  it('using the ellipse tool for a distance task loses method credit', () => {
    const r = scoreMeasurement(task, { taskId: task.id, value: 100, unit: 'mm', method: 'ellipse', caliperPoints: [[-50, 60], [50, 60]] }); expect(r.parts.method).toBe(0);
  });
  it('measuring in the angled window (probe tilted 10 deg) still lands the poles within tolerance', () => {
    const p = S.CURVILINEAR_PLACEHOLDER, plane = S.imagePlane(S.poseFromState({ ...S.INITIAL_PROBE_STATE, pressure: 0, tiltDeg: 10, zMm: 60 * Math.sin(S.rad(10)) }, A.skinY), p);
    const pole = (x: number): S.Pt => { const t = S.toImageCoords(plane, [x, 0, 0]); return [t.u, t.d]; };
    expect(score([pole(-50), pole(50)]).earned).toBeGreaterThan(0.95);
  });
});

describe('machine consistency and new event types', () => {
  it('accepts every preset/probe combination the machine can produce and rejects impossible states', () => {
    for (const pr of Object.keys(S.PROBES)) for (const pre of Object.keys(S.PRESETS)) expect(S.isConsistentMachine(S.loadPreset(pr, pre)), `${pr}/${pre}`).toBe(true);
    const m = S.loadPreset('linear', 'superficial');
    for (const bad of [{ ...m, depthMm: 200 }, { ...m, frequencyMHz: 2 }, { ...m, gain: 51 }, { ...m, probeId: 'phased' }, { ...m, presetId: 'nope' }, { ...m, depthMm: 45 }]) expect(S.isConsistentMachine(bad)).toBe(false);
  });
  const base = { seq: 1, tMs: 0 };
  it('validates freeze, capture and measurement events', () => {
    const pose = { xMm: 0, zMm: 0, rotateDeg: 0, tiltDeg: 0, rockDeg: 0, pressure: 0.3 };
    const machine = { probeId: 'curvilinear', presetId: 'abdomen', depthMm: 120, gain: 50, frequencyMHz: 3.5 };
    expect(S.SessionEvent.safeParse({ ...base, type: 'image_frozen', payload: {} }).success).toBe(true);
    expect(S.SessionEvent.safeParse({ ...base, type: 'image_captured', payload: { captureId: 'cap1', pose, machine } }).success).toBe(true);
    expect(S.SessionEvent.safeParse({ ...base, type: 'image_captured', payload: { captureId: 'cap1', pose: { xMm: 0 }, machine } }).success).toBe(false);   // pose must be complete
    expect(S.SessionEvent.safeParse({ ...base, type: 'measurement_recorded', payload: { captureId: 'cap1', taskId: 't', tool: 'distance', points: [[-50, 60], [50, 60]], value: 100, unit: 'mm' } }).success).toBe(true);
    for (const bad of [{ tool: 'trace' }, { unit: 'ml' }, { points: [[0, 0]] }, { points: [[0, 0], [1, 1], [2, 2], [3, 3]] }, { value: -1 }, { value: NaN }, { points: [[1e9, 0], [0, 0]] }])
      expect(S.SessionEvent.safeParse({ ...base, type: 'measurement_recorded', payload: { captureId: 'cap1', taskId: 't', tool: 'distance', points: [[0, 0], [1, 1]], value: 1, unit: 'mm', ...bad } }).success, JSON.stringify(bad)).toBe(false);
  });
});
