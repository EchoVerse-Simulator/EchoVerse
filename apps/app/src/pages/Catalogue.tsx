import type { CaseSummary } from '../content';
import { useI18n } from '../i18n';
import type { MessageKey } from '../i18n/en';
import type { AttemptRecord } from '../store/types';

export function DemoBanner({ fidelity, unreviewed }: { fidelity: string; unreviewed: boolean }) {
  const { t } = useI18n();
  if (!unreviewed && fidelity !== 'synthetic') return null;
  return <p className="banner" role="note"><strong>{t('demo.label')}</strong> {fidelity === 'synthetic' ? `${t('demo.synthetic')} ` : ''}{unreviewed ? t('demo.unreviewed') : ''}</p>;
}

export function Catalogue({ cases, attempts, onOpen }: { cases: CaseSummary[]; attempts: AttemptRecord[]; onOpen: (c: CaseSummary) => void }) {
  const { t, tOr, tn } = useI18n();
  const status = (list: AttemptRecord[]) => {
    if (list.length === 0) return t('catalogue.notStarted');
    const done = list.filter(a => a.status === 'submitted');
    if (done.length === 0) return t('catalogue.inProgress');
    const best = Math.max(...done.map(a => a.score ?? 0));
    return tn('catalogue.completed', done.length, { score: best.toFixed(1) });
  };
  return (
    <main>
      <h1>{t('catalogue.title')}</h1>
      {cases.length === 0 && <p>{t('catalogue.empty')}</p>}
      <ul className="list">
        {cases.map(c => (
          <li key={c.caseId} className="card">
            <h2 dir="auto">{c.title}</h2>
            <p dir="auto">{t('catalogue.meta', { specialty: c.specialty, difficulty: tOr(`difficulty.${c.difficulty}`, c.difficulty), fidelity: tOr(`fidelity.${c.fidelity}`, c.fidelity) })}</p>
            <p><small>{t('catalogue.progress', { status: status(attempts.filter(a => a.caseId === c.caseId)) })}</small></p>
            <DemoBanner fidelity={c.fidelity} unreviewed={c.isUnreviewedDemo} />
            <button onClick={() => onOpen(c)}>{t('catalogue.viewBriefing')}</button>
          </li>
        ))}
      </ul>
    </main>
  );
}
