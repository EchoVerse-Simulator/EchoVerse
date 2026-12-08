import { useEffect, useMemo, useState } from 'react';
import { localizeManifest } from '@usim/case-schema';
import { describeFeedback, type Feedback, type MeasurementScore } from '@usim/scoring';
import { TOOLS, type Pt } from '@usim/sim-core';
import { anatomyFor } from '../anatomies';
import { loadDebrief, type DebriefData } from '../debrief';
import { useI18n } from '../i18n';
import type { MessageKey } from '../i18n/en';
import { renderCapture, renderExpertView } from '../submission';
import type { LocalStore } from '../store/types';
import { FrameCanvas } from '../sim/FrameCanvas';
import { DemoBanner } from './Catalogue';

const UNITS = new Set(['mm', 'cm', 'm', 'mm2', 'cm2', 'ml', 'deg', 'ratio']);

export function Debrief({ store, attemptId, onBack, backLabel }: { store: LocalStore; attemptId: string; onBack: () => void; backLabel?: string }) {
  const { t, tOr, tn, lang, ltr } = useI18n();
  const [data, setData] = useState<DebriefData | null>(null); const [failed, setFailed] = useState(false);
  useEffect(() => { let on = true; loadDebrief(store, attemptId).then(d => on && setData(d), () => on && setFailed(true)); return () => { on = false; }; }, [store, attemptId]);
  const anatomy = useMemo(() => (data ? anatomyFor(data.attempt.caseId) : null), [data]);
  const frames = useMemo(() => {
    if (!data || !anatomy) return null;
    const cap = data.facts.captures.find(c => c.captureId === data.result.keyCaptureId) ?? null;
    const acq = data.score.domains.find(d => d.domain === 'acquisition')?.detail as { bestViewId: string | null } | undefined;
    return { mine: cap ? renderCapture(cap, anatomy) : null, expert: renderExpertView(data.grading, anatomy, acq?.bestViewId), cap };
  }, [data, anatomy]);
  if (failed) return <main className="card"><p role="alert" className="error">{t('debrief.error')}</p><button onClick={onBack}>{backLabel ?? t('debrief.back')}</button></main>;
  if (!data || !frames) return <p aria-busy="true">{t('app.loading')}</p>;

  const { manifest: raw, grading: g, facts, score, result, detail } = data, m = localizeManifest(raw, lang);
  const unitLabel = (u: string) => tOr(`unit.${u}`, u), toolLabel = (x: string) => tOr(`tool.${x}`, x);
  const instruction = (id: string) => m.measurementPrompts.find(p => p.taskId === id)?.instruction ?? id;
  const optionLabel = (list: { id: string; label: string }[], id: string) => list.find(o => o.id === id)?.label ?? id;
  const word = (v: string | number) => (typeof v === 'string' && (TOOLS as string[]).includes(v) ? toolLabel(v) : typeof v === 'string' && UNITS.has(v) ? unitLabel(v) : v);   // method and unit codes become words
  const feedbackLine = (f: Feedback) => {
    const params = Object.fromEntries(Object.entries(f.params ?? {}).map(([k, v]) => [k, word(v)])), base = tOr(`feedback.${f.code}`, describeFeedback(f), params as Record<string, string | number>);
    return f.params?.taskId ? `${instruction(String(f.params.taskId))}: ${base}` : base;
  };
  const measDetail = (score.domains.find(d => d.domain === 'measurements')?.detail ?? []) as MeasurementScore[];
  const sep = lang === 'ar' ? '، ' : ', ';
  const num = (n: number) => ltr(n.toFixed(1));
  const exp = g.i18n?.ar && lang === 'ar' ? g.i18n.ar.explanation : g.explanation;
  const mineLines = Object.values(facts.measurements).filter(x => x.captureId === result.keyCaptureId).map(x => x.points as Pt[]);
  const expectedLines = g.measurementTasks.filter(x => x.expectedPointsMm).map(x => x.expectedPointsMm as Pt[]);
  const helpUsed = facts.hintLevelsUsed.length + facts.landmarksRevealed.length > 0 || facts.targetViewRevealed || facts.answerRevealed;
  return (
    <main className="card debrief">
      <h1>{t('debrief.title')}</h1>
      <DemoBanner fidelity={raw.fidelity} unreviewed={raw.reviewStatus !== 'approved'} />
      <p className="banner" role="note">{t('debrief.notOfficial')}</p>
      <h2>{t('debrief.score')}</h2>
      <p className="bigscore" data-testid="total-score">{t('debrief.outOf', { score: score.total.toFixed(1), total: score.possible })}</p>
      {detail === 'unavailable' && <p className="banner" role="note">{t('debrief.detailUnavailable')}</p>}
      <h2>{t('debrief.domains')}</h2>
      <table className="domains"><tbody>{score.domains.filter(d => d.possible > 0).map(d => <tr key={d.domain}>
        <th scope="row">{t(`domain.${d.domain}` as MessageKey)}</th>
        <td><progress max={d.possible} value={d.earned} aria-label={t(`domain.${d.domain}` as MessageKey)} /></td>
        <td data-testid={`domain-${d.domain}`}>{ltr(`${d.earned.toFixed(1)} / ${d.possible}`)}</td></tr>)}</tbody></table>
      {detail !== 'unavailable' && <>
        <h2>{t('debrief.feedback')}</h2>
        {score.feedback.length === 0 ? <p>{t('debrief.feedbackNone')}</p> : <ul dir="auto">{score.feedback.map((f, i) => <li key={i}>{feedbackLine(f)}</li>)}</ul>}
      </>}
      <h2>{t('debrief.measurements')}</h2>
      <table className="meas"><tbody>{g.measurementTasks.map(task => { const d = measDetail.find(x => x.taskId === task.id), mine = facts.measurements[task.id];
        const ref = 'value' in task.reference ? `${task.reference.value}` : `${task.reference.low}–${task.reference.high}`, ok = (v: boolean) => <span aria-label={v ? '✓' : '✗'}>{v ? '✓' : '✗'}</span>;
        return <tr key={task.id}><th scope="row" dir="auto">{instruction(task.id)}</th>
          <td>{t('debrief.yourValue')}: {mine ? `${num(mine.value)} ${unitLabel(mine.unit)}` : t('debrief.notMeasured')}</td>
          <td>{t('debrief.expected')}: {ltr(ref)} {unitLabel(task.unit)} · {t('debrief.tolerance', { tol: task.tolerance.fullBand, unit: unitLabel(task.unit) })}</td>
          <td>{d && <>{t('part.method')} {ok(d.parts.method === 1)} · {t('part.unit')} {ok(d.parts.unit === 1)} · {t('part.placement')} {ok(d.parts.placement >= 0.999)} · {t('part.number')} {ok(d.parts.numeric >= 0.999)}</>}</td></tr>; })}</tbody></table>
      <h2>{t('debrief.images')}</h2>
      <div className="pair">
        <div>{frames.mine ? <FrameCanvas frame={frames.mine} label={t('debrief.yourImage')} lines={mineLines} testId="your-image" /> : <p>{t('debrief.noImage')}</p>}<p><small>{t('debrief.yourCalipers')}</small></p></div>
        <div><FrameCanvas frame={frames.expert} label={t('debrief.expertImage')} lines={expectedLines} testId="expert-image" /><p><small>{t('debrief.expectedCalipers')}</small></p></div>
      </div>
      <h2>{t('debrief.findings')}</h2>
      <p dir="auto">{t('debrief.yourFindings')}: {result.answers.findings.length ? result.answers.findings.map(id => optionLabel(m.findingOptions, id)).join(sep) : t('debrief.none')}</p>
      <p dir="auto">{t('debrief.expectedFindings')}: {g.expectedFindings.map(id => optionLabel(m.findingOptions, id)).join(sep)}</p>
      <h2>{t('debrief.diagnosisTitle')}</h2>
      <p dir="auto">{t('debrief.yourDiagnosis')}: {result.answers.diagnosisId ? optionLabel(m.diagnosisOptions, result.answers.diagnosisId) : t('debrief.none')}</p>
      <p dir="auto">{t('debrief.expectedDiagnosis')}: {optionLabel(m.diagnosisOptions, g.diagnosis.primary.id)}</p>
      <h2>{t('debrief.explanation')}</h2><p dir="auto">{exp}</p>
      <h2>{t('debrief.help')}</h2>
      {!helpUsed ? <p>{t('debrief.helpNone')}</p> : <ul>
        {facts.hintLevelsUsed.length > 0 && <li>{tn('debrief.hintsUsed', facts.hintLevelsUsed.length)}</li>}
        {facts.landmarksRevealed.length > 0 && <li>{tn('debrief.landmarksUsed', facts.landmarksRevealed.length)}</li>}
        {facts.targetViewRevealed && <li>{t('debrief.viewRevealed')}</li>}{facts.answerRevealed && <li>{t('debrief.answerRevealed')}</li>}</ul>}
      <button onClick={onBack}>{backLabel ?? t('debrief.back')}</button>
    </main>
  );
}
