import { describe, it, expect } from 'vitest';
import { RegistrationRequest, validateForm, clean, CONSENT_VERSION, MAX_RETENTION_DAYS, RETENTION_YEARS } from '../src';

const good = { installId: '3b241101-e2bb-4255-8caf-4136c566a962', fullName: 'Amina Yusuf', universityName: 'University of Example', universityNumber: '2021-04417',
  consentAccepted: true, consentVersion: CONSENT_VERSION, platform: 'android', appVersion: '0.5.0' };
const ok = (o: object) => RegistrationRequest.safeParse({ ...good, ...o }).success;

describe('registration request', () => {
  it('accepts a normal request', () => expect(ok({})).toBe(true));
  it('normalises whitespace and Unicode before checking', () => {
    const r = RegistrationRequest.parse({ ...good, fullName: '  Amina   \u00a0Yusuf ', universityNumber: ' 2021-04417 ' });
    expect(r.fullName).toBe('Amina Yusuf'); expect(r.universityNumber).toBe('2021-04417');
    expect(clean('e\u0301')).toBe('\u00e9');                                           // NFC
  });
  it('accepts names in any script, including Arabic, Chinese, Cyrillic and accented Latin', () => {
    for (const n of ['أمينة يوسف', '王小明', 'Анна Петрова', "Seán Ó Briain-Smith", 'José Núñez Jr.']) expect(ok({ fullName: n }), n).toBe(true);
    expect(ok({ universityName: 'جامعة القاهرة', universityNumber: '٢٠٢١٠٤٤١٧' })).toBe(true);   // Arabic-Indic digits
    expect(ok({ universityName: 'Université Paris-Saclay (UPS) & Partners' })).toBe(true);
  });
  it('rejects missing, too short, too long and markup/control characters', () => {
    for (const bad of [{ fullName: '' }, { fullName: 'A' }, { fullName: 'x'.repeat(121) }, { fullName: '<script>alert(1)</script>' }, { fullName: 'Amina\u0000Yusuf' },
      { fullName: 'Amina\u200bYusuf' }, { fullName: '12345' }, { fullName: '   ' }, { universityName: 'U' }, { universityName: 'x'.repeat(161) }, { universityName: 'Uni; DROP TABLE' },
      { universityNumber: '' }, { universityNumber: 'x'.repeat(41) }, { universityNumber: '-123' }, { universityNumber: '12 34' }, { universityNumber: '=1+1' }, { universityNumber: '12@34' }])
      expect(ok(bad), JSON.stringify(bad)).toBe(false);
  });
  it('requires consent to be exactly true, a valid install id, platform and versions', () => {
    for (const bad of [{ consentAccepted: false }, { consentAccepted: 'true' }, { installId: 'abc' }, { installId: '' }, { platform: 'ios' }, { appVersion: 'latest' }, { consentVersion: 'v1' }])
      expect(ok(bad), JSON.stringify(bad)).toBe(false);
  });
  it('rejects unknown fields (nothing extra can be sent)', () => expect(ok({ deviceId: 'x' })).toBe(false));
  it('rejects non-string values without throwing', () => { for (const v of [null, 5, {}, []]) expect(ok({ fullName: v })).toBe(false); });
});

describe('form validation', () => {
  const base = { fullName: 'Amina Yusuf', universityName: 'University of Example', universityNumber: '2021-04417', consentAccepted: true };
  it('passes and returns cleaned values', () => {
    const r = validateForm({ ...base, fullName: '  Amina  Yusuf ' }); expect(r).toEqual({ ok: true, value: { fullName: 'Amina Yusuf', universityName: 'University of Example', universityNumber: '2021-04417' } });
  });
  it('reports one plain message per bad field, all at once', () => {
    const r = validateForm({ fullName: 'A', universityName: '', universityNumber: '', consentAccepted: false });
    expect(r.ok).toBe(false); if (!r.ok) { expect(r.errors).toEqual({ fullName: 'tooShort', universityName: 'required', universityNumber: 'required', consent: 'consentRequired' }); }
  });
  it('gives a specific code for each kind of problem', () => {
    const code = (fullName: string) => { const r = validateForm({ fullName, universityName: 'University of Example', universityNumber: '1', consentAccepted: true }); return r.ok ? 'ok' : r.errors.fullName; };
    expect(code('')).toBe('required'); expect(code('A')).toBe('tooShort'); expect(code('x'.repeat(121))).toBe('tooLong'); expect(code('<b>Amina</b>')).toBe('badChars'); expect(code('12345')).toBe('noLetter'); expect(code('Amina')).toBe('ok');
  });
  it('the retention period is two years, expressed in days for the server', () => { expect(RETENTION_YEARS).toBe(2); expect(MAX_RETENTION_DAYS).toBe(730); });
});
