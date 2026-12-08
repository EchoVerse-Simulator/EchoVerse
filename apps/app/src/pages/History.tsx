import type { CaseSummary } from '../content';
import { useI18n, type Lang } from '../i18n';
import type { MessageKey } from '../i18n/en';
import { canResume } from '../resume';
import type { AttemptRecord } from '../store/types';

/** Dates use Western digits in both languages (the project rule for numbers); Arabic gets Arabic month names. */
export const formatWhen = (iso: string, lang: Lang) => {
  const d = new Date(iso); if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-u-nu-latn' : 'en', { dateStyle: 'medium', timeStyle: 'short' }).format(d);
};

/** Every attempt on this device, newest first. A submitted attempt opens its debrief; an unfinished one can be continued. */
export function History({ attempts, cases, onOpen, onBack, onResume = () => {}, resumeFailed = false }: { attempts: AttemptRecord[]; cases: CaseSummary[]; onOpen: (attemptId: string) => void; onBack: () => void; onResume?: (attemptId: string) => void; resumeFailed?: boolean }) {
  const { t, lang, ltr } = useI18n();
  const sorted = [...attempts].sort((a, b) => (a.startedAt < b.startedAt ? 1 : a.startedAt > b.startedAt ? -1 : a.id < b.id ? 1 : -1));
  return (
    <main>
      <button className="link" onClick={onBack}>{t('nav.backToCases')}</button>
      <h1>{t('history.title')}</h1>
      {resumeFailed && <p role="alert" className="error">{t('debrief.error')}</p>}
      {sorted.length === 0 && <p>{t('history.empty')}</p>}
      <ul className="list">
        {sorted.map(a => {
          const title = cases.find(c => c.caseId === a.caseId)?.title ?? a.caseId;
          return (
            <li key={a.id} className="card" data-testid="attempt-row">
              <h2 dir="auto">{title}</h2>
              <p>{t('history.started', { date: formatWhen(a.startedAt, lang) })} · <strong>{t(`history.status.${a.status}` as MessageKey)}</strong></p>
              {a.status === 'submitted' && a.result && <p>{t('history.score', { score: a.result.total.toFixed(1), possible: a.result.possible })}</p>}
              <p><small>{t('history.versions', { caseVersion: a.caseVersion, rules: ltr(a.scoringRulesVersion) })}</small></p>
              {a.status === 'submitted' && a.result && <button onClick={() => onOpen(a.id)}>{t('history.viewDebrief')}</button>}
              {a.status === 'in_progress' && (canResume(a, cases) ? <button onClick={() => onResume(a.id)}>{t('history.resume')}</button> : <p><small>{t('history.cannotResume')}</small></p>)}
            </li>
          );
        })}
      </ul>
    </main>
  );
}
