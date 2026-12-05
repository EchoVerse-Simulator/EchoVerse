import { describe, it, expect } from 'vitest';
import * as S from '../src';

const A = S.DEMO_PHANTOM, probe = S.CURVILINEAR_PLACEHOLDER;
const pose = { xMm: 0, zMm: 0, rotateDeg: 0, tiltDeg: 0, rockDeg: 0, pressure: 0.3 };
const machine = S.loadPreset('curvilinear', 'abdomen');
let n = 0; const ev = (type: string, payload: unknown = {}) => ({ seq: ++n, tMs: n, type, payload }) as S.SessionEvent;
const cap = (id: string) => ev('image_captured', { captureId: id, pose, machine });
const meas = (id: string, taskId: string, value: number) => ev('measurement_recorded', { captureId: id, taskId, tool: 'distance', points: [[-50, 60], [50, 60]], value, unit: 'mm' });

describe('planeFromViewPlane (shows the expert view without storing an image)', () => {
  it('is the exact inverse of toViewPlane for many probe poses', () => {
    for (const st of [{}, { xMm: 30, zMm: -20, rotateDeg: 40 }, { tiltDeg: 25, rockDeg: -15 }, { rotateDeg: 180, pressure: 1 }, { xMm: -60, rotateDeg: -100, tiltDeg: -30 }] as Partial<S.ProbeState>[]) {
      const plane = S.imagePlane(S.poseFromState({ ...S.INITIAL_PROBE_STATE, ...st }, A.skinY), probe), back = S.planeFromViewPlane(S.toViewPlane(plane));
      for (const k of ['origin', 'right', 'beam', 'normal', 'up', 'centre'] as const) back[k].forEach((v, i) => expect(v, `${JSON.stringify(st)} ${k}`).toBeCloseTo(plane[k][i]!, 6));
    }
  });
  it('tolerates an imprecise target view (unnormalised normal, "up" not exactly in the plane)', () => {
    const plane = S.planeFromViewPlane({ centreMm: [0, 0, 0], normal: [0, 0, -3], inPlaneUp: [0, 1, 0.2] });
    expect(S.len(plane.normal)).toBeCloseTo(1); expect(S.dot(plane.up, plane.normal)).toBeCloseTo(0); expect(S.dot(plane.right, plane.beam)).toBeCloseTo(0); expect(S.cross(plane.right, plane.beam)[2]).toBeCloseTo(plane.normal[2]);
  });
  it('rendering through the rebuilt plane gives exactly the image the original probe pose gave', () => {
    const src = new S.SyntheticPhantomSource(A), set = S.toSettings(machine), plane = S.imagePlane(S.poseFromState(S.INITIAL_PROBE_STATE, A.skinY), probe);
    expect(src.render(S.planeFromViewPlane(S.toViewPlane(plane)), probe, set, 96).data).toEqual(src.render(plane, probe, set, 96).data);
  });
});

describe('new session events', () => {
  const ok = (type: string, payload: unknown) => S.SessionEvent.safeParse({ seq: 1, tMs: 0, type, payload }).success;
  it('accepts hints, reveals and submission; rejects bad levels, extra fields and unknown ids', () => {
    expect(ok('hint_used', { level: 1 })).toBe(true); expect(ok('hint_used', { level: 2 })).toBe(true); expect(ok('hint_used', { level: 3 })).toBe(false); expect(ok('hint_used', { level: 1, why: 'x' })).toBe(false);
    expect(ok('landmark_revealed', { landmarkId: 'upper-pole' })).toBe(true); expect(ok('landmark_revealed', { landmarkId: '../x' })).toBe(false);
    expect(ok('target_view_revealed', {})).toBe(true); expect(ok('answer_revealed', {})).toBe(true);
    expect(ok('case_submitted', { captureId: 'cap1' })).toBe(true); expect(ok('case_submitted', { captureId: null })).toBe(true); expect(ok('case_submitted', {})).toBe(false);
  });
});

describe('deriving what the learner did from the recorded session', () => {
  it('collects captures, the latest measurement per task, hints, reveals and the submission', () => {
    n = 0; const f = S.deriveSessionFacts([ev('workspace_opened'), cap('cap1'), meas('cap1', 't', 90), cap('cap2'), meas('cap2', 't', 100), ev('hint_used', { level: 1 }), ev('hint_used', { level: 1 }), ev('hint_used', { level: 2 }),
      ev('landmark_revealed', { landmarkId: 'a' }), ev('landmark_revealed', { landmarkId: 'a' }), ev('landmark_revealed', { landmarkId: 'b' }), ev('target_view_revealed'), ev('answer_revealed'), ev('case_submitted', { captureId: 'cap2' })]);
    expect(f.captures.map(c => c.captureId)).toEqual(['cap1', 'cap2']); expect(f.measurements.t!.value).toBe(100); expect(f.measurements.t!.captureId).toBe('cap2');
    expect(f.hintLevelsUsed).toEqual([1, 2]); expect(f.landmarksRevealed).toEqual(['a', 'b']); expect(f.targetViewRevealed).toBe(true); expect(f.answerRevealed).toBe(true);
    expect(f.submitted).toBe(true); expect(f.submittedCaptureId).toBe('cap2');
  });
  it('an empty or untouched session has nothing, and is not submitted', () => {
    n = 0; const f = S.deriveSessionFacts([ev('workspace_opened')]); expect(f).toMatchObject({ captures: [], measurements: {}, hintLevelsUsed: [], landmarksRevealed: [], targetViewRevealed: false, answerRevealed: false, submitted: false, submittedCaptureId: null });
  });
  it('ignores anything recorded after submission, and measurements that cite a capture that was never saved', () => {
    n = 0; const f = S.deriveSessionFacts([cap('cap1'), meas('ghost', 't', 5), ev('case_submitted', { captureId: 'cap1' }), ev('target_view_revealed'), cap('cap2'), meas('cap1', 't', 99)]);
    expect(f.targetViewRevealed).toBe(false); expect(f.captures).toHaveLength(1); expect(f.measurements).toEqual({});
  });
  it('is not fooled by events delivered out of order, and keeps the first of a duplicated capture id', () => {
    n = 0; const a = cap('cap1'), m = meas('cap1', 't', 100); const dup = { ...cap('cap1'), payload: { ...(cap('cap1').payload as object), pose: { ...pose, xMm: 99 } } } as S.SessionEvent;
    const f = S.deriveSessionFacts([m, dup, a]); expect(f.measurements.t!.value).toBe(100); expect(f.captures).toHaveLength(1);
  });
});
