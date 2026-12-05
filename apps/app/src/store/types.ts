import type { SessionEvent } from '@usim/sim-core';

export interface Profile {
  installId: string; fullName: string; universityName: string; universityNumber: string;
  registrationId: string; consentVersion: string; registeredAt: string;
}
/** What the learner chose when submitting. */
export interface Answers { findings: string[]; diagnosisId: string | null }
/** A snapshot of the outcome, for lists and progress. The debrief itself is recomputed from the recorded session. */
export interface StoredResult { answers: Answers; keyCaptureId: string | null; total: number; possible: number; domains: { domain: string; earned: number; possible: number }[]; rulesVersion: string }
export interface AttemptRecord {
  id: string; caseId: string; caseVersion: number;
  scoringRulesVersion: string; simVersion: string;       // an attempt is only meaningful against the versions that produced it
  startedAt: string; status: 'in_progress' | 'submitted' | 'abandoned'; submittedAt?: string; score?: number; result?: StoredResult;
}
/** Thrown when retrying can never succeed (bad data, unknown attempt). The recorder drops such batches instead of retrying forever. */
export class PermanentError extends Error {}

/** Everything the app remembers lives behind this interface, on the device. Nothing here is ever uploaded. */
export interface LocalStore {
  getInstallId(): Promise<string>;
  getSetting(key: string): Promise<string | null>;
  setSetting(key: string, value: string): Promise<void>;
  getProfile(): Promise<Profile | null>;
  saveProfile(p: Profile): Promise<void>;
  createAttempt(a: AttemptRecord): Promise<void>;
  updateAttempt(id: string, patch: Partial<Omit<AttemptRecord, 'id'>>): Promise<void>;
  listAttempts(): Promise<AttemptRecord[]>;
  appendEvents(attemptId: string, events: SessionEvent[]): Promise<void>;
  listEvents(attemptId: string): Promise<SessionEvent[]>;
  lastEventSeq(attemptId: string): Promise<number>;
  /** Removes attempts and recorded sessions; keeps the registration profile and install id. */
  deleteProgress(): Promise<void>;
  /** Removes everything including the profile and install id (the app will ask to register again). */
  deleteEverything(): Promise<void>;
  close(): void;
}
