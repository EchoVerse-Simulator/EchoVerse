import { SCORING_RULES_VERSION } from '@usim/scoring';
import { SIM_CORE_VERSION } from '@usim/sim-core';
import type { PlayerManifest } from '@usim/case-schema';
import { getManifest, summarize, type CaseSummary } from './content';
import type { ResumeState } from './resume';
import type { LocalStore } from './store/types';

export interface LaunchResult { attemptId: string; scoringRulesVersion: string; case: CaseSummary; playerManifest: PlayerManifest; resume?: ResumeState }
const newId = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(16)}-${Math.random().toString(16).slice(2)}`;

/** Starts a new local attempt pinned to the exact case, scoring-rules and simulator versions. */
export async function launchCase(store: LocalStore, caseId: string, allowDemo?: boolean): Promise<LaunchResult> {
  const m = getManifest(caseId, allowDemo); if (!m) throw new Error(`case not available: ${caseId}`);
  const attemptId = newId();
  await store.createAttempt({ id: attemptId, caseId: m.caseId, caseVersion: m.version, scoringRulesVersion: SCORING_RULES_VERSION, simVersion: SIM_CORE_VERSION,
    startedAt: new Date().toISOString(), status: 'in_progress' });
  return { attemptId, scoringRulesVersion: SCORING_RULES_VERSION, case: summarize(m), playerManifest: m };
}
