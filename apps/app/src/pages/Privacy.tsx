import { SUPPORT_ISSUES_ADDRESS } from '../appInfo';
import { useI18n } from '../i18n';
import type { MessageKey } from '../i18n/en';

/** Every statement on this screen is checked against the build by tests (no network code, no collection). Keep them true. */
const ITEMS = ['noData', 'network', 'local', 'unencrypted', 'uninstall', 'medical', 'contact'] as const;

export function PrivacyScreen({ onBack }: { onBack: () => void }) {
  const { t } = useI18n();
  return (
    <main className="card">
      <button className="link" onClick={onBack}>{t('nav.back')}</button>
      <section aria-labelledby="privacy-h" className="notice">
        <h1 id="privacy-h">{t('privacy.title')}</h1>
        <ul>{ITEMS.map(k => <li key={k}><strong>{t(`privacy.${k}.label` as MessageKey)}:</strong> {t(`privacy.${k}.text` as MessageKey, { address: SUPPORT_ISSUES_ADDRESS })}</li>)}</ul>
      </section>
    </main>
  );
}
