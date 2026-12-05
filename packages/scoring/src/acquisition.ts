import type { AcceptableView, Penalties, ViewPlane } from '@usim/case-schema';
import { planeError } from './geometry';
import { fb, type Feedback } from './feedback';

export interface AcquisitionInput {
  acquiredPlane: ViewPlane | null;
  visibleLandmarks: string[];
  probeId: string;
  presetId: string;
  hintLevelsUsed: (1 | 2)[];
  landmarksRevealed: number;
  targetViewRevealed: boolean;
}
export interface AcquisitionScore {
  fraction: number; bestViewId: string | null; feedback: Feedback[]; revealed: boolean;
}

/** Best match over ALL acceptable views, never a single coordinate. */
export function scoreAcquisition(views: AcceptableView[], p: Penalties, i: AcquisitionInput, rec: { probes: string[]; presets: string[] }): AcquisitionScore {
  const probeOk = rec.probes.includes(i.probeId), presetOk = rec.presets.includes(i.presetId);
  const feedback: Feedback[] = [];
  if (i.targetViewRevealed) {
    return { fraction: Math.max(0, 1 - p.revealTargetView), bestViewId: null, revealed: true,
      feedback: [fb('view.revealed')] };
  }
  let best = { score: 0, id: null as string | null, dev: Infinity };
  if (i.acquiredPlane) {
    for (const v of views) {
      const e = planeError(i.acquiredPlane, v.plane);
      // Anything inside the accepted region earns full credit; credit then fades to nothing at twice the tolerance.
      const within = (err: number, max: number) => (err <= max ? 1 : Math.max(0, 1 - (err - max) / max));
      const geo = within(e.centreDistMm, v.maxCentreDistMm) * 0.4 + within(e.normalAngleDeg, v.maxNormalAngleDeg) * 0.3 + within(e.inPlaneRotationDeg, v.maxInPlaneRotationDeg) * 0.3;
      const lm = v.requiredLandmarks.length
        ? v.requiredLandmarks.filter(l => i.visibleLandmarks.includes(l)).length / v.requiredLandmarks.length : 1;
      let s = geo * lm;
      if (e.mirrored && !v.allowMirrored) s *= 0.5; // probe marker orientation reversed
      // Several views can be fully acceptable at once; report the one the learner was nearest to.
      const dev = e.centreDistMm / v.maxCentreDistMm + e.normalAngleDeg / v.maxNormalAngleDeg + e.inPlaneRotationDeg / v.maxInPlaneRotationDeg;
      if (s > best.score + 1e-9 || (Math.abs(s - best.score) <= 1e-9 && dev < best.dev)) best = { score: s, id: v.id, dev };
    }
    if (best.score < 0.5) feedback.push(fb('view.mismatch'));
    const bv = views.find(v => v.id === best.id);
    if (bv && !bv.allowMirrored && planeError(i.acquiredPlane, bv.plane).mirrored) feedback.push(fb('view.mirrored'));
  } else feedback.push(fb('view.none'));

  let f = best.score * 0.8 + (probeOk ? 0.1 : 0) + (presetOk ? 0.1 : 0);
  if (!probeOk) feedback.push(fb('probe.notRecommended'));
  if (!presetOk) feedback.push(fb('preset.notRecommended'));
  for (const h of i.hintLevelsUsed) f -= h === 1 ? p.hintLevel1 : p.hintLevel2;
  f -= i.landmarksRevealed * p.revealLandmark;
  return { fraction: Math.max(0, Math.min(1, f)), bestViewId: best.id, feedback, revealed: false };
}
