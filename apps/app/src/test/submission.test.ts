import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { GradingManifest } from '@usim/case-schema';
import { deriveSessionFacts, DEMO_PHANTOM, INITIAL_PROBE_STATE, loadPreset, type ProbeState, type SessionEvent } from '@usim/sim-core';
import { anatomyFor } from '../anatomies';
import type { Answers } from '../store/types';
import { buildAttemptInput, defaultKeyCaptureId, renderCapture, renderExpertView, scoreSession, toStoredResult } from '../submission';

const g = GradingManifest.parse(JSON.parse(readFileSync(resolve(process.cwd(), '../../content/demo-case-001/grading.json'), 'utf8')));
const A = anatomyFor('demo-001-phantom-renal-long-axis');
const machine = loadPreset('curvilinear', 'abdomen'), wrong = loadPreset('linear', 'superficial');
let n = 0; const ev = (type: string, payload: unknown = {}) => ({ seq: ++n, tMs: n, type, payload }) as SessionEvent;
const pose = (o: Partial<ProbeState> = {}) => ({ ...INITIAL_PROBE_STATE, ...o });
const cap = (id: string, p: Partial<ProbeState> = {}, m = machine) => ev('image_captured', { captureId: id, pose: pose(p), machine: m });
const organDepth = 60 - INITIAL_PROBE_STATE.pressure * 8;
const meas = (id: string, points = [[-50, organDepth], [50, organDepth]], value = 100, unit = 'mm') => ev('measurement_recorded', { captureId: id, taskId: 'm1-length', tool: 'distance', points, value, unit });
const good: Answers = { findings: ['f-organ-outline-smooth', 'f-central-echo-complex'], diagnosisId: 'dx-demo-normal-phantom' };
const run = (events: SessionEvent[], answers = good, key?: string | null) => { const f = deriveSessionFacts(events); return scoreSession(g, f, answers, key === undefined ? defaultKeyCaptureId(f) : key, A); };
const dom = (s: ReturnType<typeof run>, d: string) => s.domains.find(x => x.domain === d)!;
const begin = () => { n = 0; };

describe('which saved image is judged', () => {
  it('defaults to the latest image a measurement was made on, else the latest saved, else none', () => {
    begin(); expect(defaultKeyCaptureId(deriveSessionFacts([ev('workspace_opened')]))).toBeNull();
    begin(); expect(defaultKeyCaptureId(deriveSessionFacts([cap('cap1'), cap('cap2')]))).toBe('cap2');
    begin(); expect(defaultKeyCaptureId(deriveSessionFacts([cap('cap1'), meas('cap1'), cap('cap2')]))).toBe('cap1');
    begin(); expect(defaultKeyCaptureId(deriveSessionFacts([cap('cap1'), meas('cap1'), cap('cap2'), meas('cap2')]))).toBe('cap2');
  });
});

describe('scoring a recorded session against the demo case', () => {
  it('a complete, correct session scores full marks (the demo gives the reasoning domain no weight)', () => {
    begin(); const s = run([cap('cap1'), meas('cap1')]); expect(s.total).toBeCloseTo(100); expect(s.possible).toBe(100); expect(dom(s, 'reasoning').possible).toBe(0); expect(s.rulesVersion).toMatch(/^\d+\.\d+\.\d+$/);
  });
  it('the acceptable second window also earns full acquisition credit', () => {
    begin(); const s = run([cap('cap1', { tiltDeg: 10, zMm: 60 * Math.sin(10 * Math.PI / 180) }), meas('cap1')]); expect(dom(s, 'acquisition').earned).toBeGreaterThan(14.5);
  });
  it('no saved image: acquisition scores zero with the reason, the rest is still scored', () => {
    begin(); const s = run([ev('workspace_opened'), ev('measurement_recorded', { captureId: 'ghost', taskId: 'm1-length', tool: 'distance', points: [[0, 0], [1, 1]], value: 1, unit: 'mm' })]);
    expect(dom(s, 'acquisition').earned).toBe(0); expect(s.feedback.map(f => f.code)).toContain('view.none'); expect(dom(s, 'diagnosis').earned).toBe(30); expect(dom(s, 'measurements').earned).toBe(0);
  });
  it('the wrong probe and preset cost 10% of acquisition each, taken from the image that was actually saved', () => {
    begin(); const s = run([cap('cap1', {}, wrong), meas('cap1')]); const a = dom(s, 'acquisition'); expect(s.feedback.map(f => f.code)).toEqual(expect.arrayContaining(['probe.notRecommended', 'preset.notRecommended']));
    expect(a.earned).toBeLessThan(15 * 0.85);   // narrow linear field cannot show the poles either, so landmarks are missing too
  });
  it('a mirrored image (probe rotated 180 degrees) is penalised', () => {
    begin(); const s = run([cap('cap1', { rotateDeg: 180 }), meas('cap1')]); expect(s.feedback.map(f => f.code)).toContain('view.mirrored'); expect(dom(s, 'acquisition').earned).toBeLessThan(10);
  });
  it('revealing the target view removes ONLY the acquisition score (the 15 points), as disclosed', () => {
    begin(); const s = run([cap('cap1'), meas('cap1'), ev('target_view_revealed')]); expect(dom(s, 'acquisition').earned).toBe(0); expect(s.total).toBeCloseTo(85); expect(s.feedback.map(f => f.code)).toContain('view.revealed');
    expect(dom(s, 'measurements').earned).toBeCloseTo(35); expect(dom(s, 'diagnosis').earned).toBeCloseTo(30);
  });
  it('hints and landmark reveals cost exactly the disclosed share of the acquisition score', () => {
    begin(); const p = g.penalties, none = run([cap('cap1'), meas('cap1')]);
    const h1 = run([cap('cap1'), meas('cap1'), ev('hint_used', { level: 1 })]); expect(dom(none, 'acquisition').earned - dom(h1, 'acquisition').earned).toBeCloseTo(p.hintLevel1 * 15);
    begin(); const all = run([cap('cap1'), meas('cap1'), ev('hint_used', { level: 1 }), ev('hint_used', { level: 2 }), ev('landmark_revealed', { landmarkId: 'upper-pole' }), ev('landmark_revealed', { landmarkId: 'lower-pole' })]);
    expect(dom(all, 'acquisition').earned).toBeCloseTo(15 * (1 - p.hintLevel1 - p.hintLevel2 - 2 * p.revealLandmark));
  });
  it('revealing the diagnosis removes ONLY the diagnosis score', () => {
    begin(); const s = run([cap('cap1'), meas('cap1'), ev('answer_revealed')]); expect(dom(s, 'diagnosis').earned).toBe(0); expect(s.total).toBeCloseTo(70); expect(s.feedback.map(f => f.code)).toContain('dx.disabled');
  });
  it('wrong diagnosis, wrong and missing findings, and a measurement in the wrong place are each scored on their own', () => {
    begin(); const s = run([cap('cap1'), meas('cap1', [[-50, organDepth + 25], [50, organDepth + 25]])], { findings: ['f-anechoic-lesion'], diagnosisId: 'dx-demo-cyst-phantom' });
    expect(dom(s, 'diagnosis').earned).toBe(0); expect(dom(s, 'interpretation').earned).toBe(0); expect(dom(s, 'acquisition').earned).toBeCloseTo(15); expect(dom(s, 'measurements').earned).toBeLessThan(35 * 0.75); expect(dom(s, 'measurements').earned).toBeGreaterThan(0);
  });
  it('no diagnosis chosen scores zero for it (the interface prevents this, the scorer is safe anyway)', () => {
    begin(); expect(dom(run([cap('cap1'), meas('cap1')], { findings: [], diagnosisId: null }), 'diagnosis').earned).toBe(0);
  });
  it('only the latest measurement per task counts, and the judged image can be chosen', () => {
    begin(); const evs = [cap('cap1'), meas('cap1', [[-40, organDepth], [40, organDepth]], 80), cap('cap2', { rotateDeg: 90 }), meas('cap1')];
    expect(run(evs, good, 'cap1').total).toBeCloseTo(100); expect(run(evs, good, 'cap2').total).toBeLessThan(100);   // cap2 is a short-axis view
  });
  it('is deterministic, and the stored summary matches the score', () => {
    begin(); const evs = [cap('cap1'), meas('cap1')], a = run(evs), b = run(evs); expect(a).toEqual(b);
    const r = toStoredResult(a, good, 'cap1'); expect(r.total).toBeCloseTo(a.total); expect(r.domains.map(d => d.domain)).toEqual(['acquisition', 'interpretation', 'measurements', 'diagnosis', 'reasoning']); expect(r.answers).toEqual(good);
  });
  it('builds scoring input from the saved image itself, not from anything on screen', () => {
    begin(); const f = deriveSessionFacts([cap('cap1'), meas('cap1')]), i = buildAttemptInput(f, good, 'cap1', A);
    expect(i.acquisition.probeId).toBe('curvilinear'); expect(i.acquisition.visibleLandmarks.sort()).toEqual(['central-sinus', 'lower-pole', 'upper-pole']); expect(i.measurements[0]).toMatchObject({ method: 'distance', unit: 'mm' });
  });
});

describe('the expert view and the learner view are drawn without stored images', () => {
  it('the expert view shows the organ and its central complex; the learner view matches what the saved pose saw', () => {
    const expert = renderExpertView(g, A), mine = renderCapture({ captureId: 'c', pose: pose({ tiltDeg: 0 }), machine }, A);
    const bright = (f: typeof expert) => f.data.reduce((k, v) => k + (v >= 150 ? 1 : 0), 0); expect(bright(expert)).toBeGreaterThan(200); expect(bright(mine)).toBeGreaterThan(200); expect(expert.height).toBe(288);
  });
  it('an unknown case has no anatomy and says so', () => { expect(() => anatomyFor('nope')).toThrow(/no anatomy/); });
  it('the demo anatomy is the demo phantom', () => expect(A).toBe(DEMO_PHANTOM));
});
