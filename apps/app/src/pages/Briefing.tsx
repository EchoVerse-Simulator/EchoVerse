import { useState } from 'react';
import { localizeManifest } from '@usim/case-schema';
import type { CaseSummary } from '../content';
import { useI18n } from '../i18n';
import type { MessageKey } from '../i18n/en';
import { launchCase, type LaunchResult } from '../launch';
import type { LocalStore } from '../store/types';
import { DemoBanner } from './Catalogue';

export function Briefing({ store, summary, onStart, onBack }: { store: LocalStore; summary: CaseSummary; onStart: (l: LaunchResult) => void; onBack: () => void }) {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false); const [error, setError] = useState(false);
  async function start() {
    setBusy(true); setError(false);
    try { onStart(await launchCase(store, summary.caseId)); } catch { setError(true); } finally { setBusy(false); }
  }
  return (
    <main className="card">
      <button className="link" onClick={onBack}>{t('nav.backToCases')}</button>
      <h1 dir="auto">{summary.title}</h1>
      <DemoBanner fidelity={summary.fidelity} unreviewed={summary.isUnreviewedDemo} />
      <p dir="auto"><small>{summary.fidelityNotes}</small></p>
      <h2>{t('briefing.objectives')}</h2>
      <ul dir="auto">{summary.learningObjectives.map(o => <li key={o}>{o}</li>)}</ul>
      {error && <p role="alert" className="error">{t('briefing.error')}</p>}
      <button onClick={start} disabled={busy}>{busy ? t('briefing.starting') : t('briefing.begin')}</button>
    </main>
  );
}

/** Shown after launch, before the workspace opens. Only learner-safe fields exist in the manifest. */
export function ClinicalBriefing({ launch, onBegin }: { launch: LaunchResult; onBegin: () => void }) {
  const { t, lang } = useI18n();
  const m = localizeManifest(launch.playerManifest, lang), b = m.briefing;
  const rows: (readonly [string, string])[] = (['patient', 'presentation', 'history', 'vitals', 'clinicalQuestion', 'protocol'] as const).map(k => [t(`clinical.${k}` as MessageKey), b[k]] as const);
  return (
    <main className="card">
      <h1>{t('clinical.title')}</h1>
      <DemoBanner fidelity={launch.case.fidelity} unreviewed={launch.case.isUnreviewedDemo} />
      <dl>{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd dir="auto">{v}</dd></div>)}</dl>
      <button onClick={onBegin}>{t('clinical.open')}</button>
    </main>
  );
}
