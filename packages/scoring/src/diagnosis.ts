import type { DiagnosisKey } from '@usim/case-schema';
import { fb, type Feedback } from './feedback';

export interface DiagnosisScore { fraction: number; primaryCorrect: boolean; differentialsMatched: string[]; feedback: Feedback[] }

/**
 * Scores structured selections by ID. Free text is only matched against the
 * reviewed synonym list after normalisation (never fuzzy/substring matching).
 */
export const normalise = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim();

export function matchesKey(answer: { id?: string; text?: string }, key: DiagnosisKey): boolean {
  if (answer.id) return answer.id === key.id;
  if (!answer.text) return false;
  const t = normalise(answer.text);
  return [key.label, ...key.acceptedSynonyms].some(x => normalise(x) === t);
}

export function scoreDiagnosis(
  primary: DiagnosisKey, differentials: DiagnosisKey[],
  answer: { primary: { id?: string; text?: string }; differentials: { id?: string; text?: string }[] },
  opts: { answerRevealed: boolean; requireDifferentials: boolean },
): DiagnosisScore {
  if (opts.answerRevealed) return { fraction: 0, primaryCorrect: false, differentialsMatched: [], feedback: [fb('dx.disabled')] };
  const primaryCorrect = matchesKey(answer.primary, primary);
  const matched = differentials.filter(d => answer.differentials.some(a => matchesKey(a, d))).map(d => d.id);
  const feedback: Feedback[] = [];
  if (!primaryCorrect) feedback.push(fb('dx.wrong'));
  let fraction = primaryCorrect ? 1 : 0;
  if (opts.requireDifferentials && differentials.length) {
    fraction = (primaryCorrect ? 0.7 : 0) + 0.3 * (matched.length / differentials.length);
  }
  return { fraction, primaryCorrect, differentialsMatched: matched, feedback };
}
