import { scorerFor } from '@usim/scoring';
import { INITIAL_PROBE_STATE, SIM_CORE_VERSION, deriveSessionFacts, loadPreset, setDepth, setFrequency, setGain, type CaptureFact, type ProbeState, type SessionEvent } from '@usim/sim-core';
import { anatomyFor } from './anatomies';
import { getManifest, loadGrading, summarize, type CaseSummary } from './content';
import type { LaunchResult } from './launch';
import type { HelpState } from './sim/HelpPanel';
import type { Selection } from './sim/MachineControls';
import type { Recorded } from './sim/MeasurePanel';
import type { AttemptDraft, AttemptRecord, LocalStore } from './store/types';
import { scoreSession, toStoredResult } from './submission';

/** Choosing a probe or preset. The workspace and the replay below share these, so a resumed attempt cannot drift from a live one. */
export const withProbe = (s: Selection, probeId: string): Selection => (s.presetId ? { probeId, presetId: s.presetId, machine: loadPreset(probeId, s.presetId) } : { ...s, probeId });
export const withPreset = (s: Selection, presetId: string): Selection => (s.probeId ? { probeId: s.probeId, presetId, machine: loadPreset(s.probeId, presetId) } : { ...s, presetId });
const SETTERS = { depthMm: setDepth, gain: setGain, frequencyMHz: setFrequency };

export interface ResumeState {
  lastSeq: number; pose: ProbeState; sel: Selection; leftFrozen: boolean;
  captures: CaptureFact[]; recorded: Record<string, Recorded>; help: HelpState; draft: AttemptDraft | undefined;
}

/** Rebuilds what was on screen from the recorded session. A frozen image that was never saved is not restored. */
export function resumeState(events: SessionEvent[], draft?: AttemptDraft): ResumeState {
  let pose: ProbeState = INITIAL_PROBE_STATE, sel: Selection = { probeId: null, presetId: null, machine: null }, leftFrozen = false, lastSeq = 0;
  for (const e of [...events].sort((a, b) => a.seq - b.seq)) {
    lastSeq = e.seq;
    if (e.type === 'probe_pose_changed') pose = { ...pose, ...e.payload.changed } as ProbeState;
    else if (e.type === 'probe_selected') sel = withProbe(sel, e.payload.probeId);
    else if (e.type === 'preset_selected') sel = withPreset(sel, e.payload.presetId);
    else if (e.type === 'setting_changed' && sel.machine) sel = { ...sel, machine: SETTERS[e.payload.control](sel.machine, e.payload.value) };
    else if (e.type === 'image_frozen') leftFrozen = true;
    else if (e.type === 'image_unfrozen') leftFrozen = false;
  }
  const f = deriveSessionFacts(events);
  const recorded = Object.fromEntries(Object.values(f.measurements).map(m => [m.taskId, { captureId: m.captureId, tool: m.tool, value: m.value, unit: m.unit }]));
  const help: HelpState = { hints: f.hintLevelsUsed, landmarks: f.landmarksRevealed, view: f.targetViewRevealed, answer: f.answerRevealed };
  return { lastSeq, pose, sel, leftFrozen, captures: f.captures, recorded, help, draft };
}

/** Only with the same case version, simulator and a scorer for its rules: never mix versions inside one attempt. */
export const canResume = (a: AttemptRecord, cases: CaseSummary[]) =>
  a.status === 'in_progress' && a.simVersion === SIM_CORE_VERSION && !!scorerFor(a.scoringRulesVersion) && cases.some(c => c.caseId === a.caseId && c.version === a.caseVersion);

export async function resumeAttempt(store: LocalStore, attemptId: string, allowDemo?: boolean): Promise<{ launch: LaunchResult } | { submitted: string }> {
  const a = (await store.listAttempts()).find(x => x.id === attemptId), m = a && getManifest(a.caseId, allowDemo);
  if (!a || !m || !canResume(a, [summarize(m)])) throw new Error('this attempt cannot be continued');
  const events = await store.listEvents(a.id), facts = deriveSessionFacts(events);
  if (facts.submitted) {   // Submit was logged but the app stopped before the result was written: finish exactly that submission.
    if (!a.draft) throw new Error('the submitted answers were not saved');
    const { answers } = a.draft, key = facts.submittedCaptureId;
    const score = scoreSession(await loadGrading(a.caseId, a.caseVersion), facts, answers, key, anatomyFor(a.caseId), a.scoringRulesVersion);
    await store.updateAttempt(a.id, { status: 'submitted', submittedAt: new Date().toISOString(), score: score.total, result: toStoredResult(score, answers, key), draft: undefined });
    return { submitted: a.id };
  }
  return { launch: { attemptId: a.id, scoringRulesVersion: a.scoringRulesVersion, case: summarize(m), playerManifest: m, resume: resumeState(events, a.draft) } };
}
