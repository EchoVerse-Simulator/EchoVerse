import { CONSENT_VERSION, RETENTION_YEARS } from '@usim/registration-schema';
import { useI18n } from '../i18n';
import type { MessageKey } from '../i18n/en';

/** The notice text is versioned: change the wording => change CONSENT_VERSION (a test checks they stay in step). */
export const NOTICE_VERSION = CONSENT_VERSION;
const ITEMS = ['what', 'why', 'where', 'stays', 'who', 'retention', 'device', 'rights'] as const;

export function PrivacyNotice() {
  const { t, tn } = useI18n();
  // Set at build time (release builds refuse to build without them). The fallbacks only appear in development and tests.
  const controller = import.meta.env.VITE_CONTROLLER_NAME || 'the app developer';
  const contact = import.meta.env.VITE_PRIVACY_CONTACT || 'the app developer (contact details must be added before release)';
  const text = (k: (typeof ITEMS)[number]) => k === 'retention' ? tn('privacy.retention.text', RETENTION_YEARS) : t(`privacy.${k}.text` as MessageKey, { controller, contact });
  return (
    <section aria-labelledby="privacy-h" className="notice">
      <h2 id="privacy-h">{t('privacy.title')} <small>({t('privacy.version', { version: NOTICE_VERSION })})</small></h2>
      <ul>{ITEMS.map(k => <li key={k}><strong>{t(`privacy.${k}.label` as MessageKey)}:</strong> {text(k)}</li>)}</ul>
    </section>
  );
}
