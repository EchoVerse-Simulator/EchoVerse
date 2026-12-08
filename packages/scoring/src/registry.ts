import type { GradingManifest } from '@usim/case-schema';
import { scoreAttempt, type AttemptInput, type AttemptScore } from './attempt';

export type Scorer = (m: GradingManifest, a: AttemptInput) => AttemptScore;
export type Scorers = Readonly<Record<string, Scorer>>;

/**
 * Every scoring-rules version that has shipped, so an older attempt can be judged by the rules it was made under.
 * To change the rules: first copy the current rules into a frozen module and register that copy under the old number,
 * then bump SCORING_RULES_VERSION and register the new scorer. Never edit or remove a released entry
 * (test/registry.test.ts pins what 1.0.0 returns).
 */
export const SCORERS: Scorers = { '1.0.0': scoreAttempt };
export const scorerFor = (version: string, scorers: Scorers = SCORERS): Scorer | undefined =>
  Object.prototype.hasOwnProperty.call(scorers, version) ? scorers[version] : undefined;
