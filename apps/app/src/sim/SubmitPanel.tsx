import type { PlayerManifest } from '@usim/case-schema';
import type { Answers } from '../store/types';
import type { CaptureFact } from '@usim/sim-core';
import { useI18n } from '../i18n';
import type { Recorded } from './MeasurePanel';

/** The last step: choose which saved image to be judged on, say what you found and what you think it is, then submit. Answers cannot be changed afterwards. */
export function SubmitPanel(p: {
  manifest: PlayerManifest; captures: CaptureFact[]; recorded: Record<string, Recorded>; answers: Answers; onAnswers: (a: Answers) => void;
  keyCaptureId: string | null; onKey: (id: string | null) => void; busy: boolean; error: boolean; onSubmit: () => void; onCancel: () => void;
}) {
  const { t, tOr } = useI18n();
  const missing = p.manifest.measurementPrompts.filter(m => !p.recorded[m.taskId]);
  const toggle = (id: string) => p.onAnswers({ ...p.answers, findings: p.answers.findings.includes(id) ? p.answers.findings.filter(x => x !== id) : [...p.answers.findings, id] });
  return (
    <section aria-labelledby="submit-h" className="submit card">
      <h2 id="submit-h">{t('submit.title')}</h2>
      {p.captures.length === 0 ? <p role="alert" className="error">{t('submit.noImages')}</p> :
        <label>{t('submit.keyImage')} <select value={p.keyCaptureId ?? ''} onChange={e => p.onKey(e.target.value || null)} aria-label={t('submit.keyImage')}>
          <option value="">{t('submit.noImageOption')}</option>
          {p.captures.map(c => <option key={c.captureId} value={c.captureId}>{t('submit.imageOption', { id: c.captureId, probe: tOr(`probe.${c.machine.probeId}`, c.machine.probeId), depth: c.machine.depthMm })}</option>)}</select></label>}
      {missing.map(m => <p key={m.taskId} className="warn" dir="auto">{t('submit.missingMeasurement', { task: m.instruction })}</p>)}
      <fieldset><legend>{t('submit.findings')}</legend>
        {p.manifest.findingOptions.map(o => <label key={o.id} className="inline" dir="auto"><input type="checkbox" checked={p.answers.findings.includes(o.id)} onChange={() => toggle(o.id)} /> {o.label}</label>)}</fieldset>
      <fieldset><legend>{t('submit.diagnosis')}</legend>
        {p.manifest.diagnosisOptions.map(o => <label key={o.id} className="inline" dir="auto"><input type="radio" name="diagnosis" checked={p.answers.diagnosisId === o.id} onChange={() => p.onAnswers({ ...p.answers, diagnosisId: o.id })} /> {o.label}</label>)}</fieldset>
      {p.answers.diagnosisId === null && <p><small>{t('submit.needDiagnosis')}</small></p>}
      <p><small>{t('submit.warn')}</small></p>
      {p.error && <p role="alert" className="error">{t('submit.error')}</p>}
      <button onClick={p.onSubmit} disabled={p.busy || p.answers.diagnosisId === null}>{p.busy ? t('submit.working') : t('submit.go')}</button> <button className="link" onClick={p.onCancel} disabled={p.busy}>{t('submit.cancel')}</button>
    </section>
  );
}
