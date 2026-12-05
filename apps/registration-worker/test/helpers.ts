import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import type { DatabaseSync as DatabaseSyncType } from 'node:sqlite';
// Loaded through Node's own require: Vite does not recognise the node:sqlite built-in and would try to resolve it as a package.
const { DatabaseSync } = createRequire(import.meta.url)('node:sqlite') as { DatabaseSync: new (path: string) => DatabaseSyncType };
import { CONSENT_VERSION } from '@usim/registration-schema';
import type { D1Like } from '../src/db';
import type { Env } from '../src/index';

/** A D1 stand-in backed by a real SQLite engine (D1 is SQLite), loaded with the real migration. */
export function fakeD1(hooks: { beforeInsertRegistration?: (raw: DatabaseSyncType) => void } = {}) {
  const raw = new DatabaseSync(':memory:'); raw.exec(readFileSync(new URL('../migrations/0001_init.sql', import.meta.url), 'utf8'));
  let hooked = false;
  const db: D1Like = { prepare(sql) {
    let params: unknown[] = [];
    const st = {
      bind(...v: unknown[]) { params = v; return st; },
      async first<T>() { return ((raw.prepare(sql).get(...(params as never[])) as T | undefined) ?? null) as T | null; },
      async run() {
        if (!hooked && hooks.beforeInsertRegistration && /^INSERT INTO registration/i.test(sql)) { hooked = true; hooks.beforeInsertRegistration(raw); }
        return { meta: { changes: Number(raw.prepare(sql).run(...(params as never[])).changes) } };
      },
    };
    return st;
  } };
  return { db, raw };
}

export const SALT = 'test-salt-not-a-secret';
export const env = (db: D1Like, o: Partial<Env> = {}): Env => ({ DB: db, CORS_ORIGINS: 'app://bundle,https://localhost', RATE_LIMIT_PER_HOUR: '1000', RETENTION_DAYS: '730', RATE_LIMIT_SALT: SALT, ...o });
export const body = (o: object = {}) => ({ installId: '3b241101-e2bb-4255-8caf-4136c566a962', fullName: 'Amina Yusuf', universityName: 'University of Example', universityNumber: '2021-04417',
  consentAccepted: true, consentVersion: CONSENT_VERSION, platform: 'windows', appVersion: '0.5.0', ...o });
export const post = (payload: unknown, headers: Record<string, string> = {}, raw?: BodyInit) =>
  new Request('https://x.test/v1/registrations', { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: raw ?? JSON.stringify(payload) });
