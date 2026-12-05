import { useRef, useState, type FormEvent } from 'react';
import { CONSENT_VERSION, validateForm, type FormErrorCode, type FormField, type RegistrationRequest } from '@usim/registration-schema';
import { APP_VERSION, detectPlatform } from '../appInfo';
import { LanguageSwitch, useI18n } from '../i18n';
import type { MessageKey } from '../i18n/en';
import { RegistrationError, type Register, type RegistrationFailure } from '../registration';
import type { LocalStore, Profile } from '../store/types';
import { PrivacyNotice } from './PrivacyNotice';

/** First-run gate. The app does not open until this succeeds once; after that it never needs the internet. */
export function Registration({ store, register, onDone }: { store: LocalStore; register: Register; onDone: (p: Profile) => void }) {
  const { t, tOr } = useI18n();
  const [v, setV] = useState({ fullName: '', universityName: '', universityNumber: '' });
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<FormField, FormErrorCode>>>({});
  const [failure, setFailure] = useState<RegistrationFailure | 'storage' | null>(null);
  const [busy, setBusy] = useState(false);
  const form = useRef<HTMLFormElement>(null);

  async function submit(e: FormEvent) {
    e.preventDefault(); setFailure(null);
    const r = validateForm({ ...v, consentAccepted: consent });
    if (!r.ok) {
      setErrors(r.errors);
      const first = (['fullName', 'universityName', 'universityNumber', 'consent'] as const).find(f => r.errors[f]);
      form.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus(); return;
    }
    setErrors({}); setBusy(true);
    try {
      const installId = await store.getInstallId();     // created before the first attempt, so a retry never makes a second record
      const req: RegistrationRequest = { installId, ...r.value, consentAccepted: true, consentVersion: CONSENT_VERSION, platform: detectPlatform(), appVersion: APP_VERSION };
      let registrationId: string;
      try { registrationId = (await register(req)).registrationId; }
      catch (err) { setFailure(err instanceof RegistrationError ? err.kind : 'server'); return; }
      const profile: Profile = { installId, ...r.value, registrationId, consentVersion: CONSENT_VERSION, registeredAt: new Date().toISOString() };
      try { await store.saveProfile(profile); } catch { setFailure('storage'); return; }
      onDone(profile);
    } finally { setBusy(false); }
  }
  const message = (field: Exclude<FormField, 'consent'>, code: FormErrorCode) => tOr(`validation.${code}`, code, { field: t(`registration.${field}` as MessageKey) });
  const field = (name: Exclude<FormField, 'consent'>, extra: object = {}) => (
    <div className="field">
      <label htmlFor={name}>{t(`registration.${name}` as MessageKey)}</label>
      <input id={name} name={name} dir="auto" required value={v[name]} onChange={e => setV({ ...v, [name]: e.target.value })}
        aria-invalid={errors[name] ? true : undefined} aria-describedby={errors[name] ? `${name}-err` : undefined} {...extra} />
      {errors[name] && <p id={`${name}-err`} className="error field-error">{message(name, errors[name]!)}</p>}
    </div>
  );
  return (
    <main className="card">
      <div className="toolbar"><LanguageSwitch /></div>
      <h1>{t('registration.title')}</h1>
      <p>{t('registration.intro')}</p>
      <PrivacyNotice />
      <form ref={form} onSubmit={submit} noValidate>
        {field('fullName', { autoComplete: 'name' })}
        {field('universityName', { autoComplete: 'organization' })}
        {field('universityNumber', { autoComplete: 'off' })}
        <div className="field">
          <label className="inline"><input type="checkbox" name="consent" checked={consent} onChange={e => setConsent(e.target.checked)} aria-invalid={errors.consent ? true : undefined} aria-describedby={errors.consent ? 'consent-err' : undefined} />
            {' '}{t('registration.consent')}</label>
          {errors.consent && <p id="consent-err" className="error field-error">{t('validation.consentRequired')}</p>}
        </div>
        <div role="alert" aria-live="assertive">{failure && <p className="error">{t(`registration.failure.${failure}` as MessageKey)}</p>}</div>
        <button type="submit" disabled={busy}>{busy ? t('registration.sending') : failure ? t('registration.retry') : t('registration.submit')}</button>
      </form>
    </main>
  );
}
