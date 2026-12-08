import type { GradingManifest } from '@usim/case-schema';
import { SCORING_RULES_VERSION, scorerFor, type AcquisitionInput, type AttemptInput, type AttemptScore } from '@usim/scoring';
import { imagePlane, loadPreset, planeFromViewPlane, poseFromState, probeById, SyntheticPhantomSource, toSettings, toViewPlane, visibleLandmarks, type Anatomy, type CaptureFact, type ImageFrame, type SessionFacts } from '@usim/sim-core';
import type { Answers, StoredResult } from './store/types';

/** The saved image that is judged unless the learner picks another: the latest one a measurement was made on, else the latest saved. */
export function defaultKeyCaptureId(f: SessionFacts): string | null {
  const measured = new Set(Object.values(f.measurements).map(m => m.captureId));
  return ([...f.captures].reverse().find(c => measured.has(c.captureId)) ?? f.captures[f.captures.length - 1])?.captureId ?? null;
}

/**
 * Turns what the learner DID (the recorded session) and what they ANSWERED into scoring input. Everything the scorer needs about the image
 * (its plane, which landmarks it shows, the probe and preset) is recomputed here from the saved pose and settings, not trusted from the screen.
 */
export function buildAttemptInput(f: SessionFacts, a: Answers, keyCaptureId: string | null, anatomy: Anatomy): AttemptInput {
  const cap = f.captures.find(c => c.captureId === keyCaptureId) ?? null;
  const flags = { hintLevelsUsed: f.hintLevelsUsed, landmarksRevealed: f.landmarksRevealed.length, targetViewRevealed: f.targetViewRevealed };
  let acquisition: AcquisitionInput;
  if (cap) {
    const probe = probeById(cap.machine.probeId), plane = imagePlane(poseFromState(cap.pose, anatomy.skinY), probe);
    acquisition = { acquiredPlane: toViewPlane(plane), visibleLandmarks: visibleLandmarks(plane, probe, anatomy, toSettings(cap.machine)), probeId: cap.machine.probeId, presetId: cap.machine.presetId, ...flags };
  } else acquisition = { acquiredPlane: null, visibleLandmarks: [], probeId: '', presetId: '', ...flags };
  return {
    acquisition, answerRevealed: f.answerRevealed, reasoningFraction: 0,   // no reasoning rubric exists yet; the demo case gives that domain no weight
    measurements: Object.values(f.measurements).map(m => ({ taskId: m.taskId, value: m.value, unit: m.unit, method: m.tool, caliperPoints: m.points })),
    findingsSelected: a.findings, diagnosis: { primary: a.diagnosisId ? { id: a.diagnosisId } : {}, differentials: [] },
  };
}

/** Scores with the rules the attempt was started under. */
export function scoreSession(g: GradingManifest, f: SessionFacts, a: Answers, keyCaptureId: string | null, anatomy: Anatomy, rulesVersion: string = SCORING_RULES_VERSION): AttemptScore {
  const scorer = scorerFor(rulesVersion); if (!scorer) throw new Error(`no scorer for rules ${rulesVersion}`);
  return scorer(g, buildAttemptInput(f, a, keyCaptureId, anatomy));
}
export const toStoredResult = (s: AttemptScore, a: Answers, keyCaptureId: string | null): StoredResult =>
  ({ answers: a, keyCaptureId, total: s.total, possible: s.possible, domains: s.domains.map(d => ({ domain: d.domain, earned: d.earned, possible: d.possible })), rulesVersion: s.rulesVersion, snapshot: s });

/** The expert's view of the case, drawn with the recommended probe and preset. Needs no stored image: the phantom is rendered through the target plane. */
export function renderExpertView(g: GradingManifest, anatomy: Anatomy, viewId?: string | null, height = 288): ImageFrame {
  const view = g.views.find(v => v.id === viewId) ?? g.views[0]!, probe = probeById(g.recommendedProbes[0]!), machine = loadPreset(probe.id, g.recommendedPresets[0]!);
  return new SyntheticPhantomSource(anatomy).render(planeFromViewPlane(view.plane), probe, toSettings(machine), height);
}
export function renderCapture(c: CaptureFact, anatomy: Anatomy, height = 288): ImageFrame {
  const probe = probeById(c.machine.probeId);
  return new SyntheticPhantomSource(anatomy).render(imagePlane(poseFromState(c.pose, anatomy.skinY), probe), probe, toSettings(c.machine), height);
}
