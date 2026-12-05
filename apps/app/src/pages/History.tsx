import type { CaseSummary } from '../content';
import { useI18n, type Lang } from '../i18n';
import type { MessageKey } from '../i18n/en';
import type { AttemptRecord } from '../store/types';

/** Dates use Western digits in both languages (the project rule for numbers); Arabic gets Arabic month names. */
export const formatWhen = (iso: string, lang: Lang) => {
  const d = new Date(iso); if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-u-nu-latn' : 'en', { dateStyle: 'medium', timeStyle: 'short' }).format(d);
};

/** Every attempt on this device, newest first. A submitted attempt can be reopened: its debrief is rebuilt from the saved session. */
export function History({ attempts, cases, onOpen, onBack }: { attempts: AttemptRecord[]; cases: CaseSummary[]; onOpen: (attemptId: string) => void; onBack: () => void }) {
  const { t, lang, ltr } = useI18n();
  const sorted = [...attempts].sort((a, b) => (a.startedAt < b.startedAt ? 1 : a.startedAt > b.startedAt ? -1 : a.id < b.id ? 1 : -1));
  return (
    <main>
      <button className="link" onClick={onBack}>{t('nav.backToCases')}</button>
      <h1>{t('history.title')}</h1>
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
            </li>
          );
        })}
      </ul>
    </main>
  );
}
