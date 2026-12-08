import { describe, it, expect } from 'vitest';
import type { GradingManifest } from '@usim/case-schema';
import { SCORERS, SCORING_RULES_VERSION, scorerFor, type AttemptInput } from '../src';

// A fixed, made-up case that does not depend on content/, so only a change to the RULES can change these numbers (worked out by hand).
const plane = { centreMm: [0, 0, 0] as [number, number, number], normal: [0, 0, -1] as [number, number, number], inPlaneUp: [0, 1, 0] as [number, number, number] };
const task = { method: 'distance', unit: 'mm', reference: { value: 100 }, tolerance: { fullBand: 5, zeroBand: 15 }, requiresCaliperPlacement: true, expectedPointsMm: [[-50, 40], [50, 40]], pointToleranceMm: 5 };
const rules = {
  weights: { acquisition: 30, interpretation: 20, measurements: 25, diagnosis: 25, reasoning: 0 },
  views: [{ id: 'v1', plane, maxCentreDistMm: 10, maxNormalAngleDeg: 10, maxInPlaneRotationDeg: 10, requiredLandmarks: ['a', 'b'] }],
  recommendedProbes: ['p'], recommendedPresets: ['s'], expectedFindings: ['f1', 'f2'],
  measurementTasks: [{ ...task, id: 't1' }, { ...task, id: 't2' }],
  diagnosis: { primary: { id: 'dx1', label: 'one', acceptedSynonyms: [] }, differentials: [] },
  penalties: { hintLevel1: 0.05, hintLevel2: 0.1, revealLandmark: 0.15, revealTargetView: 1, revealAnswerForDiagnosis: true },
} as unknown as GradingManifest;
const base: AttemptInput = {
  acquisition: { acquiredPlane: plane, visibleLandmarks: ['a', 'b'], probeId: 'p', presetId: 's', hintLevelsUsed: [], landmarksRevealed: 0, targetViewRevealed: false },
  measurements: [{ taskId: 't1', value: 100, unit: 'mm', method: 'distance', caliperPoints: [[-50, 40], [50, 40]] }],
  findingsSelected: ['f1', 'f2'], diagnosis: { primary: { id: 'dx1' }, differentials: [] }, answerRevealed: false, reasoningFraction: 0,
};
const summary = (a: AttemptInput) => {
  const s = scorerFor('1.0.0')!(rules, a);
  return { total: +s.total.toFixed(6), earned: s.domains.map(d => +d.earned.toFixed(6)), feedback: s.feedback.map(f => f.code) };
};

describe('versioned scorers', () => {
  it('the current rules version is registered, and every entry stamps its own number', () => {
    expect(scorerFor(SCORING_RULES_VERSION)).toBeDefined();
    for (const [version, scorer] of Object.entries(SCORERS)) expect(scorer(rules, base).rulesVersion).toBe(version);
  });
  it('an unknown version has no scorer (never a silent fallback to the current one)', () => {
    expect(scorerFor('9.9.9')).toBeUndefined(); expect(scorerFor('toString')).toBeUndefined();
  });
  it('1.0.0 stays as released: partial credit, hints, a revealed landmark and wrong answers', () => {
    expect(summary({
      ...base,
      acquisition: { ...base.acquisition, acquiredPlane: { ...plane, centreMm: [15, 0, 0] }, visibleLandmarks: ['a'], presetId: 'other', hintLevelsUsed: [1, 2], landmarksRevealed: 1 },
      measurements: [{ taskId: 't1', value: 11, unit: 'cm', method: 'distance', caliperPoints: [[-50, 40], [60, 40]] }],
      findingsSelected: ['f1', 'x'], diagnosis: { primary: { id: 'dx2' }, differentials: [] },
    })).toEqual({ total: 19.225, earned: [3.6, 7.5, 8.125, 0, 0],
      feedback: ['view.mismatch', 'preset.notRecommended', 'dx.wrong', 'meas.endpointsOutside', 'meas.outOfTolerance', 'meas.missing'] });
  });
  it('1.0.0 stays as released: a mirrored image and a revealed answer', () => {
    expect(summary({ ...base, acquisition: { ...base.acquisition, acquiredPlane: { ...plane, normal: [0, 0, 1] } }, answerRevealed: true }))
      .toEqual({ total: 50.5, earned: [18, 20, 12.5, 0, 0], feedback: ['view.mirrored', 'dx.disabled', 'meas.missing'] });
  });
});
