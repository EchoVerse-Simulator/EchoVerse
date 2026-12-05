import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { GradingManifest, DEFAULT_PENALTIES, type ViewPlane } from '@usim/case-schema';
import { convert, UnitError, planeError, toleranceScore, scoreMeasurement, scoreAcquisition as scoreAcq, scoreDiagnosis, scoreAttempt } from '../src';

const manifest = GradingManifest.parse(JSON.parse(readFileSync(new URL('../../../content/demo-case-001/grading.json', import.meta.url), 'utf8')));
const task = manifest.measurementTasks[0]!;
const REC = { probes: manifest.recommendedProbes, presets: manifest.recommendedPresets };
const scoreAcquisition = (v: Parameters<typeof scoreAcq>[0], p: Parameters<typeof scoreAcq>[1], i: Parameters<typeof scoreAcq>[2]) => scoreAcq(v, p, i, REC);
const exact: ViewPlane = { centreMm: [0, 0, 0], normal: [0, 0, -1], inPlaneUp: [0, 1, 0] };

describe('units', () => {
  it('converts lengths', () => { expect(convert(10, 'cm', 'mm')).toBe(100); expect(convert(1500, 'mm', 'm')).toBeCloseTo(1.5); });
  it('refuses incompatible units', () => { expect(() => convert(1, 'ml', 'mm')).toThrow(UnitError); expect(() => convert(1, 'mm2', 'mm')).toThrow(UnitError); });
  it('converts areas (1 cm2 = 100 mm2) and never mixes length with area', () => { expect(convert(2.5, 'cm2', 'mm2')).toBe(250); expect(convert(500, 'mm2', 'cm2')).toBe(5); });
});

describe('plane geometry', () => {
  it('identical planes have zero error', () => {
    const e = planeError(exact, exact);
    expect(e.centreDistMm).toBe(0); expect(e.normalAngleDeg).toBeCloseTo(0); expect(e.inPlaneRotationDeg).toBeCloseTo(0);
  });
  it('reports a 90 degree in-plane rotation', () => {
    expect(planeError({ ...exact, inPlaneUp: [1, 0, 0] }, exact).inPlaneRotationDeg).toBeCloseTo(90);
  });
  it('upside-down image is detected through in-plane rotation', () => {
    expect(planeError({ ...exact, inPlaneUp: [0, -1, 0] }, exact).inPlaneRotationDeg).toBeCloseTo(180);
  });
  it('normal angle is sign-insensitive, but opposite sign is reported as mirrored', () => {
    const e = planeError({ ...exact, normal: [0, 0, 1] }, exact);
    expect(e.normalAngleDeg).toBeCloseTo(0); expect(e.mirrored).toBe(true);
    expect(planeError(exact, exact).mirrored).toBe(false);
  });
});

describe('tolerance curve', () => {
  const t = { fullBand: 5, zeroBand: 15 };
  it('full, partial, zero', () => {
    expect(toleranceScore(3, t)).toBe(1); expect(toleranceScore(10, t)).toBeCloseTo(0.5); expect(toleranceScore(-20, t)).toBe(0);
  });
});

describe('measurement scoring', () => {
  const good = { taskId: task.id, value: 100, unit: 'mm' as const, method: 'distance' as const, caliperPoints: [[-50, 60], [50, 60]] as [number, number][] };
  it('perfect measurement scores 1', () => expect(scoreMeasurement(task, good).earned).toBeCloseTo(1));
  it('cm entry is converted, not penalised', () => expect(scoreMeasurement(task, { ...good, value: 10, unit: 'cm' }).earned).toBeCloseTo(1));
  it('manual entry cannot bypass caliper placement', () => {
    const s = scoreMeasurement(task, { ...good, enteredManually: true, caliperPoints: undefined });
    expect(s.parts.placement).toBe(0); expect(s.earned).toBeLessThan(1);
  });
  it('slightly out of tolerance gets partial credit', () => {
    const s = scoreMeasurement(task, { ...good, value: 110 });
    expect(s.parts.numeric).toBeCloseTo(0.5); expect(s.earned).toBeGreaterThan(0.5);
  });
  it('wrong method loses method credit but not everything', () => {
    const s = scoreMeasurement(task, { ...good, method: 'ellipse' });
    expect(s.parts.method).toBe(0); expect(s.earned).toBeGreaterThan(0.7);
  });
  it('area measurements are converted and scored (cm2 entry against an mm2 reference)', () => {
    const areaTask = { ...task, method: 'ellipse' as const, unit: 'mm2' as const, reference: { value: 3000 }, tolerance: { fullBand: 150, zeroBand: 600 }, requiresCaliperPlacement: false, expectedPointsMm: undefined };
    expect(scoreMeasurement(areaTask, { taskId: task.id, value: 30, unit: 'cm2', method: 'ellipse' }).parts.numeric).toBe(1);
    expect(scoreMeasurement(areaTask, { taskId: task.id, value: 30, unit: 'cm', method: 'ellipse' }).parts.unit).toBe(0);   // a length is not an area
  });
  it('interval references give full credit anywhere inside', () => {
    const t2 = { ...task, reference: { low: 90, high: 110 }, expectedPointsMm: undefined };
    expect(scoreMeasurement(t2, { ...good, value: 108 }).parts.numeric).toBe(1);
  });
});

describe('acquisition scoring', () => {
  const base = { acquiredPlane: exact, visibleLandmarks: ['upper-pole', 'lower-pole', 'central-sinus'], probeId: 'curvilinear', presetId: 'abdomen', hintLevelsUsed: [] as (1 | 2)[], landmarksRevealed: 0, targetViewRevealed: false };
  it('exact view scores full', () => expect(scoreAcquisition(manifest.views, DEFAULT_PENALTIES, base).fraction).toBeCloseTo(1));
  it('accepts the alternative clinically acceptable view', () => {
    const alt = manifest.views[1]!.plane;
    const r = scoreAcquisition(manifest.views, DEFAULT_PENALTIES, { ...base, acquiredPlane: alt });
    expect(r.fraction).toBeCloseTo(1); expect(r.bestViewId).toBe('long-axis-b-angled-window');
  });
  it('anything inside the accepted region earns FULL credit; credit then fades to zero at twice the tolerance', () => {
    const v = manifest.views[0]!, at = (o: Partial<typeof exact>) => scoreAcquisition(manifest.views, DEFAULT_PENALTIES, { ...base, acquiredPlane: { ...exact, ...o } }).fraction;
    expect(at({ centreMm: [v.maxCentreDistMm - 0.1, 0, 0] })).toBeCloseTo(1);                                  // just inside: full
    expect(at({ centreMm: [1.5 * v.maxCentreDistMm, 0, 0] })).toBeCloseTo(0.2 + 0.8 * (0.4 * 0.5 + 0.6));      // half-way out: half of that component
    expect(at({ centreMm: [2 * v.maxCentreDistMm, 0, 0] })).toBeCloseTo(0.2 + 0.8 * 0.6);                      // at twice: that component is zero
    expect(at({ centreMm: [5 * v.maxCentreDistMm, 0, 0] })).toBeCloseTo(0.2 + 0.8 * 0.6);                      // never negative
  });
  it('a mirrored image (marker on the wrong side) loses credit with feedback; allowMirrored lifts it', () => {
    const mirrored = { ...exact, normal: [0, 0, 1] as [number, number, number] };
    const r = scoreAcquisition(manifest.views, DEFAULT_PENALTIES, { ...base, acquiredPlane: mirrored });
    expect(r.fraction).toBeLessThan(0.7); expect(r.feedback.map(f => f.code)).toContain('view.mirrored');
    const lenient = manifest.views.map(v => ({ ...v, allowMirrored: true }));
    expect(scoreAcquisition(lenient, DEFAULT_PENALTIES, { ...base, acquiredPlane: mirrored }).fraction).toBeCloseTo(1);
  });
  it('when two views are both fully acceptable, the nearer one is reported', () => {
    const near = (i: number) => scoreAcquisition(manifest.views, DEFAULT_PENALTIES, { ...base, acquiredPlane: manifest.views[i]!.plane });
    expect(near(0).bestViewId).toBe(manifest.views[0]!.id); expect(near(1).bestViewId).toBe(manifest.views[1]!.id);
  });
  it('missing landmarks reduce credit', () => {
    expect(scoreAcquisition(manifest.views, DEFAULT_PENALTIES, { ...base, visibleLandmarks: ['upper-pole'] }).fraction).toBeLessThan(0.6);
  });
  it('reveal removes acquisition credit and is flagged', () => {
    const r = scoreAcquisition(manifest.views, DEFAULT_PENALTIES, { ...base, targetViewRevealed: true });
    expect(r.fraction).toBe(0); expect(r.revealed).toBe(true);
  });
  it('configurable partial reveal penalty', () => {
    const r = scoreAcquisition(manifest.views, { ...DEFAULT_PENALTIES, revealTargetView: 0.6 }, { ...base, targetViewRevealed: true });
    expect(r.fraction).toBeCloseTo(0.4);
  });
  it('a non-recommended probe or preset each cost 10% of the acquisition domain, with feedback', () => {
    const wrongProbe = scoreAcquisition(manifest.views, DEFAULT_PENALTIES, { ...base, probeId: 'linear' });
    expect(wrongProbe.fraction).toBeCloseTo(0.9); expect(wrongProbe.feedback.map(f => f.code)).toContain('probe.notRecommended');
    expect(scoreAcquisition(manifest.views, DEFAULT_PENALTIES, { ...base, presetId: 'superficial' }).fraction).toBeCloseTo(0.9);
    expect(scoreAcquisition(manifest.views, DEFAULT_PENALTIES, { ...base, probeId: 'linear', presetId: 'superficial' }).fraction).toBeCloseTo(0.8);
  });
  it('hints deduct but never go below zero', () => {
    const r = scoreAcquisition(manifest.views, DEFAULT_PENALTIES, { ...base, hintLevelsUsed: [1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2] });
    expect(r.fraction).toBe(0);
  });
});

describe('diagnosis scoring', () => {
  const { primary, differentials } = manifest.diagnosis;
  it('structured id match', () => expect(scoreDiagnosis(primary, differentials, { primary: { id: primary.id }, differentials: [] }, { answerRevealed: false, requireDifferentials: false }).fraction).toBe(1));
  it('synonym match after normalisation', () => expect(scoreDiagnosis(primary, differentials, { primary: { text: '  Normal   PHANTOM! ' }, differentials: [] }, { answerRevealed: false, requireDifferentials: false }).primaryCorrect).toBe(true));
  it('no substring/fuzzy credit', () => expect(scoreDiagnosis(primary, differentials, { primary: { text: 'not a normal phantom at all' }, differentials: [] }, { answerRevealed: false, requireDifferentials: false }).primaryCorrect).toBe(false));
  it('revealed answer disables diagnostic credit', () => expect(scoreDiagnosis(primary, differentials, { primary: { id: primary.id }, differentials: [] }, { answerRevealed: true, requireDifferentials: false }).fraction).toBe(0));
});

describe('feedback is structured (so each language can word it) with English as the default', () => {
  it('every code has English wording and parameters are filled in', async () => {
    const { FEEDBACK_EN, describeFeedback, fb } = await import('../src');
    for (const code of Object.keys(FEEDBACK_EN)) expect(describeFeedback(fb(code as never, { expected: 'distance', got: 'ellipse', unit: 'mm', error: 3.5 })), code).not.toMatch(/\{\w+\}|undefined/);
    expect(describeFeedback(fb('meas.wrongMethod', { expected: 'distance', got: 'ellipse' }))).toBe('Expected a distance measurement, but a ellipse was used.');
    expect(describeFeedback(fb('view.none'), { 'view.none': 'ما من منظر' })).toBe('ما من منظر');
    expect(describeFeedback(fb('view.none'), {})).toBe('No view was acquired.');   // falls back to English
  });
  it('measurement problems say which task they are about', () => {
    const s = scoreMeasurement(task, { taskId: task.id, value: 100, unit: 'mm', method: 'ellipse', caliperPoints: [[-50, 60], [50, 60]] });
    expect(s.feedback).toEqual([{ code: 'meas.wrongMethod', params: { taskId: task.id, expected: 'distance', got: 'ellipse' } }]);
  });
});

describe('full attempt', () => {
  const perfect = {
    acquisition: { acquiredPlane: exact, visibleLandmarks: ['upper-pole', 'lower-pole', 'central-sinus'], probeId: 'curvilinear', presetId: 'abdomen', hintLevelsUsed: [] as (1 | 2)[], landmarksRevealed: 0, targetViewRevealed: false },
    measurements: [{ taskId: task.id, value: 100, unit: 'mm' as const, method: 'distance' as const, caliperPoints: [[-50, 60], [50, 60]] as [number, number][] }],
    findingsSelected: ['f-organ-outline-smooth', 'f-central-echo-complex'],
    diagnosis: { primary: { id: 'dx-demo-normal-phantom' }, differentials: [] },
    answerRevealed: false, reasoningFraction: 1,
  };
  it('perfect attempt = 100', () => expect(scoreAttempt(manifest, perfect).total).toBeCloseTo(100));
  it('revealing the view costs only the acquisition domain (measurement and diagnosis kept)', () => {
    const s = scoreAttempt(manifest, { ...perfect, acquisition: { ...perfect.acquisition, targetViewRevealed: true } });
    expect(s.total).toBeCloseTo(100 - manifest.weights.acquisition);
    expect(s.domains.find(d => d.domain === 'measurements')!.earned).toBeCloseTo(manifest.weights.measurements);
    expect(s.domains.find(d => d.domain === 'diagnosis')!.earned).toBeCloseTo(manifest.weights.diagnosis);
  });
  it('missing measurement scores 0 for that task', () => expect(scoreAttempt(manifest, { ...perfect, measurements: [] }).domains.find(d => d.domain === 'measurements')!.earned).toBe(0));
  it('distractor finding is penalised', () => {
    const s = scoreAttempt(manifest, { ...perfect, findingsSelected: [...perfect.findingsSelected, 'f-anechoic-lesion'] });
    expect(s.domains.find(d => d.domain === 'interpretation')!.earned).toBeLessThan(20);
  });
  it('records the rules version', () => expect(scoreAttempt(manifest, perfect).rulesVersion).toMatch(/^\d+\.\d+\.\d+$/));
});
