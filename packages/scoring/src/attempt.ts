import type { GradingManifest } from '@usim/case-schema';
import { scoreAcquisition, type AcquisitionInput } from './acquisition';
import { scoreDiagnosis } from './diagnosis';
import { fb, type Feedback } from './feedback';
import { scoreMeasurement, type MeasurementSubmission } from './measurement';

export const SCORING_RULES_VERSION = '1.0.0';

export interface AttemptInput {
  acquisition: AcquisitionInput;
  measurements: MeasurementSubmission[];
  findingsSelected: string[];
  diagnosis: { primary: { id?: string; text?: string }; differentials: { id?: string; text?: string }[] };
  answerRevealed: boolean;
  reasoningFraction: number; // 0..1, from a reviewed rubric or structured checks
}

export interface DomainScore { domain: string; earned: number; possible: number; detail: unknown }
export interface AttemptScore { rulesVersion: string; total: number; possible: 100; domains: DomainScore[]; feedback: Feedback[] }

export function scoreAttempt(m: GradingManifest, a: AttemptInput): AttemptScore {
  const w = m.weights;
  const acq = scoreAcquisition(m.views, m.penalties, a.acquisition, { probes: m.recommendedProbes, presets: m.recommendedPresets });

  const perTask = m.measurementTasks.map(t => {
    const sub = a.measurements.find(x => x.taskId === t.id);
    return sub ? scoreMeasurement(t, sub)
      : { taskId: t.id, earned: 0, possible: 1 as const, parts: { method: 0, unit: 0, placement: 0, numeric: 0 }, absoluteError: null, percentError: null, feedback: [fb('meas.missing', { taskId: t.id })] };
  });
  const meas = perTask.length ? perTask.reduce((s, x) => s + x.earned, 0) / perTask.length : 1;

  // Finding recognition: share of expected findings found, minus 25% of a point per distractor selected (floored at 0).
  const exp = new Set(m.expectedFindings);
  const hits = a.findingsSelected.filter(f => exp.has(f)).length;
  const wrong = a.findingsSelected.filter(f => !exp.has(f)).length;
  const interp = exp.size ? Math.max(0, hits / exp.size - 0.25 * (wrong / exp.size)) : 1;

  const dx = scoreDiagnosis(m.diagnosis.primary, m.diagnosis.differentials, a.diagnosis, {
    answerRevealed: a.answerRevealed && m.penalties.revealAnswerForDiagnosis, requireDifferentials: false });

  const domains: DomainScore[] = [
    { domain: 'acquisition', earned: acq.fraction * w.acquisition, possible: w.acquisition, detail: acq },
    { domain: 'interpretation', earned: interp * w.interpretation, possible: w.interpretation, detail: { hits, wrong } },
    { domain: 'measurements', earned: meas * w.measurements, possible: w.measurements, detail: perTask },
    { domain: 'diagnosis', earned: dx.fraction * w.diagnosis, possible: w.diagnosis, detail: dx },
    { domain: 'reasoning', earned: Math.max(0, Math.min(1, a.reasoningFraction)) * w.reasoning, possible: w.reasoning, detail: null },
  ];
  const total = domains.reduce((s, d) => s + d.earned, 0);
  return { rulesVersion: SCORING_RULES_VERSION, total, possible: 100, domains,
    feedback: [...acq.feedback, ...dx.feedback, ...perTask.flatMap(p => p.feedback)] };
}
