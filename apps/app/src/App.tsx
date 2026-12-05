import { useEffect, useMemo, useState } from 'react';
import { allowDemoContent, listCases, type CaseSummary } from './content';
import { I18nProvider, LanguageSwitch, detectLanguage, useI18n, type Lang } from './i18n';
import type { LaunchResult } from './launch';
import type { Register } from './registration';
import type { AttemptRecord, LocalStore, Profile } from './store/types';
import { Registration } from './pages/Registration';
import { Catalogue } from './pages/Catalogue';
import { Briefing, ClinicalBriefing } from './pages/Briefing';
import { Settings } from './pages/Settings';
import { Workspace } from './pages/Workspace';
import { Debrief } from './pages/Debrief';
import { History } from './pages/History';

type View = { name: 'catalogue' } | { name: 'briefing'; summary: CaseSummary } | { name: 'clinical'; launch: LaunchResult } | { name: 'workspace'; launch: LaunchResult } | { name: 'debrief'; attemptId: string; from?: 'history' } | { name: 'history' } | { name: 'settings' };

function Shell({ store, register, allowDemo, profile, setProfile }: { store: LocalStore; register: Register; allowDemo: boolean; profile: Profile | null; setProfile: (p: Profile) => void }) {
  const { t, lang } = useI18n();
  const [view, setView] = useState<View>({ name: 'catalogue' });
  const [attempts, setAttempts] = useState<AttemptRecord[]>([]);
  const cases = useMemo(() => listCases(allowDemo, lang), [allowDemo, lang]);   // titles and objectives follow the language
  useEffect(() => { if (profile && (view.name === 'catalogue' || view.name === 'history')) { let on = true; store.listAttempts().then(a => on && setAttempts(a), () => {}); return () => { on = false; }; } }, [store, profile, view.name]);

  if (profile === null) return <Registration store={store} register={register} onDone={setProfile} />;
  return (
    <>
      <header className="top"><span>{t('app.name')} <small>{t('app.tagline')}</small></span>
        <span><span dir="auto">{profile.fullName}</span> · <LanguageSwitch /> · <button className="link" onClick={() => setView({ name: 'history' })}>{t('nav.history')}</button> · <button className="link" onClick={() => setView({ name: 'settings' })}>{t('nav.settings')}</button></span></header>
      {view.name === 'catalogue' && <Catalogue cases={cases} attempts={attempts} onOpen={summary => setView({ name: 'briefing', summary })} />}
      {view.name === 'briefing' && <Briefing store={store} summary={cases.find(c => c.caseId === view.summary.caseId) ?? view.summary} onBack={() => setView({ name: 'catalogue' })} onStart={launch => setView({ name: 'clinical', launch })} />}
      {view.name === 'clinical' && <ClinicalBriefing launch={view.launch} onBegin={() => setView({ name: 'workspace', launch: view.launch })} />}
      {view.name === 'workspace' && <Workspace store={store} launch={view.launch} onFinished={attemptId => setView({ name: 'debrief', attemptId })} />}
      {view.name === 'history' && <History attempts={attempts} cases={cases} onOpen={attemptId => setView({ name: 'debrief', attemptId, from: 'history' })} onBack={() => setView({ name: 'catalogue' })} />}
      {view.name === 'debrief' && <Debrief store={store} attemptId={view.attemptId} backLabel={view.from === 'history' ? t('history.backToHistory') : undefined} onBack={() => setView(view.from === 'history' ? { name: 'history' } : { name: 'catalogue' })} />}
      {view.name === 'settings' && <Settings store={store} profile={profile} onBack={() => setView({ name: 'catalogue' })} onDeleted={() => setAttempts([])} />}
    </>
  );
}

export default function App({ store, register, allowDemo = allowDemoContent() }: { store: LocalStore; register: Register; allowDemo?: boolean }) {
  const [profile, setProfile] = useState<Profile | null | undefined>(undefined);   // undefined = still reading local storage
  const [lang, setLang] = useState<Lang | undefined>(undefined);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    let on = true;
    Promise.all([store.getProfile(), store.getSetting('language')]).then(([p, l]) => {
      if (!on) return; setProfile(p); setLang(l === 'ar' || l === 'en' ? l : detectLanguage(typeof navigator === 'undefined' ? [] : navigator.languages));
    }, () => { if (on) { setLoadError(true); setLang(detectLanguage(typeof navigator === 'undefined' ? [] : navigator.languages)); } });
    return () => { on = false; };
  }, [store]);

  if (lang === undefined) return <p aria-busy="true">…</p>;
  return (
    <I18nProvider initial={lang} onChange={l => { void store.setSetting('language', l).catch(() => {}); }}>
      <Body loadError={loadError} profile={profile} store={store} register={register} allowDemo={allowDemo} setProfile={setProfile} />
    </I18nProvider>
  );
}

function Body({ loadError, profile, store, register, allowDemo, setProfile }: { loadError: boolean; profile: Profile | null | undefined; store: LocalStore; register: Register; allowDemo: boolean; setProfile: (p: Profile) => void }) {
  const { t } = useI18n();
  if (loadError) return <main className="card"><h1>{t('app.storageUnavailable.title')}</h1><p role="alert" className="error">{t('app.storageUnavailable.body')}</p></main>;
  if (profile === undefined) return <p aria-busy="true">{t('app.loading')}</p>;
  return <Shell store={store} register={register} allowDemo={allowDemo} profile={profile} setProfile={setProfile} />;
}
