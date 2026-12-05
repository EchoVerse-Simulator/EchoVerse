import { useState } from 'react';
import { APP_VERSION, detectPlatform } from '../appInfo';
import { LanguageSwitch, useI18n } from '../i18n';
import type { LocalStore, Profile } from '../store/types';
import { PrivacyNotice } from './PrivacyNotice';

export function Settings({ store, profile, onBack, onDeleted }: { store: LocalStore; profile: Profile; onBack: () => void; onDeleted: () => void }) {
  const { t, ltr } = useI18n();
  const [confirming, setConfirming] = useState(false); const [msg, setMsg] = useState<string | null>(null);
  async function wipe() {
    try { await store.deleteProgress(); setConfirming(false); setMsg(t('settings.deleted')); onDeleted(); }
    catch { setMsg(t('settings.deleteFailed')); }
  }
  return (
    <main className="card">
      <button className="link" onClick={onBack}>{t('nav.back')}</button>
      <h1>{t('settings.title')}</h1>
      <h2>{t('settings.language')}</h2>
      <p><LanguageSwitch /></p>
      <h2>{t('settings.about')}</h2>
      <dl>
        <div><dt>{t('settings.name')}</dt><dd dir="auto">{profile.fullName}</dd></div>
        <div><dt>{t('settings.university')}</dt><dd dir="auto">{profile.universityName}</dd></div>
        <div><dt>{t('settings.number')}</dt><dd dir="auto">{profile.universityNumber}</dd></div>
        <div><dt>{t('settings.version')}</dt><dd>{ltr(`${APP_VERSION} (${detectPlatform()})`)}</dd></div>
      </dl>
      <h2>{t('settings.data')}</h2>
      <p>{t('settings.dataText')}</p>
      {!confirming
        ? <button onClick={() => setConfirming(true)}>{t('settings.delete')}</button>
        : <div role="alertdialog" aria-label={t('settings.deleteConfirmLabel')}><p>{t('settings.deleteConfirm')}</p>
            <button onClick={wipe}>{t('settings.deleteYes')}</button> <button className="link" onClick={() => setConfirming(false)}>{t('settings.cancel')}</button></div>}
      <p role="status">{msg}</p>
      <PrivacyNotice />
    </main>
  );
}
