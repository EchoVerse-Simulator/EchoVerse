import { RegistrationResponse, type RegistrationRequest } from '@usim/registration-schema';

export type RegistrationFailure = 'offline' | 'busy' | 'rejected' | 'server' | 'not_configured';
export class RegistrationError extends Error { constructor(public kind: RegistrationFailure) { super(kind); } }
export type Register = (req: RegistrationRequest) => Promise<RegistrationResponse>;

/**
 * THE ONLY NETWORK CODE IN THE APP. It sends the one registration request and nothing else.
 * (A test fails if fetch/XMLHttpRequest/WebSocket etc. appear anywhere else, and the Content-Security-Policy blocks other hosts.)
 */
export function createRegister(opts: { url?: string; fetchImpl?: typeof fetch; timeoutMs?: number } = {}): Register {
  const url = opts.url ?? import.meta.env.VITE_REGISTRATION_URL, timeoutMs = opts.timeoutMs ?? 15000;
  return async req => {
    if (!url) throw new RegistrationError('not_configured');
    const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), timeoutMs);
    let res: Response;
    try {
      res = await (opts.fetchImpl ?? fetch)(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(req),
        signal: ctl.signal, credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer' });
    } catch { throw new RegistrationError('offline'); }          // no connection, DNS failure, blocked, or timed out
    finally { clearTimeout(timer); }
    if (res.status === 429) throw new RegistrationError('busy');
    if (res.status >= 400 && res.status < 500) throw new RegistrationError('rejected');
    if (!res.ok) throw new RegistrationError('server');
    const parsed = RegistrationResponse.safeParse(await res.json().catch(() => null));
    if (!parsed.success) throw new RegistrationError('server');
    return parsed.data;
  };
}
