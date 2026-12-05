import { SessionEvent } from '@usim/sim-core';
import { PermanentError, type AttemptRecord, type LocalStore, type Profile } from './types';

const DB_VERSION = 1;   // bump and add a branch to `upgrade` for every schema change; upgrades must keep the learner's data
const STORES = ['meta', 'attempts', 'events'] as const;

function upgrade(db: IDBDatabase, from: number) {
  if (from < 1) {
    db.createObjectStore('meta', { keyPath: 'key' });
    db.createObjectStore('attempts', { keyPath: 'id' });
    db.createObjectStore('events', { keyPath: ['attemptId', 'seq'] });
  }
}
const wrap = <T,>(r: IDBRequest<T>) => new Promise<T>((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
const finish = (tx: IDBTransaction) => new Promise<void>((res, rej) => { tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error ?? new Error('transaction aborted')); });
const newId = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(16)}-${Math.random().toString(16).slice(2)}-${Math.random().toString(16).slice(2)}`;

export class IdbStore implements LocalStore {
  private dbp: Promise<IDBDatabase>;
  constructor(name = 'usim-local') {
    this.dbp = new Promise((res, rej) => {
      const r = indexedDB.open(name, DB_VERSION);
      r.onupgradeneeded = e => upgrade(r.result, e.oldVersion);
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
    });
  }
  private async tx<T>(stores: readonly (typeof STORES[number])[], mode: IDBTransactionMode, fn: (tx: IDBTransaction) => Promise<T>): Promise<T> {
    const tx = (await this.dbp).transaction([...stores], mode); const done = finish(tx);
    try { const out = await fn(tx); await done; return out; } catch (e) { try { tx.abort(); } catch { /* already finished */ } done.catch(() => {}); throw e; }
  }

  getInstallId() {
    // Created before the first registration attempt so retries reuse it (the server then never makes a duplicate record).
    return this.tx(['meta'], 'readwrite', async tx => {
      const s = tx.objectStore('meta'); const row = await wrap(s.get('installId')) as { value: string } | undefined;
      if (row) return row.value; const id = newId(); s.put({ key: 'installId', value: id }); return id;
    });
  }
  getSetting(key: string) { return this.tx(['meta'], 'readonly', async tx => ((await wrap(tx.objectStore('meta').get(`setting:${key}`))) as { value: string } | undefined)?.value ?? null); }
  setSetting(key: string, value: string) { return this.tx(['meta'], 'readwrite', async tx => { tx.objectStore('meta').put({ key: `setting:${key}`, value }); }); }
  getProfile() { return this.tx(['meta'], 'readonly', async tx => ((await wrap(tx.objectStore('meta').get('profile'))) as { value: Profile } | undefined)?.value ?? null); }
  saveProfile(p: Profile) { return this.tx(['meta'], 'readwrite', async tx => { tx.objectStore('meta').put({ key: 'profile', value: p }); }); }

  createAttempt(a: AttemptRecord) { return this.tx(['attempts'], 'readwrite', async tx => { tx.objectStore('attempts').put(a); }); }
  updateAttempt(id: string, patch: Partial<Omit<AttemptRecord, 'id'>>) {
    return this.tx(['attempts'], 'readwrite', async tx => {
      const s = tx.objectStore('attempts'); const cur = await wrap(s.get(id)) as AttemptRecord | undefined;
      if (!cur) throw new PermanentError(`unknown attempt ${id}`); s.put({ ...cur, ...patch, id });
    });
  }
  listAttempts() {
    return this.tx(['attempts'], 'readonly', async tx => ((await wrap(tx.objectStore('attempts').getAll())) as AttemptRecord[]).sort((a, b) => b.startedAt.localeCompare(a.startedAt)));
  }

  appendEvents(attemptId: string, events: SessionEvent[]) {
    const parsed = events.map(e => SessionEvent.safeParse(e));
    if (parsed.some(p => !p.success)) return Promise.reject(new PermanentError('invalid session event'));
    return this.tx(['attempts', 'events'], 'readwrite', async tx => {
      if (!(await wrap(tx.objectStore('attempts').getKey(attemptId)))) throw new PermanentError(`unknown attempt ${attemptId}`);
      const s = tx.objectStore('events');
      for (const p of parsed) s.put({ attemptId, ...(p as { data: SessionEvent }).data });   // same (attempt, seq) overwrites: re-sending is harmless
    });
  }
  private range = (attemptId: string) => IDBKeyRange.bound([attemptId, 0], [attemptId, Number.MAX_SAFE_INTEGER]);
  listEvents(attemptId: string) {
    return this.tx(['events'], 'readonly', async tx => ((await wrap(tx.objectStore('events').getAll(this.range(attemptId)))) as (SessionEvent & { attemptId: string })[])
      .map(({ attemptId: _a, ...e }) => e as SessionEvent));
  }
  lastEventSeq(attemptId: string) {
    return this.tx(['events'], 'readonly', tx => new Promise<number>((res, rej) => {
      const c = tx.objectStore('events').openCursor(this.range(attemptId), 'prev');
      c.onsuccess = () => res(c.result ? (c.result.value as { seq: number }).seq : 0); c.onerror = () => rej(c.error);
    }));
  }

  deleteProgress() { return this.tx(['attempts', 'events'], 'readwrite', async tx => { tx.objectStore('attempts').clear(); tx.objectStore('events').clear(); }); }
  deleteEverything() { return this.tx(STORES, 'readwrite', async tx => { for (const n of STORES) tx.objectStore(n).clear(); }); }
  close() { void this.dbp.then(db => db.close()); }
}
export const createStore = (name?: string): LocalStore => new IdbStore(name);
