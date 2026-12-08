import { lazy, Suspense, useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { SyntheticPhantomSource, TOOL_UNITS, deriveSessionFacts, imagePlane, measure, poseFromState, probeById, setDepth, setFrequency, setGain, toSettings, type CaptureFact, type Command, type ImageFrame, type MachineState, type MeasureUnit, type ProbeState, type Pt, type Tool } from '@usim/sim-core';
import { localizeManifest, type GradingManifest } from '@usim/case-schema';
import { anatomyFor } from '../anatomies';
import { loadGrading } from '../content';
import { defaultKeyCaptureId, renderExpertView, scoreSession, toStoredResult } from '../submission';
import { useI18n } from '../i18n';
import type { LaunchResult } from '../launch';
import type { Answers, LocalStore } from '../store/types';
import { DemoBanner } from './Catalogue';
import { ImageViewport } from '../sim/ImageViewport';
import { MachineControls, type MachineHandlers, type Selection } from '../sim/MachineControls';
import { ProbeControls } from '../sim/ProbeControls';
import { HelpPanel, NO_HELP, type GradingState, type HelpAction, type HelpState } from '../sim/HelpPanel';
import { SubmitPanel } from '../sim/SubmitPanel';
import { MeasureOverlay } from '../sim/MeasureOverlay';
import { MeasurePanel, type Recorded } from '../sim/MeasurePanel';
import { emptyCalipers, movePoint, placePoint, undoPoint, type Calipers } from '../sim/calipers';
import { keyToAction } from '../sim/keymap';
import { withPreset, withProbe } from '../resume';
import { SessionRecorder } from '../sim/recorder';
import { useProbe } from '../sim/useProbe';

interface Frozen { frame: ImageFrame; pose: ProbeState; machine: MachineState; captureId: string | null }
const poseOf = (p: ProbeState) => ({ xMm: p.xMm, zMm: p.zMm, rotateDeg: p.rotateDeg, tiltDeg: p.tiltDeg, rockDeg: p.rockDeg, pressure: p.pressure });
const machineOf = (m: MachineState) => ({ probeId: m.probeId, presetId: m.presetId, depthMm: m.depthMm, gain: m.gain, frequencyMHz: m.frequencyMHz });
const FROZEN_HEIGHT = { normal: 384, low: 192 };   // more pixels while frozen: calipers deserve finer placement than the live view

const ScenePanel = lazy(() => import('../sim/ScenePanel'));   // keeps three.js out of the first-run and catalogue screens

export function Workspace({ store, launch, flushIntervalMs = 1000, onFinished = () => {} }: { store: LocalStore; launch: LaunchResult; flushIntervalMs?: number; onFinished?: (attemptId: string) => void }) {
  const { t, lang } = useI18n();
  const resumed = launch.resume;   // set when an unfinished attempt is being continued
  const { state, command, reset } = useProbe(resumed?.pose);
  const [low, setLow] = useState(false);
  // Nothing is pre-selected: choosing the probe and preset is part of the exercise (and of the grade).
  const [sel, setSel] = useState<Selection>(resumed?.sel ?? { probeId: null, presetId: null, machine: null });
  const manifest = useMemo(() => localizeManifest(launch.playerManifest, lang), [launch.playerManifest, lang]);
  const { availableProbes, availablePresets, measurementPrompts } = manifest;
  const anatomy = useMemo(() => anatomyFor(launch.case.caseId), [launch.case.caseId]);
  const source = useMemo(() => new SyntheticPhantomSource(anatomy), [anatomy]);
  const [frozen, setFrozen] = useState<Frozen | null>(null);
  const [calipers, setCalipers] = useState<Calipers>(emptyCalipers('distance'));
  const [unit, setUnit] = useState<MeasureUnit>('mm');
  const [taskId, setTaskId] = useState(measurementPrompts[0]?.taskId ?? '');
  const [recorded, setRecorded] = useState<Record<string, Recorded>>(resumed?.recorded ?? {});
  const captureCount = useRef(Math.max(0, ...(resumed?.captures ?? []).map(c => Number(c.captureId.slice(3)) || 0)));
  const [captures, setCaptures] = useState<CaptureFact[]>(resumed?.captures ?? []);
  // help: hints and reveals (each one is recorded, costs what the case disclosed, and only after the learner confirms)
  const [helpOpen, setHelpOpen] = useState(false);
  const [grading, setGrading] = useState<GradingState>(null);
  const [help, setHelp] = useState<HelpState>(resumed?.help ?? NO_HELP);
  // submission
  const [submitOpen, setSubmitOpen] = useState(false);
  const [answers, setAnswers] = useState<Answers>(resumed?.draft?.answers ?? { findings: [], diagnosisId: null });
  const [keyChoice, setKeyChoice] = useState<string | null | undefined>(resumed?.draft?.keyChoice);   // undefined = the default choice
  const [submitting, setSubmitting] = useState(false); const [submitError, setSubmitError] = useState(false);
  const submitLogged = useRef(false);

  const recorder = useMemo(() => new SessionRecorder(events => store.appendEvents(launch.attemptId, events), undefined, resumed?.lastSeq, resumed?.pose), [store, launch.attemptId, resumed]);   // the on-device session log
  const firstDraft = useRef({ answers, keyChoice });
  useEffect(() => {   // keep the choices made so far, so they survive leaving the workspace
    if (answers === firstDraft.current.answers && keyChoice === firstDraft.current.keyChoice) return;
    void store.saveDraft(launch.attemptId, { answers, keyChoice }).catch(() => {});
  }, [answers, keyChoice, store, launch.attemptId]);
  const opened = useRef(false);
  useEffect(() => {
    if (!opened.current) {
      opened.current = true; recorder.record({ type: 'workspace_opened', payload: {} });
      if (resumed?.leftFrozen) recorder.record({ type: 'image_unfrozen', payload: {} });   // a continued attempt opens live
    }
    const tick = setInterval(() => { void recorder.flush(); }, flushIntervalMs);
    const onHide = () => { if (document.visibilityState === 'hidden') void recorder.flush(); };
    const onPageHide = () => { void recorder.flush(); };
    document.addEventListener('visibilitychange', onHide); window.addEventListener('pagehide', onPageHide);
    return () => { clearInterval(tick); document.removeEventListener('visibilitychange', onHide); window.removeEventListener('pagehide', onPageHide); void recorder.flush(); };
  }, [recorder, flushIntervalMs, resumed]);
  useEffect(() => { recorder.recordPose(state); }, [state, recorder]);

  const gradingRequested = useRef(false), alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  useEffect(() => {   // the answer key is fetched only when the learner asks for help; one request, and a retry only after a failure
    if (!helpOpen || gradingRequested.current) return; gradingRequested.current = true; setGrading('loading');
    loadGrading(launch.case.caseId, launch.case.version).then(g => { if (alive.current) setGrading(g); }, () => { gradingRequested.current = false; if (alive.current) setGrading('error'); });
  }, [helpOpen, launch.case.caseId, launch.case.version]);
  const expert = useMemo(() => (help.view && grading && typeof grading === 'object' ? renderExpertView(grading, anatomy) : null), [help.view, grading, anatomy]);
  const applyHelp = (a: HelpAction) => {
    if (a.kind === 'hint') { if (help.hints.includes(a.level)) return; recorder.record({ type: 'hint_used', payload: { level: a.level } }); setHelp(h => ({ ...h, hints: [...h.hints, a.level] })); }
    else if (a.kind === 'landmark') { if (help.landmarks.includes(a.landmarkId)) return; recorder.record({ type: 'landmark_revealed', payload: { landmarkId: a.landmarkId } }); setHelp(h => ({ ...h, landmarks: [...h.landmarks, a.landmarkId] })); }
    else if (a.kind === 'view') { if (help.view) return; recorder.record({ type: 'target_view_revealed', payload: {} }); setHelp(h => ({ ...h, view: true })); }
    else { if (help.answer) return; recorder.record({ type: 'answer_revealed', payload: {} }); setHelp(h => ({ ...h, answer: true })); }
  };

  const withMachine = (fn: (m: MachineState) => MachineState, control: 'depthMm' | 'gain' | 'frequencyMHz') => {
    const m = sel.machine; if (!m) return;
    const next = fn(m); if (next[control] === m[control]) return;
    recorder.record({ type: 'setting_changed', payload: { control, value: next[control] } });
    setSel({ ...sel, machine: next });
  };
  const handlers: MachineHandlers = {
    onProbe: id => {
      if (!availableProbes.includes(id)) return;
      recorder.record({ type: 'probe_selected', payload: { probeId: id } });
      setSel(withProbe(sel, id));
    },
    onPreset: id => {
      if (!availablePresets.includes(id)) return;
      recorder.record({ type: 'preset_selected', payload: { presetId: id } });
      setSel(withPreset(sel, id));
    },
    onDepth: v => withMachine(m => setDepth(m, v), 'depthMm'),
    onGain: v => withMachine(m => setGain(m, v), 'gain'),
    onFrequency: v => withMachine(m => setFrequency(m, v), 'frequencyMHz'),
  };

  // --- freeze / save / measure ---
  const freeze = () => {
    const m = sel.machine; if (!m || frozen) return;
    const spec = probeById(m.probeId), plane = imagePlane(poseFromState(state, anatomy.skinY), spec);
    const frame = source.render(plane, spec, toSettings(m), low ? FROZEN_HEIGHT.low : FROZEN_HEIGHT.normal);
    recorder.recordPose(state);                                   // make sure the pose at the moment of freezing is on record first
    recorder.record({ type: 'image_frozen', payload: {} });
    setFrozen({ frame, pose: state, machine: m, captureId: null }); setCalipers(emptyCalipers(calipers.tool));
  };
  const unfreeze = () => { if (!frozen) return; recorder.record({ type: 'image_unfrozen', payload: {} }); setFrozen(null); setCalipers(emptyCalipers(calipers.tool)); };
  /** Saves the frozen image once (idempotent) and returns its id. A saved image is described by pose + machine, so it can be re-rendered. */
  const ensureCapture = (): string | null => {
    if (!frozen) return null; if (frozen.captureId) return frozen.captureId;
    const id = `cap${++captureCount.current}`;
    recorder.record({ type: 'image_captured', payload: { captureId: id, pose: poseOf(frozen.pose), machine: machineOf(frozen.machine) } });
    setCaptures(c => [...c, { captureId: id, pose: frozen.pose, machine: frozen.machine }]);
    setFrozen({ ...frozen, captureId: id }); return id;
  };
  const chooseTool = (t: Tool) => { setCalipers(emptyCalipers(t)); setUnit(TOOL_UNITS[t][0]!); };
  const recordMeasurement = () => {
    if (!frozen || !taskId) return;
    const pts = calipers.points as Pt[]; let value: number;
    try { value = measure(calipers.tool, pts, unit); } catch { return; }     // incomplete or degenerate: nothing to record
    const captureId = ensureCapture(); if (!captureId) return;
    recorder.record({ type: 'measurement_recorded', payload: { captureId, taskId, tool: calipers.tool, points: pts, value, unit } });
    setRecorded(r => ({ ...r, [taskId]: { captureId, tool: calipers.tool, value, unit } }));   // latest per task is the one that counts
    setCalipers(emptyCalipers(calipers.tool));
  };
  const measuredCaptureIds = new Set(Object.values(recorded).map(r => r.captureId));
  const defaultKey = ([...captures].reverse().find(c => measuredCaptureIds.has(c.captureId)) ?? captures[captures.length - 1])?.captureId ?? null;
  const keyCaptureId = keyChoice === undefined ? defaultKey : keyChoice;
  /** Scores from the recorded session (not from what is on screen), then writes the submission, the result and the closing event. */
  async function submit() {
    setSubmitting(true); setSubmitError(false);
    try {
      if (!(await recorder.flush())) throw new Error('session log not saved');                    // everything the learner did is now on the device
      const facts = deriveSessionFacts(await store.listEvents(launch.attemptId));
      const key = facts.captures.some(c => c.captureId === keyCaptureId) ? keyCaptureId : defaultKeyCaptureId(facts);
      const score = scoreSession(await loadGrading(launch.case.caseId, launch.case.version), facts, answers, key, anatomy, launch.scoringRulesVersion);   // pure: nothing is written if this fails
      await store.saveDraft(launch.attemptId, { answers, keyChoice });   // so an interrupted submission can be finished later
      if (!submitLogged.current) { recorder.record({ type: 'case_submitted', payload: { captureId: key } }); submitLogged.current = true; }
      if (!(await recorder.flush())) throw new Error('session log not saved');
      await store.updateAttempt(launch.attemptId, { status: 'submitted', submittedAt: new Date().toISOString(), score: score.total, result: toStoredResult(score, answers, key), draft: undefined });
      onFinished(launch.attemptId);
    } catch { setSubmitError(true); } finally { setSubmitting(false); }
  }
  const move: (c: Command, a: number) => void = (c, a) => { if (!frozen) command(c, a); };   // locked while frozen
  const doReset = () => { if (!frozen) reset(); };

  const onKey = (e: KeyboardEvent) => {
    const t = e.target as HTMLElement;
    if (t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA') return; // never steal typing or slider/menu keys
    if (e.target !== e.currentTarget && t.tagName === 'BUTTON' && (e.key === 'Enter' || e.key === ' ')) return;
    if (e.key === 'f' || e.key === 'F') { e.preventDefault(); if (frozen) unfreeze(); else freeze(); return; }
    const a = keyToAction(e.key, e.shiftKey); if (!a) return; e.preventDefault(); move(a.cmd, a.amount);
  };
  const spec = sel.machine ? probeById(sel.machine.probeId) : null;
  return (
    <main className="workspace" tabIndex={0} onKeyDown={onKey} aria-label={t('workspace.aria')}>
      <h1 dir="auto">{manifest.title}</h1>
      <DemoBanner fidelity={launch.case.fidelity} unreviewed={launch.case.isUnreviewedDemo} />
      <p dir="auto"><strong>{t('workspace.task')}</strong> {manifest.briefing.clinicalQuestion}</p>
      <label><input type="checkbox" checked={low} onChange={e => setLow(e.target.checked)} /> {t('workspace.lowPerf')}</label>
      <div className="grid">
        <Suspense fallback={<div className="scene" aria-busy="true">{t('scene.loading')}</div>}>
          <ScenePanel probe={state} spec={spec} depthMm={sel.machine?.depthMm ?? 120} onCommand={move} lowPerformance={low} />
        </Suspense>
        <div>
          <ImageViewport probe={state} machine={sel.machine} lowPerformance={low} frozen={frozen?.frame ?? null}>
            {frozen && <MeasureOverlay frame={frozen.frame} calipers={calipers} onPlace={p => setCalipers(c => placePoint(c, p))} onMove={(i, p) => setCalipers(c => movePoint(c, i, p))} onUndo={() => setCalipers(c => undoPoint(c))} />}
          </ImageViewport>
          <div className="freezebar">
            <button aria-pressed={frozen !== null} aria-keyshortcuts="F" onClick={frozen ? unfreeze : freeze} disabled={!sel.machine}>{frozen ? t('freeze.unfreeze') : t('freeze.freeze')} <kbd dir="ltr">F</kbd></button>
            <button onClick={() => { ensureCapture(); }} disabled={!frozen || frozen.captureId !== null}>{t('freeze.save')}</button>
            <span role="status">{frozen ? (frozen.captureId ? t('freeze.statusSaved', { id: frozen.captureId }) : t('freeze.statusFrozen')) : ''}</span>
          </div>
        </div>
      </div>
      <MachineControls availableProbes={availableProbes} availablePresets={availablePresets} sel={sel} h={handlers} disabled={frozen !== null} />
      <MeasurePanel frozen={frozen !== null} calipers={calipers} unit={unit} prompts={measurementPrompts} taskId={taskId} recorded={recorded}
        onTool={chooseTool} onUnit={setUnit} onTask={setTaskId} onUndo={() => setCalipers(c => undoPoint(c))} onClear={() => setCalipers(c => emptyCalipers(c.tool))} onRecord={recordMeasurement} />
      <ProbeControls state={state} onCommand={move} onReset={doReset} disabled={frozen !== null} />
      <section aria-labelledby="help-h" className="helpsec">
        <h2 id="help-h">{t('help.title')}</h2>
        <button aria-expanded={helpOpen} onClick={() => setHelpOpen(o => !o)}>{t('help.title')}</button>
        {helpOpen && <HelpPanel manifest={manifest} grading={grading} expert={expert} used={help} onUse={applyHelp} />}
      </section>
      {!submitOpen && <p><button onClick={() => setSubmitOpen(true)}>{t('submit.open')}</button></p>}
      {submitOpen && <SubmitPanel manifest={manifest} captures={captures} recorded={recorded} answers={answers} onAnswers={setAnswers} keyCaptureId={keyCaptureId} onKey={setKeyChoice}
        busy={submitting} error={submitError} onSubmit={submit} onCancel={() => { setSubmitOpen(false); setSubmitError(false); }} />}
    </main>
  );
}
