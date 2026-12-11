import { useRef, useState } from 'react';
import { useDialogFocus } from '../a11y';
import { APP_VERSION, detectPlatform } from '../appInfo';
import { LanguageSwitch, useI18n } from '../i18n';
import type { LocalStore } from '../store/types';
import { ProgressBackup } from './ProgressBackup';

export type TextSize = 'normal' | 'large';
export const TEXT_SIZE_SETTING = 'textSize';
export const parseTextSize = (v: string | null): TextSize => (v === 'large' ? 'large' : 'normal');

export function Settings({ store, textSize, onTextSize, onOpenPrivacy, onOpenCredits, onBack, onDeleted }: { store: LocalStore; textSize: TextSize; onTextSize: (s: TextSize) => void; onOpenPrivacy: () => void; onOpenCredits: () => void; onBack: () => void; onDeleted: () => void }) {
  const { t, ltr } = useI18n();
  const [confirming, setConfirming] = useState(false); const [msg, setMsg] = useState<string | null>(null);
  const confirmBox = useRef<HTMLDivElement>(null); useDialogFocus(confirming, confirmBox, 'button[data-delete-all]');
  async function wipe() {
    try { await store.deleteEverything(); setConfirming(false); setMsg(t('settings.deleted')); onDeleted(); }
    catch { setMsg(t('settings.deleteFailed')); }
  }
  function pick(s: TextSize) { onTextSize(s); void store.setSetting(TEXT_SIZE_SETTING, s).catch(() => {}); }
  return (
    <main className="card">
      <button className="link" onClick={onBack}>{t('nav.back')}</button>
      <h1>{t('settings.title')}</h1>
      <h2>{t('settings.language')}</h2>
      <p><LanguageSwitch /></p>
      <h2>{t('settings.display')}</h2>
      <p>{t('settings.textSize')}: <button aria-pressed={textSize === 'normal'} onClick={() => pick('normal')}>{t('settings.textSize.normal')}</button> <button aria-pressed={textSize === 'large'} onClick={() => pick('large')}>{t('settings.textSize.large')}</button></p>
      <h2>{t('settings.privacy')}</h2>
      <p><button onClick={onOpenPrivacy}>{t('settings.privacyOpen')}</button></p>
      <h2>{t('settings.credits')}</h2>
      <p><button onClick={onOpenCredits}>{t('settings.creditsOpen')}</button></p>
      <h2>{t('settings.about')}</h2>
      <dl><div><dt>{t('settings.version')}</dt><dd>{ltr(`${APP_VERSION} (${detectPlatform()})`)}</dd></div></dl>
      <ProgressBackup store={store} />
      <h2>{t('settings.data')}</h2>
      <p>{t('settings.dataText')}</p>
      {!confirming
        ? <button data-delete-all onClick={() => setConfirming(true)}>{t('settings.delete')}</button>
        : <div role="alertdialog" ref={confirmBox} aria-label={t('settings.deleteConfirmLabel')}><p>{t('settings.deleteConfirm')}</p>
            <button onClick={wipe}>{t('settings.deleteYes')}</button> <button className="link" data-autofocus onClick={() => setConfirming(false)}>{t('settings.cancel')}</button></div>}
      <p role="status">{msg}</p>
    </main>
  );
}
