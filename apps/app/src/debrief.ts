import type { GradingManifest, PlayerManifest } from '@usim/case-schema';
import type { AttemptScore } from '@usim/scoring';
import { deriveSessionFacts, type SessionFacts } from '@usim/sim-core';
import { anatomyFor } from './anatomies';
import { bundledManifests, loadGrading } from './content';
import { scoreSession } from './submission';
import type { AttemptRecord, LocalStore, StoredResult } from './store/types';

export interface DebriefData { attempt: AttemptRecord; manifest: PlayerManifest; grading: GradingManifest; facts: SessionFacts; score: AttemptScore; result: StoredResult }

/**
 * Rebuilds a finished attempt from what is stored on the device: the attempt record, the recorded session and the case version it used.
 * The same path serves the screen right after submitting and (later) reviewing an old attempt, so there is only one way a debrief is made.
 */
export async function loadDebrief(store: LocalStore, attemptId: string): Promise<DebriefData> {
  const attempt = (await store.listAttempts()).find(a => a.id === attemptId);
  if (!attempt) throw new Error('attempt not found'); if (attempt.status !== 'submitted' || !attempt.result) throw new Error('attempt has not been submitted');
  const manifest = bundledManifests().find(m => m.caseId === attempt.caseId && m.version === attempt.caseVersion); if (!manifest) throw new Error('the case version used by this attempt is not in this version of the app');
  const [grading, events] = await Promise.all([loadGrading(attempt.caseId, attempt.caseVersion), store.listEvents(attemptId)]);
  const facts = deriveSessionFacts(events);
  return { attempt, manifest, grading, facts, result: attempt.result, score: scoreSession(grading, facts, attempt.result.answers, attempt.result.keyCaptureId, anatomyFor(attempt.caseId)) };
}
