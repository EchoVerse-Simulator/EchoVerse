import type { GradingManifest, PlayerManifest } from '@usim/case-schema';
import { SCORERS, scorerFor, type AttemptScore, type Scorer, type Scorers } from '@usim/scoring';
import { deriveSessionFacts, type SessionFacts } from '@usim/sim-core';
import { anatomyFor } from './anatomies';
import { bundledManifests, loadGrading } from './content';
import { buildAttemptInput } from './submission';
import type { AttemptRecord, LocalStore, StoredResult } from './store/types';

export interface DebriefData { attempt: AttemptRecord; manifest: PlayerManifest; grading: GradingManifest; facts: SessionFacts; score: AttemptScore; result: StoredResult; detail: ScoreDetail }

/** saved: stored at submission. rebuilt: an older attempt, scored again with its own rules. unavailable: only the saved totals can be shown. */
export type ScoreDetail = 'saved' | 'rebuilt' | 'unavailable';
const close = (a: number, b: number) => Math.abs(a - b) < 1e-6;
const agrees = (s: AttemptScore, r: StoredResult) => close(s.total, r.total) && r.domains.every(d => s.domains.some(x => x.domain === d.domain && x.possible === d.possible && close(x.earned, d.earned)));

/** The score of a finished attempt. It must never differ from what the learner got when submitting. */
export function debriefScore(result: StoredResult, rescore: (scorer: Scorer) => AttemptScore, scorers: Scorers = SCORERS): { score: AttemptScore; detail: ScoreDetail } {
  if (result.snapshot) return { score: result.snapshot, detail: 'saved' };
  const scorer = scorerFor(result.rulesVersion, scorers);
  if (scorer) {
    try { const score = rescore(scorer); if (agrees(score, result)) return { score, detail: 'rebuilt' }; } catch { /* the old session can no longer be scored: fall through */ }
  }
  return { detail: 'unavailable', score: { rulesVersion: result.rulesVersion, total: result.total, possible: result.possible as 100, domains: result.domains.map(d => ({ ...d, detail: null })), feedback: [] } };
}

/**
 * Rebuilds a finished attempt from what is stored on the device: the attempt record (with its saved score), the recorded session and the case version it used.
 * The same path serves the screen right after submitting and (later) reviewing an old attempt, so there is only one way a debrief is made.
 */
export async function loadDebrief(store: LocalStore, attemptId: string, scorers: Scorers = SCORERS): Promise<DebriefData> {
  const attempt = (await store.listAttempts()).find(a => a.id === attemptId);
  if (!attempt) throw new Error('attempt not found'); if (attempt.status !== 'submitted' || !attempt.result) throw new Error('attempt has not been submitted');
  const manifest = bundledManifests().find(m => m.caseId === attempt.caseId && m.version === attempt.caseVersion); if (!manifest) throw new Error('the case version used by this attempt is not in this version of the app');
  const [grading, events] = await Promise.all([loadGrading(attempt.caseId, attempt.caseVersion), store.listEvents(attemptId)]);
  const facts = deriveSessionFacts(events);
  const result = attempt.result;
  const rescore = (scorer: Scorer) => scorer(grading, buildAttemptInput(facts, result.answers, result.keyCaptureId, anatomyFor(attempt.caseId)));
  return { attempt, manifest, grading, facts, result, ...debriefScore(result, rescore, scorers) };
}
