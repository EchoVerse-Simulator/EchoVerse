import { describe, it, expect, vi } from 'vitest';
import { CONSENT_VERSION, RegistrationRequest } from '@usim/registration-schema';
import { createRegister, RegistrationError } from '../registration';

const req = RegistrationRequest.parse({ installId: '3b241101-e2bb-4255-8caf-4136c566a962', fullName: 'Amina Yusuf', universityName: 'University of Example', universityNumber: '2021-04417',
  consentAccepted: true, consentVersion: CONSENT_VERSION, platform: 'android', appVersion: '0.5.0' });
const URL_ = 'https://register.example.org/v1/registrations';
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });
const run = (fetchImpl: typeof fetch, url: string | undefined = URL_, timeoutMs?: number) => createRegister({ url, fetchImpl, timeoutMs })(req);
const kindOf = async (p: Promise<unknown>) => { try { await p; return 'ok'; } catch (e) { return e instanceof RegistrationError ? e.kind : 'other'; } };

describe('registration client (the only network code)', () => {
  it('sends exactly the registration fields, once, with no credentials or referrer', async () => {
    const f = vi.fn(async () => json(201, { registrationId: '9d5b9c1a-6a0e-4a5e-9f36-6b8c5d3a7e11' }));
    const r = await run(f as never); expect(r.registrationId).toMatch(/^[0-9a-f-]{36}$/);
    expect(f).toHaveBeenCalledTimes(1); const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(URL_); expect(init).toMatchObject({ method: 'POST', credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer' });
    expect(Object.keys(JSON.parse(String(init.body))).sort()).toEqual(['appVersion', 'consentAccepted', 'consentVersion', 'fullName', 'installId', 'platform', 'universityName', 'universityNumber']);
    expect(Object.keys(init.headers as object)).toEqual(['Content-Type']);       // no cookies, tokens or custom identifiers
  });
  it('treats 200 (already registered, updated) as success', async () => { expect(await kindOf(run((async () => json(200, { registrationId: '9d5b9c1a-6a0e-4a5e-9f36-6b8c5d3a7e11' })) as never))).toBe('ok'); });
  it('maps failures to clear kinds', async () => {
    const st = (s: number) => (async () => json(s, {})) as never;
    expect(await kindOf(run((async () => { throw new TypeError('Failed to fetch'); }) as never))).toBe('offline');
    expect(await kindOf(run(st(429)))).toBe('busy'); expect(await kindOf(run(st(400)))).toBe('rejected'); expect(await kindOf(run(st(413)))).toBe('rejected');
    expect(await kindOf(run(st(500)))).toBe('server'); expect(await kindOf(run(st(503)))).toBe('server');
    expect(await kindOf(run((async () => json(201, { nope: 1 })) as never))).toBe('server');            // a 2xx that is not our server's answer is not trusted
    expect(await kindOf(run((async () => new Response('<html>captive portal</html>', { status: 200 })) as never))).toBe('server');
  });
  it('gives up on a hung connection and reports offline', async () => {
    const hang = ((_u: string, init: RequestInit) => new Promise((_r, rej) => init.signal!.addEventListener('abort', () => rej(new DOMException('aborted', 'AbortError'))))) as never;
    expect(await kindOf(run(hang, URL_, 30))).toBe('offline');
  });
  it('refuses to send anything when no registration server is configured', async () => {
    const f = vi.fn();
    expect(await kindOf(createRegister({ url: '', fetchImpl: f as never })(req))).toBe('not_configured');
    expect(await kindOf(createRegister({ fetchImpl: f as never })(req))).toBe('not_configured');     // no VITE_REGISTRATION_URL in this build
    expect(f).not.toHaveBeenCalled();
  });
});
