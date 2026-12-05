import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { GradingManifest, DEFAULT_PENALTIES } from '@usim/case-schema';
import { scoreAcquisition, planeError } from '@usim/scoring';
import * as S from '../src';
const rad = S.rad;

const manifest = GradingManifest.parse(JSON.parse(readFileSync(new URL('../../../content/demo-case-001/grading.json', import.meta.url), 'utf8')));
const probe = S.CURVILINEAR_PLACEHOLDER, A = S.DEMO_PHANTOM, SET = S.DEFAULT_SETTINGS;
const planeFor = (st: Partial<S.ProbeState>) => S.imagePlane(S.poseFromState({ ...S.INITIAL_PROBE_STATE, pressure: 0, ...st }, A.skinY), probe);
const score = (st: Partial<S.ProbeState>) => {
  const p = planeFor(st);
  return scoreAcquisition(manifest.views, DEFAULT_PENALTIES, { acquiredPlane: S.toViewPlane(p), visibleLandmarks: S.visibleLandmarks(p, probe, A, SET),
    probeId: 'curvilinear', presetId: 'abdomen', hintLevelsUsed: [], landmarksRevealed: 0, targetViewRevealed: false }, { probes: manifest.recommendedProbes, presets: manifest.recommendedPresets });
};

describe('math', () => {
  it('quaternion rotation about y by 90deg maps x to -z', () => {
    const r = S.qRotate(S.qAxisAngle([0, 1, 0], Math.PI / 2), [1, 0, 0]);
    expect(r[0]).toBeCloseTo(0); expect(r[2]).toBeCloseTo(-1);
  });
  it('composed orientations stay unit length', () => {
    const q = S.poseFromState({ xMm: 3, zMm: 4, rotateDeg: 77, tiltDeg: 20, rockDeg: -15, pressure: 1 }, 60).orientation;
    expect(Math.hypot(...q)).toBeCloseTo(1);
  });
});

describe('probe frame and commands', () => {
  it('upright probe: beam points into the body (-y), image up is +y, lateral is +x', () => {
    const p = planeFor({});
    expect(p.beam[1]).toBeCloseTo(-1); expect(p.up[1]).toBeCloseTo(1); expect(p.right[0]).toBeCloseTo(1);
    expect(Math.abs(p.normal[2])).toBeCloseTo(1);
  });
  it('frame is right-handed (right x beam = normal)', () => {
    const p = planeFor({ rotateDeg: 33, tiltDeg: 12, rockDeg: -8 });
    const [a, b] = [p.right, p.beam]; const c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    c.forEach((v, i) => expect(v).toBeCloseTo(p.normal[i]!));
  });
  it('commands clamp at the limits and rotate wraps', () => {
    let s = S.INITIAL_PROBE_STATE;
    s = S.applyCommand(s, 'slideX', 1e6); expect(s.xMm).toBe(140);
    s = S.applyCommand(s, 'tilt', -1e6); expect(s.tiltDeg).toBe(-45);
    s = S.applyCommand(s, 'pressure', 5); expect(s.pressure).toBe(1);
    s = S.applyCommand(S.applyCommand(s, 'rotate', 170), 'rotate', 20); expect(s.rotateDeg).toBeCloseTo(-170);
  });
  it('probe stays on the skin and compression lowers it by at most 8 mm', () => {
    expect(S.poseFromState({ ...S.INITIAL_PROBE_STATE, pressure: 0 }, 60).position[1]).toBe(60);
    expect(S.poseFromState({ ...S.INITIAL_PROBE_STATE, pressure: 1 }, 60).position[1]).toBe(52);
  });
  it('tilt changes the plane normal; rock changes in-plane up; rotate spins the plane about the beam', () => {
    expect(planeError(S.toViewPlane(planeFor({ tiltDeg: 20 })), S.toViewPlane(planeFor({}))).normalAngleDeg).toBeCloseTo(20);
    expect(planeError(S.toViewPlane(planeFor({ rockDeg: 20 })), S.toViewPlane(planeFor({}))).inPlaneRotationDeg).toBeCloseTo(20);
    const r = planeFor({ rotateDeg: 90 }); expect(Math.abs(r.right[2])).toBeCloseTo(1);
  });
});

describe('integration with the grader (demo case)', () => {
  it('upright probe over the organ centre earns full acquisition credit with all landmarks visible', () => {
    const r = score({}); expect(r.fraction).toBeCloseTo(1); expect(r.bestViewId).toBe('long-axis-a');
  });
  it('the second accepted window (probe tilted 10 deg and slid to compensate) is reachable, shows all landmarks, and is identified', () => {
    const st = { tiltDeg: 10, zMm: 60 * Math.sin(rad(10)) };
    expect(S.visibleLandmarks(planeFor(st), probe, A, SET).sort()).toEqual(['central-sinus', 'lower-pole', 'upper-pole']);
    const r = score(st); expect(r.fraction).toBeGreaterThan(0.98); expect(r.bestViewId).toBe('long-axis-b-angled-window');
  });
  it('EVERY accepted view in the case can actually be reproduced in the simulator with all required landmarks visible', () => {
    // Guards against authoring views that look fine on paper but are physically unreachable.
    const reach: Record<string, Partial<S.ProbeState>> = { 'long-axis-a': {}, 'long-axis-b-angled-window': { tiltDeg: 10, zMm: 60 * Math.sin(rad(10)) } };
    for (const v of manifest.views) {
      expect(reach[v.id], `no reachable pose declared for view ${v.id}`).toBeDefined();
      const vis = S.visibleLandmarks(planeFor(reach[v.id]!), probe, A, SET);
      for (const l of v.requiredLandmarks) expect(vis, `${v.id} missing ${l}`).toContain(l);
    }
  });
  it('a 90 degree rotation (short axis) loses landmarks and credit', () => {
    const p = planeFor({ rotateDeg: 90 });
    expect(S.visibleLandmarks(p, probe, A, SET)).toEqual(['central-sinus']);
    expect(score({ rotateDeg: 90 }).fraction).toBeLessThan(0.7);
  });
  it('heavy tilt or sliding far away scores much lower than the good view', () => {
    expect(score({ tiltDeg: 35 }).fraction).toBeLessThan(0.7);
    expect(score({ xMm: 100 }).fraction).toBeLessThan(0.5);
  });
  it('probe held with the marker on the wrong side (rotated 180 deg) is detected as mirrored and loses credit', () => {
    expect(planeError(S.toViewPlane(planeFor({ rotateDeg: 180 })), manifest.views[0]!.plane).mirrored).toBe(true);
    expect(planeError(S.toViewPlane(planeFor({})), manifest.views[0]!.plane).mirrored).toBe(false);
    const r = score({ rotateDeg: 180 }); expect(r.fraction).toBeLessThan(0.7); expect(r.feedback.map(f => f.code)).toContain('view.mirrored');
  });
  it('sim anatomy landmark ids match the case grading manifest', () => {
    expect(A.landmarks.map(l => l.id).sort()).toEqual(manifest.landmarks.map(l => l.id).sort());
  });
  it('organ length in the phantom equals the case reference measurement', () => {
    expect(2 * A.organ.semi[0]).toBe((manifest.measurementTasks[0]!.reference as { value: number }).value);
  });
});

describe('landmark visibility', () => {
  it('requires being within slice thickness', () => {
    expect(S.visibleLandmarks(planeFor({ zMm: 2 }), probe, A, SET)).toContain('central-sinus');
    expect(S.visibleLandmarks(planeFor({ zMm: 6 }), probe, A, SET)).not.toContain('central-sinus');
  });
  it('requires being inside the displayed depth', () => {
    expect(S.visibleLandmarks(planeFor({}), probe, A, { ...SET, depthMm: 50 })).toEqual([]);
  });
});

describe('synthetic image source (Stage A)', () => {
  const src = new S.SyntheticPhantomSource(A);
  const bright = (f: S.ImageFrame, t = 150) => f.data.reduce((n, v) => n + (v >= t ? 1 : 0), 0);
  it('is labelled synthetic', () => expect(src.render(planeFor({}), probe, SET, 64).fidelity).toBe('synthetic'));
  it('shows the organ wall and central complex when the view is good', () => expect(bright(src.render(planeFor({}), probe, SET))).toBeGreaterThan(200));
  it('shows no organ structures when the probe is far from the organ', () => expect(bright(src.render(planeFor({ xMm: 140 }), probe, SET))).toBe(0));
  it('is deterministic', () => expect(src.render(planeFor({}), probe, SET, 64).data).toEqual(src.render(planeFor({}), probe, SET, 64).data));
  it('black outside the fan, tissue inside it; reports mm geometry for calipers', () => {
    const f = src.render(planeFor({}), probe, SET, 96);
    expect(f.data[0]).toBe(0); expect(f.coverage).toBeGreaterThan(0.9);
    expect(f.depthMm).toBe(120); expect(f.lateralExtentMm).toBeGreaterThan(100);
  });
  it('gain scales brightness', () => {
    const lo = src.render(planeFor({}), probe, { ...SET, gain: 10 }, 64), hi = src.render(planeFor({}), probe, { ...SET, gain: 90 }, 64);
    const mean = (f: S.ImageFrame) => f.data.reduce((a, b) => a + b, 0) / f.data.length;
    expect(mean(hi)).toBeGreaterThan(mean(lo));
  });
});
