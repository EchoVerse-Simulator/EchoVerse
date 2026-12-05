import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { MAX_RETENTION_DAYS, RETENTION_YEARS } from '@usim/registration-schema';
import worker, { purge, retentionDays } from '../src/index';
import { COLUMNS, csvCell, EXPORT_SQL, toCsv } from '../src/csv';
import { body, env, fakeD1, post, SALT } from './helpers';

const run = async (e: ReturnType<typeof env>, req: Request) => worker.fetch(req, e);
const rows = (raw: ReturnType<typeof fakeD1>['raw']) => raw.prepare('SELECT * FROM registration ORDER BY created_at').all() as Record<string, string>[];
const json = async (r: Response) => r.json() as Promise<Record<string, any>>;

describe('registration endpoint', () => {
  it('stores a valid registration and returns only an id; personal data is never echoed', async () => {
    const { db, raw } = fakeD1(); const r = await run(env(db), post(body())); const text = await r.clone().text();
    expect(r.status).toBe(201); expect(Object.keys(await json(r))).toEqual(['registrationId']); expect(text).not.toContain('Amina'); expect(text).not.toContain('2021-04417');
    expect(rows(raw)[0]).toMatchObject({ full_name: 'Amina Yusuf', university_name: 'University of Example', university_number: '2021-04417', platform: 'windows' });
  });
  it('is idempotent: the same installation updates one row and gets the same id back', async () => {
    const { db, raw } = fakeD1(); const a = await run(env(db), post(body())), b = await run(env(db), post(body()));
    expect([a.status, b.status]).toEqual([201, 200]); expect((await json(b)).registrationId).toBe((await json(a)).registrationId); expect(rows(raw)).toHaveLength(1);
  });
  it('a corrected re-submission replaces the earlier values (still one row, created_at kept)', async () => {
    const { db, raw } = fakeD1(); await run(env(db), post(body({ universityNumber: '1111' }))); const first = rows(raw)[0]!;
    await run(env(db), post(body({ universityNumber: '2222', fullName: 'Amina Y. Yusuf' })));
    const all = rows(raw); expect(all).toHaveLength(1); expect(all[0]).toMatchObject({ university_number: '2222', full_name: 'Amina Y. Yusuf', created_at: first.created_at });
  });
  it('different installations create different rows', async () => {
    const { db, raw } = fakeD1(); await run(env(db), post(body())); await run(env(db), post(body({ installId: '5f6a8b3e-1c2d-4e5f-8a9b-0c1d2e3f4a5b' }))); expect(rows(raw)).toHaveLength(2);
  });
  it('survives a double-submit race: the loser of the insert falls back to an update, with no duplicate', async () => {
    const racer = body({ fullName: 'Racer One' });
    const { db, raw } = fakeD1({ beforeInsertRegistration: r => { r.prepare("INSERT INTO registration VALUES ('rival', ?, 'Racer Two', 'U', '9', 'v', 'windows', '0.5.0', 't', 't')").run(racer.installId); } });
    const r = await run(env(db), post(racer)); expect(r.status).toBe(200); expect((await json(r)).registrationId).toBe('rival');
    expect(rows(raw)).toHaveLength(1); expect(rows(raw)[0]!.full_name).toBe('Racer One');
  });
  it('stores and exports names in any script', async () => {
    const { db, raw } = fakeD1(); expect((await run(env(db), post(body({ fullName: 'أمينة يوسف', universityName: 'جامعة القاهرة', universityNumber: '٢٠٢١٠٤٤١٧' })))).status).toBe(201);
    expect(toCsv(rows(raw))).toContain('أمينة يوسف');
  });
  it('rejects bad input with field codes, stores nothing and never echoes the values', async () => {
    const { db, raw } = fakeD1();
    for (const bad of [{ fullName: '' }, { fullName: '<script>alert(1)</script>' }, { universityNumber: '=1+1' }, { consentAccepted: false }, { platform: 'ios' }, { installId: 'x' }, { extra: 1 }]) {
      const r = await run(env(db), post(body(bad))); const t = await r.clone().text();
      expect(r.status, JSON.stringify(bad)).toBe(400); expect((await json(r)).error).toBe('invalid_request'); expect(t).not.toContain('script'); expect(t).not.toContain('=1+1');
    }
    expect(rows(raw)).toHaveLength(0);
  });
  it('reports the problem as a code the app can translate', async () => {
    const { db } = fakeD1(); const r = await json(await run(env(db), post(body({ fullName: 'A' })))); expect(r.fields).toEqual([{ path: 'fullName', code: 'tooShort' }]);
  });
  it('rejects non-JSON content types and malformed JSON', async () => {
    const { db } = fakeD1();
    expect((await run(env(db), post(null, { 'Content-Type': 'text/plain' }, 'name=x'))).status).toBe(415);
    expect((await run(env(db), post(null, {}, '{bad'))).status).toBe(400);
    expect((await run(env(db), post(null, {}, 'null'))).status).toBe(400);
  });
  it('refuses bodies over 4 KB, whether declared or streamed, without storing anything', async () => {
    const { db, raw } = fakeD1(); const big = JSON.stringify(body({ fullName: 'x'.repeat(5000) }));
    expect((await run(env(db), post(null, { 'content-length': String(big.length) }, big))).status).toBe(413);
    const stream = new ReadableStream({ start(c) { c.enqueue(new TextEncoder().encode(big.slice(0, 2500))); c.enqueue(new TextEncoder().encode(big.slice(2500))); c.close(); } });
    expect((await run(env(db), new Request('https://x.test/v1/registrations', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: stream, duplex: 'half' } as RequestInit))).status).toBe(413);
    expect(rows(raw)).toHaveLength(0);
  });
  it('has NO read, list, update or delete routes: stored personal data cannot be fetched through the service', async () => {
    const { db } = fakeD1(); await run(env(db), post(body()));
    for (const [method, path] of [['GET', '/v1/registrations'], ['GET', '/v1/registrations/1'], ['PUT', '/v1/registrations'], ['DELETE', '/v1/registrations'], ['PATCH', '/v1/registrations'], ['GET', '/v1/export'], ['GET', '/']] as const)
      expect((await run(env(db), new Request(`https://x.test${path}`, { method }))).status, `${method} ${path}`).toBe(404);
  });
  it('health check answers without touching the data; responses are never cached', async () => {
    const { db } = fakeD1(); const h = await run(env(db), new Request('https://x.test/healthz')); expect(h.status).toBe(200); expect(await json(h)).toEqual({ ok: true });
    const r = await run(env(db), post(body())); expect(r.headers.get('cache-control')).toBe('no-store'); expect(r.headers.get('x-content-type-options')).toBe('nosniff');
  });
  it('turns an unexpected failure into a generic 500 with no details', async () => {
    const e = env({ prepare() { throw new Error('boom: Amina Yusuf 2021-04417'); } }); const r = await run(e, post(body())); const t = await r.text();
    expect(r.status).toBe(500); expect(t).toBe('{"error":"internal_error"}'); expect(t).not.toContain('Amina');
  });
  it('reports a used-up free daily quota as 503 (Retry-After), not as an error in the data', async () => {
    const e = env({ prepare() { throw new Error('D1_ERROR: Your account has exceeded D1\'s free tier daily row write limit'); } }); const r = await run(e, post(body()));
    expect(r.status).toBe(503); expect(r.headers.get('retry-after')).toBe('3600');
  });
});

describe('abuse controls', () => {
  it('rate limits per client address, and a limited client stores nothing', async () => {
    const { db, raw } = fakeD1(); const e = env(db, { RATE_LIMIT_PER_HOUR: '3' }); const codes: number[] = [];
    for (let i = 0; i < 5; i++) codes.push((await run(e, post(body({ installId: `3b241101-e2bb-4255-8caf-4136c566a96${i}` }), { 'CF-Connecting-IP': '203.0.113.5' }))).status);
    expect(codes).toEqual([201, 201, 201, 429, 429]); expect(rows(raw)).toHaveLength(3);
    const limited = await run(e, post(body(), { 'CF-Connecting-IP': '203.0.113.5' })); expect(Number(limited.headers.get('retry-after'))).toBeGreaterThan(0);
  });
  it('limits clients separately by address', async () => {
    const { db } = fakeD1(); const e = env(db, { RATE_LIMIT_PER_HOUR: '1' });
    const a = await run(e, post(body({ installId: '3b241101-e2bb-4255-8caf-4136c566a961' }), { 'CF-Connecting-IP': '203.0.113.1' }));
    const b = await run(e, post(body({ installId: '3b241101-e2bb-4255-8caf-4136c566a962' }), { 'CF-Connecting-IP': '203.0.113.2' }));
    const a2 = await run(e, post(body({ installId: '3b241101-e2bb-4255-8caf-4136c566a963' }), { 'CF-Connecting-IP': '203.0.113.1' }));
    expect([a.status, b.status, a2.status]).toEqual([201, 201, 429]);
  });
  it('never stores the client address: only a salted hash, which differs with a different salt', async () => {
    const { db, raw } = fakeD1(); await run(env(db), post(body(), { 'CF-Connecting-IP': '203.0.113.77' }));
    const keys = (raw.prepare('SELECT key FROM rate_limit').all() as { key: string }[]).map(r => r.key); expect(keys).toHaveLength(1);
    expect(keys[0]).not.toContain('203.0.113.77'); expect(keys[0]).toMatch(/^[0-9a-f]{32}:\d+$/);
    const other = fakeD1(); await run(env(other.db, { RATE_LIMIT_SALT: 'a-different-salt' }), post(body(), { 'CF-Connecting-IP': '203.0.113.77' }));
    expect((other.raw.prepare('SELECT key FROM rate_limit').get() as { key: string }).key.split(':')[0]).not.toBe(keys[0]!.split(':')[0]);
    void SALT;
  });
  it('fails closed (503) if no salt secret is configured, and stores nothing', async () => {
    const { db, raw } = fakeD1(); const r = await run(env(db, { RATE_LIMIT_SALT: undefined }), post(body())); expect(r.status).toBe(503); expect(rows(raw)).toHaveLength(0);
  });
  it('allows the installed apps origins and refuses unknown browser origins (CORS)', async () => {
    const { db } = fakeD1(); const e = env(db);
    for (const o of ['app://bundle', 'https://localhost']) {
      const pre = await run(e, new Request('https://x.test/v1/registrations', { method: 'OPTIONS', headers: { origin: o, 'access-control-request-method': 'POST' } }));
      expect(pre.status, o).toBe(204); expect(pre.headers.get('access-control-allow-origin'), o).toBe(o); expect(pre.headers.get('access-control-allow-headers')).toBe('Content-Type');
      expect((await run(e, post(body(), { origin: o }))).headers.get('access-control-allow-origin')).toBe(o);
    }
    for (const o of ['https://evil.example', 'http://localhost:5173', 'null']) {
      const pre = await run(e, new Request('https://x.test/v1/registrations', { method: 'OPTIONS', headers: { origin: o, 'access-control-request-method': 'POST' } }));
      expect(pre.headers.get('access-control-allow-origin'), o).toBeNull();
    }
    expect((await run(e, post(body()))).status).toBeLessThan(300);   // native clients send no origin
  });
});

describe('retention: nothing is kept longer than two years', () => {
  const NOW = Date.parse('2026-12-03T12:00:00Z'), DAY = 86_400_000;
  const insert = (raw: ReturnType<typeof fakeD1>['raw'], id: string, ageDays: number) =>
    raw.prepare('INSERT INTO registration VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').run(id, `i-${id}`, 'N', 'U', '1', 'v', 'windows', '0.5.0', new Date(NOW - ageDays * DAY).toISOString(), new Date(NOW - ageDays * DAY).toISOString());
  it('deletes registrations older than the retention period and keeps newer ones', async () => {
    const { db, raw } = fakeD1(); insert(raw, 'old', 731); insert(raw, 'edge', 729); insert(raw, 'new', 1);
    const r = await purge(env(db), NOW); expect(r.registrationsDeleted).toBe(1); expect((rows(raw)).map(x => x.id).sort()).toEqual(['edge', 'new']);
  });
  it('never keeps data longer than 730 days even if configured to', async () => {
    expect(retentionDays(env(fakeD1().db, { RETENTION_DAYS: '5000' }))).toBe(MAX_RETENTION_DAYS); expect(retentionDays(env(fakeD1().db, { RETENTION_DAYS: 'abc' }))).toBe(MAX_RETENTION_DAYS);
    expect(retentionDays(env(fakeD1().db, { RETENTION_DAYS: '30' }))).toBe(30);
    const { db, raw } = fakeD1(); insert(raw, 'old', 800); await purge(env(db, { RETENTION_DAYS: '5000' }), NOW); expect(rows(raw)).toHaveLength(0);
  });
  it('also clears old rate-limit rows', async () => {
    const { db, raw } = fakeD1(); raw.prepare('INSERT INTO rate_limit VALUES (?, 1, ?)').run('old', new Date(NOW - 3 * 3_600_000).toISOString()); raw.prepare('INSERT INTO rate_limit VALUES (?, 1, ?)').run('fresh', new Date(NOW - 600_000).toISOString());
    expect((await purge(env(db), NOW)).rateLimitRowsDeleted).toBe(1); expect((raw.prepare('SELECT key FROM rate_limit').all() as { key: string }[]).map(r => r.key)).toEqual(['fresh']);
  });
  it('the scheduled handler runs the same purge', async () => {
    const { db, raw } = fakeD1(); insert(raw, 'ancient', 5000); const r = await worker.scheduled({}, env(db)); expect(r.registrationsDeleted).toBe(1); expect(rows(raw)).toHaveLength(0);
  });
});

describe('deployment configuration (wrangler.toml)', () => {
  const toml = readFileSync(new URL('../wrangler.toml', import.meta.url), 'utf8');
  it('retention matches what the privacy notice promises', () => { expect(toml).toMatch(new RegExp(`RETENTION_DAYS = "${MAX_RETENTION_DAYS}"`)); expect(RETENTION_YEARS).toBe(2); });
  it('has the database binding, a daily purge, and request logging switched off', () => {
    expect(toml).toMatch(/binding = "DB"/); expect(toml).toMatch(/crons = \["\d+ \d+ \* \* \*"\]/); expect(toml).toMatch(/\[observability\]\s*enabled = false/);
  });
  it('allows only the two installed-app origins in production (no localhost dev server, no wildcard)', () => {
    const cors = toml.match(/CORS_ORIGINS = "([^"]+)"/)![1]!.split(','); expect(cors.sort()).toEqual(['app://bundle', 'https://localhost']);
  });
  it('commits no secret: the salt is set with `wrangler secret put`, not stored', () => { expect(toml).not.toMatch(/RATE_LIMIT_SALT\s*=/); });
});

describe('CSV export (opened in a spreadsheet by the operator)', () => {
  it('neutralises spreadsheet formulas and quotes correctly', () => {
    for (const evil of ['=HYPERLINK("http://x","y")', '+1+1', '-2+3', '@SUM(A1)', '\tcmd', '\rcmd']) expect(csvCell(evil).replace(/^"/, '')).toMatch(/^'/);
    expect(csvCell('Amina Yusuf')).toBe('Amina Yusuf'); expect(csvCell('Smith, John')).toBe('"Smith, John"'); expect(csvCell('say "hi"')).toBe('"say ""hi"""'); expect(csvCell(null)).toBe('');
  });
  it('exports a header and one line per registration, with a BOM for Excel', async () => {
    const { db, raw } = fakeD1(); await run(env(db), post(body()));
    expect((await run(env(db), post(body({ installId: '5f6a8b3e-1c2d-4e5f-8a9b-0c1d2e3f4a5b', fullName: '=cmd|calc' })))).status).toBe(400);   // input validation already refuses formula-like names...
    raw.prepare("INSERT INTO registration VALUES ('x', 'i-x', '=cmd|calc', 'U', '77', 'v', 'windows', '0.5.0', '2026-12-03T00:00:01Z', '2026-12-03T00:00:01Z')").run();   // ...so test the export's own defence with a row inserted directly
    const out = raw.prepare(EXPORT_SQL).all() as Record<string, unknown>[]; const csv = toCsv(out);
    expect(csv.startsWith('\uFEFF')).toBe(true); const lines = csv.replace('\uFEFF', '').trim().split('\r\n'); expect(lines).toHaveLength(3); expect(lines[0]).toBe(COLUMNS.join(','));
    const body_ = lines.slice(1).join('\n'); expect(body_).toContain("'=cmd|calc"); expect(body_).toContain('Amina Yusuf');   // order depends on timestamps; check content
  });
});
