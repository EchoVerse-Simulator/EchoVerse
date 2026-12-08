import type { AttemptScore } from '@usim/scoring';
import type { SessionEvent } from '@usim/sim-core';

/** What the learner chose when submitting. */
export interface Answers { findings: string[]; diagnosisId: string | null }
/**
 * The outcome as it was at submission. `snapshot` is the scorer's full output: the debrief shows it and never scores again.
 * Attempts submitted before it existed have only the totals.
 */
export interface StoredResult { answers: Answers; keyCaptureId: string | null; total: number; possible: number; domains: { domain: string; earned: number; possible: number }[]; rulesVersion: string; snapshot?: AttemptScore }
export interface AttemptRecord {
  id: string; caseId: string; caseVersion: number;
  scoringRulesVersion: string; simVersion: string;       // an attempt is only meaningful against the versions that produced it
  startedAt: string; status: 'in_progress' | 'submitted' | 'abandoned'; submittedAt?: string; score?: number; result?: StoredResult;
}
/** Thrown when retrying can never succeed (bad data, unknown attempt). The recorder drops such batches instead of retrying forever. */
export class PermanentError extends Error {}

/** Everything the app remembers lives behind this interface, on the device. Nothing here is ever uploaded. */
export interface LocalStore {
  getSetting(key: string): Promise<string | null>;
  setSetting(key: string, value: string): Promise<void>;
  createAttempt(a: AttemptRecord): Promise<void>;
  updateAttempt(id: string, patch: Partial<Omit<AttemptRecord, 'id'>>): Promise<void>;
  listAttempts(): Promise<AttemptRecord[]>;
  appendEvents(attemptId: string, events: SessionEvent[]): Promise<void>;
  listEvents(attemptId: string): Promise<SessionEvent[]>;
  lastEventSeq(attemptId: string): Promise<number>;
  /** Removes attempts and recorded sessions; keeps the settings. */
  deleteProgress(): Promise<void>;
  /** Removes everything this app has stored on the device, including settings (the app returns to its first-launch state). */
  deleteEverything(): Promise<void>;
  close(): void;
}
