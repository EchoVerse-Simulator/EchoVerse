import { describe, it, expect } from 'vitest';
import { PermanentError, type AttemptRecord } from '../store/types';
import { IdbStore } from '../store/idb';
import { freshStore } from './testkit';

const attempt = (o: Partial<AttemptRecord> = {}): AttemptRecord => ({ id: 'a1', caseId: 'c', caseVersion: 5, scoringRulesVersion: '1.0.0', simVersion: '0.5.0', startedAt: '2026-12-02T10:00:00.000Z', status: 'in_progress', ...o });
const ev = (seq: number, type = 'workspace_opened', payload: unknown = {}) => ({ seq, tMs: seq, type, payload }) as never;

const wrap = <T,>(r: IDBRequest<T>) => new Promise<T>((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
const rawOpen = (name: string, version?: number, upgrade?: (db: IDBDatabase) => void) => new Promise<IDBDatabase>((res, rej) => {
  const r = indexedDB.open(name, version); if (upgrade) r.onupgradeneeded = () => upgrade(r.result); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
});
const rawGet = async (db: IDBDatabase, store: string, key: IDBValidKey) => wrap(db.transaction(store).objectStore(store).get(key));

describe('local store', () => {
  it('starts empty: no settings, no attempts, and no profile or install identifier exists anywhere', async () => {
    const s = freshStore({ noticeSeen: false }); expect(await s.getSetting('language')).toBeNull(); expect(await s.listAttempts()).toEqual([]);
    expect('getProfile' in s || 'saveProfile' in s || 'getInstallId' in s).toBe(false);
  });
  it('data survives closing and reopening the database (restart)', async () => {
    const name = `persist-${Date.now()}`;
    const a = new IdbStore(name); await a.setSetting('language', 'ar'); await a.createAttempt(attempt()); await a.appendEvents('a1', [ev(1)]); a.close();
    const b = new IdbStore(name); expect(await b.getSetting('language')).toBe('ar'); expect((await b.listAttempts())).toHaveLength(1); expect(await b.lastEventSeq('a1')).toBe(1);
  });
  it('creates, updates and lists attempts newest first; updating an unknown attempt is a permanent error', async () => {
    const s = freshStore(); await s.createAttempt(attempt()); await s.createAttempt(attempt({ id: 'a2', startedAt: '2026-12-03T10:00:00.000Z' }));
    expect((await s.listAttempts()).map(a => a.id)).toEqual(['a2', 'a1']);
    await s.updateAttempt('a1', { status: 'submitted', score: 71.5, submittedAt: '2026-12-02T11:00:00.000Z' });
    expect((await s.listAttempts()).find(a => a.id === 'a1')).toMatchObject({ status: 'submitted', score: 71.5, caseVersion: 5 });
    await expect(s.updateAttempt('nope', { status: 'abandoned' })).rejects.toBeInstanceOf(PermanentError);
  });
  it('appends events in order, per attempt, and re-sending the same events changes nothing', async () => {
    const s = freshStore(); await s.createAttempt(attempt()); await s.createAttempt(attempt({ id: 'a2' }));
    await s.appendEvents('a1', [ev(1), ev(2, 'probe_selected', { probeId: 'linear' })]); await s.appendEvents('a2', [ev(1)]);
    await s.appendEvents('a1', [ev(2, 'probe_selected', { probeId: 'linear' }), ev(3)]);
    expect((await s.listEvents('a1')).map(e => [e.seq, e.type])).toEqual([[1, 'workspace_opened'], [2, 'probe_selected'], [3, 'workspace_opened']]);
    expect(await s.listEvents('a2')).toHaveLength(1); expect(await s.lastEventSeq('a1')).toBe(3); expect(await s.lastEventSeq('a2')).toBe(1); expect(await s.lastEventSeq('none')).toBe(0);
    expect((await s.listEvents('a1'))[0]).not.toHaveProperty('attemptId');
  });
  it('refuses invalid events and events for unknown attempts as permanent errors, storing nothing', async () => {
    const s = freshStore(); await s.createAttempt(attempt());
    await expect(s.appendEvents('a1', [ev(1), ev(2, 'case_solved')])).rejects.toBeInstanceOf(PermanentError);
    await expect(s.appendEvents('ghost', [ev(1)])).rejects.toBeInstanceOf(PermanentError);
    expect(await s.listEvents('a1')).toHaveLength(0);
  });
  it('deleteProgress removes attempts and events but keeps the settings', async () => {
    const s = freshStore(); await s.setSetting('language', 'ar'); await s.createAttempt(attempt()); await s.appendEvents('a1', [ev(1)]);
    await s.deleteProgress(); expect(await s.listAttempts()).toEqual([]); expect(await s.listEvents('a1')).toEqual([]); expect(await s.getSetting('language')).toBe('ar');
  });
  it('settings persist, and survive deleting progress but not deleting everything', async () => {
    const s = freshStore(); expect(await s.getSetting('language')).toBeNull(); await s.setSetting('language', 'ar'); expect(await s.getSetting('language')).toBe('ar');
    await s.deleteProgress(); expect(await s.getSetting('language')).toBe('ar'); await s.deleteEverything(); expect(await s.getSetting('language')).toBeNull();
  });
  it('deleteEverything removes attempts, recorded sessions and every setting (including the first-launch notice flag)', async () => {
    const s = freshStore(); await s.setSetting('textSize', 'large'); await s.createAttempt(attempt()); await s.appendEvents('a1', [ev(1)]);
    await s.deleteEverything(); expect(await s.listAttempts()).toEqual([]); expect(await s.listEvents('a1')).toEqual([]); expect(await s.getSetting('textSize')).toBeNull(); expect(await s.getSetting('firstLaunchNoticeVersion')).toBeNull();
  });
});

describe('storage upgrade (append-only migrations)', () => {
  /** Builds a database exactly as version 1 (the registration edition) created it, holding a learner's data. */
  async function legacyV1(name: string) {
    const db = await rawOpen(name, 1, d => { d.createObjectStore('meta', { keyPath: 'key' }); d.createObjectStore('attempts', { keyPath: 'id' }); d.createObjectStore('events', { keyPath: ['attemptId', 'seq'] }); });
    const tx = db.transaction(['meta', 'attempts', 'events'], 'readwrite');
    tx.objectStore('meta').put({ key: 'installId', value: '3b241101-e2bb-4255-8caf-4136c566a962' });
    tx.objectStore('meta').put({ key: 'profile', value: { installId: '3b241101-e2bb-4255-8caf-4136c566a962', fullName: 'Sam Student', universityName: 'University of Example', universityNumber: '2021-04417', registrationId: '9d5b9c1a-6a0e-4a5e-9f36-6b8c5d3a7e11', consentVersion: '2026-12-02-v1', registeredAt: '2026-12-02T10:00:00.000Z' } });
    tx.objectStore('meta').put({ key: 'setting:language', value: 'ar' });
    tx.objectStore('attempts').put(attempt({ id: 'old1', status: 'submitted', score: 80 }));
    tx.objectStore('events').put({ attemptId: 'old1', seq: 1, tMs: 1, type: 'workspace_opened', payload: {} });
    await new Promise<void>((res, rej) => { tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error); }); db.close();
  }
  it('a device holding the old schema upgrades to version 2 with no data loss: attempts, sessions and settings are kept', async () => {
    const name = `upgrade-${Date.now()}`; await legacyV1(name);
    const s = new IdbStore(name); const attempts = await s.listAttempts();
    expect(attempts).toHaveLength(1); expect(attempts[0]).toMatchObject({ id: 'old1', status: 'submitted', score: 80 });
    expect((await s.listEvents('old1')).map(e => e.seq)).toEqual([1]); expect(await s.getSetting('language')).toBe('ar'); s.close();
    const db = await rawOpen(name); expect(db.version).toBe(2); db.close();
  });
  it('the upgrade removes the old install identifier and the learner profile (name, university, receipt, consent version)', async () => {
    const name = `upgrade2-${Date.now()}`; await legacyV1(name);
    const s = new IdbStore(name); await s.listAttempts(); s.close();
    const db = await rawOpen(name); expect(await rawGet(db, 'meta', 'installId')).toBeUndefined(); expect(await rawGet(db, 'meta', 'profile')).toBeUndefined();
    const all = JSON.stringify(await wrap(db.transaction('meta').objectStore('meta').getAll())); for (const word of ['registrationId', 'consentVersion', 'fullName', 'universityNumber', 'installId']) expect(all).not.toContain(word);
    db.close();
  });
  it('opening an already-upgraded database again changes nothing, and a brand-new install is created at version 2 with no such rows', async () => {
    const name = `again-${Date.now()}`; await legacyV1(name);
    const a = new IdbStore(name); await a.setSetting('textSize', 'large'); await a.listAttempts(); a.close();
    const b = new IdbStore(name); expect(await b.getSetting('textSize')).toBe('large'); expect(await b.listAttempts()).toHaveLength(1); b.close();
    const fresh = `new-${Date.now()}`; const c = new IdbStore(fresh); await c.listAttempts(); c.close();
    const db = await rawOpen(fresh); expect(db.version).toBe(2); expect(await rawGet(db, 'meta', 'profile')).toBeUndefined(); db.close();
  });
});
