import { useEffect, useMemo, useRef, useState } from 'react';
import { focusNewScreen, skipToMain } from './a11y';
import { allowDemoContent, listCases, type CaseSummary } from './content';
import { I18nProvider, LanguageSwitch, detectLanguage, useI18n, type Lang } from './i18n';
import type { LaunchResult } from './launch';
import type { AttemptRecord, LocalStore } from './store/types';
import { NOTICE_SETTING, FIRST_LAUNCH_NOTICE_VERSION, noticeIsDue } from './firstLaunchNotice';
import { Catalogue } from './pages/Catalogue';
import { Briefing, ClinicalBriefing } from './pages/Briefing';
import { Settings, TEXT_SIZE_SETTING, parseTextSize, type TextSize } from './pages/Settings';
import { Workspace } from './pages/Workspace';
import { Debrief } from './pages/Debrief';
import { History } from './pages/History';
import { FirstLaunchNotice } from './pages/FirstLaunchNotice';
import { resumeAttempt } from './resume';
import { PrivacyScreen } from './pages/Privacy';
import { CreditsScreen } from './pages/Credits';
import { ErrorBoundary } from './ErrorBoundary';

type View = { name: 'catalogue' } | { name: 'briefing'; summary: CaseSummary } | { name: 'clinical'; launch: LaunchResult } | { name: 'workspace'; launch: LaunchResult } | { name: 'debrief'; attemptId: string; from?: 'history' } | { name: 'history' } | { name: 'settings' } | { name: 'privacy' } | { name: 'credits' };

function Shell({ store, allowDemo, noticeDue, onNoticeDismissed, textSize, onTextSize, onDeleted }: { store: LocalStore; allowDemo: boolean; noticeDue: boolean; onNoticeDismissed: () => void; textSize: TextSize; onTextSize: (s: TextSize) => void; onDeleted: () => void }) {
  const { t, lang } = useI18n();
  const [view, setView] = useState<View>({ name: 'catalogue' });
  const [attempts, setAttempts] = useState<AttemptRecord[]>([]);
  const [resumeFailed, setResumeFailed] = useState(false);
  const resume = (attemptId: string) => {
    setResumeFailed(false);
    resumeAttempt(store, attemptId, allowDemo).then(r => setView('launch' in r ? { name: 'workspace', launch: r.launch } : { name: 'debrief', attemptId: r.submitted, from: 'history' }), () => setResumeFailed(true));
  };
  const firstScreen = useRef(true);   // the first screen of a session is not announced by moving focus
  useEffect(() => { if (firstScreen.current) { firstScreen.current = false; return; } return focusNewScreen(t('app.name')); }, [view.name, noticeDue]);   // eslint-disable-line react-hooks/exhaustive-deps
  const cases = useMemo(() => listCases(allowDemo, lang), [allowDemo, lang]);   // titles and objectives follow the language
  useEffect(() => { if (!noticeDue && (view.name === 'catalogue' || view.name === 'history')) { let on = true; store.listAttempts().then(a => on && setAttempts(a), () => {}); return () => { on = false; }; } }, [store, noticeDue, view.name]);

  return (
    <>
      <button className="skip" onClick={skipToMain}>{t('a11y.skip')}</button>   {/* a button, not a link: the app has no links at all (see the credits test) */}
      <header className="top"><span>{t('app.name')} <small>{t('app.tagline')}</small></span>
        <nav aria-label={t('a11y.nav')}><LanguageSwitch />{!noticeDue && <> · <button className="link" onClick={() => { setResumeFailed(false); setView({ name: 'history' }); }}>{t('nav.history')}</button> · <button className="link" onClick={() => setView({ name: 'settings' })}>{t('nav.settings')}</button></>}</nav></header>
      {noticeDue && <FirstLaunchNotice onDismiss={onNoticeDismissed} />}
      {!noticeDue && <>
        {view.name === 'catalogue' && <Catalogue cases={cases} attempts={attempts} onOpen={summary => setView({ name: 'briefing', summary })} />}
        {view.name === 'briefing' && <Briefing store={store} summary={cases.find(c => c.caseId === view.summary.caseId) ?? view.summary} onBack={() => setView({ name: 'catalogue' })} onStart={launch => setView({ name: 'clinical', launch })} />}
        {view.name === 'clinical' && <ClinicalBriefing launch={view.launch} onBegin={() => setView({ name: 'workspace', launch: view.launch })} />}
        {view.name === 'workspace' && <Workspace store={store} launch={view.launch} onFinished={attemptId => setView({ name: 'debrief', attemptId })} />}
        {view.name === 'history' && <History attempts={attempts} cases={cases} onOpen={attemptId => setView({ name: 'debrief', attemptId, from: 'history' })} onBack={() => setView({ name: 'catalogue' })} onResume={resume} resumeFailed={resumeFailed} />}
        {view.name === 'debrief' && <Debrief store={store} attemptId={view.attemptId} backLabel={view.from === 'history' ? t('history.backToHistory') : undefined} onBack={() => setView(view.from === 'history' ? { name: 'history' } : { name: 'catalogue' })} />}
        {view.name === 'settings' && <Settings store={store} textSize={textSize} onTextSize={onTextSize} onOpenPrivacy={() => setView({ name: 'privacy' })} onOpenCredits={() => setView({ name: 'credits' })} onBack={() => setView({ name: 'catalogue' })} onDeleted={() => { setAttempts([]); setView({ name: 'catalogue' }); onDeleted(); }} />}
        {view.name === 'privacy' && <PrivacyScreen onBack={() => setView({ name: 'settings' })} />}
        {view.name === 'credits' && <CreditsScreen onBack={() => setView({ name: 'settings' })} />}
      </>}
    </>
  );
}

const systemLanguages = () => (typeof navigator === 'undefined' ? [] : navigator.languages);

export default function App({ store, allowDemo = allowDemoContent() }: { store: LocalStore; allowDemo?: boolean }) {
  const [boot, setBoot] = useState<{ lang: Lang; noticeDue: boolean; textSize: TextSize } | undefined>(undefined);   // undefined = still reading local settings
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    let on = true;
    Promise.all([store.getSetting('language'), store.getSetting(NOTICE_SETTING), store.getSetting(TEXT_SIZE_SETTING)]).then(([l, n, ts]) => {
      if (on) setBoot({ lang: l === 'ar' || l === 'en' ? l : detectLanguage(systemLanguages()), noticeDue: noticeIsDue(n), textSize: parseTextSize(ts) });
    }, () => { if (on) { setLoadError(true); setBoot({ lang: detectLanguage(systemLanguages()), noticeDue: false, textSize: 'normal' }); } });
    return () => { on = false; };
  }, [store]);

  if (boot === undefined) return <p aria-busy="true">…</p>;
  return (
    <I18nProvider initial={boot.lang} onChange={l => { void store.setSetting('language', l).catch(() => {}); }}>
      <Body loadError={loadError} store={store} allowDemo={allowDemo} initialNoticeDue={boot.noticeDue} initialTextSize={boot.textSize} />
    </I18nProvider>
  );
}

function Body({ loadError, store, allowDemo, initialNoticeDue, initialTextSize }: { loadError: boolean; store: LocalStore; allowDemo: boolean; initialNoticeDue: boolean; initialTextSize: TextSize }) {
  const { t } = useI18n();
  const [noticeDue, setNoticeDue] = useState(initialNoticeDue); const [textSize, setTextSize] = useState(initialTextSize);
  useEffect(() => { document.documentElement.dataset.textSize = textSize; }, [textSize]);
  if (loadError) return <main className="card"><h1>{t('app.storageUnavailable.title')}</h1><p role="alert" className="error">{t('app.storageUnavailable.body')}</p></main>;
  const dismiss = () => { setNoticeDue(false); void store.setSetting(NOTICE_SETTING, String(FIRST_LAUNCH_NOTICE_VERSION)).catch(() => {}); };
  return <ErrorBoundary><Shell store={store} allowDemo={allowDemo} noticeDue={noticeDue} onNoticeDismissed={dismiss} textSize={textSize} onTextSize={setTextSize} onDeleted={() => { setNoticeDue(true); setTextSize('normal'); }} /></ErrorBoundary>;
}
