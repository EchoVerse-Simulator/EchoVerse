import { MAX_RETENTION_DAYS, RegistrationRequest } from '@usim/registration-schema';
import type { D1Like } from './db';

export interface Env { DB: D1Like; CORS_ORIGINS?: string; RATE_LIMIT_PER_HOUR?: string; RETENTION_DAYS?: string; RATE_LIMIT_SALT?: string }

const MAX_BODY = 4096;
const HOUR_MS = 3_600_000, DAY_MS = 86_400_000;

const num = (v: string | undefined, fallback: number) => { const n = Number(v); return Number.isFinite(n) && n > 0 ? n : fallback; };
/** Data is never kept longer than the privacy notice promises, whatever the configuration says. */
export const retentionDays = (env: Env) => Math.min(num(env.RETENTION_DAYS, MAX_RETENTION_DAYS), MAX_RETENTION_DAYS);
const allowedOrigins = (env: Env) => new Set((env.CORS_ORIGINS ?? '').split(',').map(s => s.trim()).filter(Boolean));

async function sha256Hex(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}

/** Reads at most `limit` bytes. Anything larger is refused without buffering the rest. Returns null when too large. */
async function readLimited(req: Request, limit: number): Promise<string | null> {
  const declared = Number(req.headers.get('content-length'));
  if (Number.isFinite(declared) && declared > limit) return null;
  if (!req.body) return '';
  const reader = req.body.getReader(), chunks: Uint8Array[] = []; let total = 0;
  for (;;) {
    const { done, value } = await reader.read(); if (done) break;
    total += value.byteLength; if (total > limit) { await reader.cancel(); return null; }
    chunks.push(value);
  }
  const all = new Uint8Array(total); let o = 0; for (const c of chunks) { all.set(c, o); o += c.byteLength; }
  return new TextDecoder().decode(all);
}

function respond(env: Env, req: Request, status: number, body?: unknown, extra: Record<string, string> = {}): Response {
  const h = new Headers({ 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...extra });
  const origin = req.headers.get('origin');
  if (origin && allowedOrigins(env).has(origin)) {
    h.set('Access-Control-Allow-Origin', origin); h.set('Vary', 'Origin');
    h.set('Access-Control-Allow-Methods', 'POST, OPTIONS'); h.set('Access-Control-Allow-Headers', 'Content-Type'); h.set('Access-Control-Max-Age', '600');
  }
  if (body === undefined) return new Response(null, { status, headers: h });
  h.set('Content-Type', 'application/json'); return new Response(JSON.stringify(body), { status, headers: h });
}

/** Counts this request in a per-client, per-hour bucket. The client address is stored only as a salted hash. Returns the new count. */
async function countRequest(env: Env, req: Request, now: number): Promise<number> {
  const ip = req.headers.get('CF-Connecting-IP') ?? 'unknown';
  const bucket = Math.floor(now / HOUR_MS);
  const key = `${(await sha256Hex(`${env.RATE_LIMIT_SALT}:${ip}`)).slice(0, 32)}:${bucket}`;
  const row = await env.DB.prepare('INSERT INTO rate_limit (key, count, window_start) VALUES (?, 1, ?) ON CONFLICT(key) DO UPDATE SET count = count + 1 RETURNING count')
    .bind(key, new Date(bucket * HOUR_MS).toISOString()).first<{ count: number }>();
  return row?.count ?? 1;
}

async function register(env: Env, req: Request, now: number): Promise<Response> {
  if (!(req.headers.get('content-type') ?? '').toLowerCase().startsWith('application/json')) return respond(env, req, 415, { error: 'unsupported_media_type' });
  const text = await readLimited(req, MAX_BODY);
  if (text === null) return respond(env, req, 413, { error: 'payload_too_large' });
  if (!env.RATE_LIMIT_SALT) return respond(env, req, 503, { error: 'misconfigured' });          // fail closed: never run without rate limiting

  const limit = num(env.RATE_LIMIT_PER_HOUR, 300);
  if ((await countRequest(env, req, now)) > limit) return respond(env, req, 429, { error: 'rate_limited' }, { 'Retry-After': String(Math.ceil((HOUR_MS - (now % HOUR_MS)) / 1000)) });

  let json: unknown; try { json = JSON.parse(text); } catch { return respond(env, req, 400, { error: 'invalid_request', fields: [] }); }
  const parsed = RegistrationRequest.safeParse(json);
  if (!parsed.success)   // field paths and codes only. Submitted values are never echoed back.
    return respond(env, req, 400, { error: 'invalid_request', fields: parsed.error.issues.map(i => ({ path: i.path.join('.'), code: i.message })) });
  const r = parsed.data, stamp = new Date(now).toISOString();

  const update = async () => (await env.DB.prepare(
    'UPDATE registration SET full_name = ?, university_name = ?, university_number = ?, consent_version = ?, platform = ?, app_version = ?, updated_at = ? WHERE install_id = ? RETURNING id')
    .bind(r.fullName, r.universityName, r.universityNumber, r.consentVersion, r.platform, r.appVersion, stamp, r.installId).first<{ id: string }>())?.id;
  const existing = await update();
  if (existing) return respond(env, req, 200, { registrationId: existing });
  const id = crypto.randomUUID();
  try {
    await env.DB.prepare('INSERT INTO registration (id, install_id, full_name, university_name, university_number, consent_version, platform, app_version, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(id, r.installId, r.fullName, r.universityName, r.universityNumber, r.consentVersion, r.platform, r.appVersion, stamp, stamp).run();
    return respond(env, req, 201, { registrationId: id });
  } catch (e) {
    if (/unique|constraint/i.test(String((e as Error)?.message))) { const again = await update(); if (again) return respond(env, req, 200, { registrationId: again }); }   // double-submit race
    throw e;
  }
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    try {
      const { pathname } = new URL(req.url);
      if (pathname === '/healthz' && req.method === 'GET') return respond(env, req, 200, { ok: true });
      if (pathname === '/v1/registrations') {
        if (req.method === 'OPTIONS') return respond(env, req, 204);
        if (req.method === 'POST') return await register(env, req, Date.now());
      }
      return respond(env, req, 404, { error: 'not_found' });   // there are no read, list, update or delete routes
    } catch (e) {
      const m = String((e as Error)?.message ?? '');
      if (/daily limit|D1_ERROR.*limit/i.test(m)) return respond(env, req, 503, { error: 'unavailable' }, { 'Retry-After': '3600' });   // free daily quota used up: nothing is charged
      return respond(env, req, 500, { error: 'internal_error' });  // never include details: they could contain submitted data
    }
  },

  /** Daily job (Cron Trigger): enforce the retention promise and tidy the rate-limit table. */
  async scheduled(_event: unknown, env: Env): Promise<{ registrationsDeleted: number; rateLimitRowsDeleted: number }> {
    return purge(env, Date.now());
  },
};

export async function purge(env: Env, now: number) {
  const cutoff = new Date(now - retentionDays(env) * DAY_MS).toISOString();
  const a = await env.DB.prepare('DELETE FROM registration WHERE created_at < ?').bind(cutoff).run();
  const b = await env.DB.prepare('DELETE FROM rate_limit WHERE window_start < ?').bind(new Date(now - 2 * HOUR_MS).toISOString()).run();
  return { registrationsDeleted: a.meta?.changes ?? 0, rateLimitRowsDeleted: b.meta?.changes ?? 0 };
}
