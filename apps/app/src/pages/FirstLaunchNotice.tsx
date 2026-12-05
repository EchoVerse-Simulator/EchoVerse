import { useState } from 'react';
import { useI18n } from '../i18n';
import { PrivacyScreen } from './Privacy';

const POINTS = ['notice.collects', 'notice.network', 'notice.local', 'notice.medical'] as const;

/** Shown once. Not a consent gate: nothing to tick, nothing to scroll; one button dismisses it. */
export function FirstLaunchNotice({ onDismiss }: { onDismiss: () => void }) {
  const { t } = useI18n(); const [full, setFull] = useState(false);
  if (full) return <PrivacyScreen onBack={() => setFull(false)} />;
  return (
    <main className="card" role="region" aria-labelledby="notice-h">
      <h1 id="notice-h">{t('notice.title')}</h1>
      <ul>{POINTS.map(k => <li key={k}>{t(k)}</li>)}</ul>
      <p><button className="link" onClick={() => setFull(true)}>{t('notice.readPrivacy')}</button></p>
      <button onClick={onDismiss}>{t('notice.ok')}</button>
    </main>
  );
}
