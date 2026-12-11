import { useRef, useState } from 'react';
import { useDialogFocus } from '../a11y';
import type { GradingManifest, PlayerManifest } from '@usim/case-schema';
import type { ImageFrame } from '@usim/sim-core';
import { useI18n } from '../i18n';
import type { MessageKey } from '../i18n/en';
import { FrameCanvas } from './FrameCanvas';

export interface HelpState { hints: (1 | 2)[]; landmarks: string[]; view: boolean; answer: boolean }
export const NO_HELP: HelpState = { hints: [], landmarks: [], view: false, answer: false };
export type HelpAction = { kind: 'hint'; level: 1 | 2 } | { kind: 'landmark'; landmarkId: string } | { kind: 'view' } | { kind: 'answer' };
export type GradingState = GradingManifest | 'loading' | 'error' | null;

/**
 * Hints and reveals. Every one shows what it will cost BEFORE it is used, and nothing happens until the learner confirms.
 * The costs come from the case's disclosed scoring, so what is shown is what is applied.
 */
export function HelpPanel({ manifest, grading, expert, used, onUse }: { manifest: PlayerManifest; grading: GradingState; expert: ImageFrame | null; used: HelpState; onUse: (a: HelpAction) => void }) {
  const { t, lang } = useI18n();
  const [pending, setPending] = useState<{ action: HelpAction; cost: string } | null>(null);
  const confirmBox = useRef<HTMLDivElement>(null); const opener = useRef<Element | null>(null);
  useDialogFocus(pending !== null, confirmBox, '.help-buttons button:not(:disabled)', opener);
  const { weights, penalties } = manifest.scoring;
  const acq = (fraction: number) => t('help.cost.acq', { percent: Math.round(fraction * 100), points: (fraction * weights.acquisition).toFixed(1), total: weights.acquisition });
  const cost = (a: HelpAction) => a.kind === 'hint' ? acq(a.level === 1 ? penalties.hintLevel1 : penalties.hintLevel2)
    : a.kind === 'landmark' ? acq(penalties.revealLandmark)
    : a.kind === 'view' ? (penalties.revealTargetView >= 1 ? t('help.cost.view', { total: weights.acquisition }) : acq(penalties.revealTargetView))
    : (penalties.revealAnswerForDiagnosis ? t('help.cost.answer', { total: weights.diagnosis }) : t('help.cost.none'));
  if (grading === null || grading === 'loading') return <p role="status" aria-busy="true">{t('help.loading')}</p>;
  if (grading === 'error') return <p role="alert" className="error">{t('help.error')}</p>;

  const hints = lang === 'ar' && grading.i18n?.ar ? grading.i18n.ar.hints : grading.hints;
  const nextLandmark = hints.landmarks.find(l => !used.landmarks.includes(l.landmarkId));
  const buttons: { action: HelpAction | null; label: MessageKey; done: boolean }[] = [
    { action: { kind: 'hint', level: 1 }, label: 'help.hint1', done: used.hints.includes(1) },
    { action: { kind: 'hint', level: 2 }, label: 'help.hint2', done: used.hints.includes(2) },
    { action: nextLandmark ? { kind: 'landmark', landmarkId: nextLandmark.landmarkId } : null, label: 'help.landmark', done: !nextLandmark },
    { action: { kind: 'view' }, label: 'help.targetView', done: used.view },
    { action: { kind: 'answer' }, label: 'help.answer', done: used.answer },
  ];
  const diagnosisLabel = manifest.diagnosisOptions.find(o => o.id === grading.diagnosis.primary.id)?.label ?? grading.diagnosis.primary.label;
  const anything = used.hints.length || used.landmarks.length || used.view || used.answer;
  return (
    <div className="help">
      <p><small>{t('help.intro')}</small></p>
      <ul className="help-buttons">
        {buttons.map(b => <li key={b.label}>
          <button disabled={b.done || pending !== null} onClick={e => { if (b.action) { opener.current = e.currentTarget; setPending({ action: b.action, cost: cost(b.action) }); } }}>{t(b.label)}</button>
          <small> {b.action ? cost(b.action) : t('help.noMore')}</small></li>)}
      </ul>
      {pending && <div role="alertdialog" ref={confirmBox} aria-label={t('help.confirmTitle')} className="confirm">
        <p><strong>{t('help.confirmTitle')}</strong> {pending.cost}</p>
        <button onClick={() => { onUse(pending.action); setPending(null); }}>{t('help.confirmYes')}</button> <button className="link" data-autofocus onClick={() => setPending(null)}>{t('help.confirmCancel')}</button></div>}
      {anything ? <div aria-live="polite"><h3>{t('help.revealed')}</h3><ul dir="auto">
        {used.hints.includes(1) && <li><strong>{t('help.hint1')}:</strong> {hints.level1}</li>}
        {used.hints.includes(2) && <li><strong>{t('help.hint2')}:</strong> {hints.level2}</li>}
        {used.landmarks.map(id => <li key={id}>{hints.landmarks.find(l => l.landmarkId === id)?.text}</li>)}
        {used.answer && <li>{t('help.answerShown', { label: diagnosisLabel })}</li>}</ul>
        {used.view && expert && <div><FrameCanvas frame={expert} label={t('help.targetCaption')} testId="target-view" /><p><small>{t('help.targetNote')}</small></p></div>}</div> : null}
    </div>
  );
}
