import { describe, it, expect } from 'vitest';
import { PermanentError, type AttemptRecord } from '../store/types';
import { freshStore, profile } from './testkit';

const attempt = (o: Partial<AttemptRecord> = {}): AttemptRecord => ({ id: 'a1', caseId: 'c', caseVersion: 5, scoringRulesVersion: '1.0.0', simVersion: '0.5.0', startedAt: '2026-12-02T10:00:00.000Z', status: 'in_progress', ...o });
const ev = (seq: number, type = 'workspace_opened', payload: unknown = {}) => ({ seq, tMs: seq, type, payload }) as never;

describe('local store', () => {
  it('creates an install id once and keeps it', async () => {
    const s = freshStore(); const a = await s.getInstallId(); expect(a).toMatch(/^[0-9a-f-]{36}$/); expect(await s.getInstallId()).toBe(a);
    const [x, y] = await Promise.all([freshStore().getInstallId(), freshStore().getInstallId()]); expect(x).not.toBe(y);   // different devices differ
  });
  it('concurrent first calls agree on one install id', async () => {
    const s = freshStore(); const ids = await Promise.all([s.getInstallId(), s.getInstallId(), s.getInstallId()]); expect(new Set(ids).size).toBe(1);
  });
  it('round-trips the profile (including non-Latin text); empty until saved', async () => {
    const s = freshStore(); expect(await s.getProfile()).toBeNull();
    const p = profile({ fullName: 'أمينة يوسف' }); await s.saveProfile(p); expect(await s.getProfile()).toEqual(p);
  });
  it('data survives closing and reopening the database (restart)', async () => {
    const name = `persist-${Date.now()}`; const { IdbStore } = await import('../store/idb');
    const a = new IdbStore(name); await a.saveProfile(profile()); await a.createAttempt(attempt()); await a.appendEvents('a1', [ev(1)]); a.close();
    const b = new IdbStore(name); expect(await b.getProfile()).toEqual(profile()); expect((await b.listAttempts())).toHaveLength(1); expect(await b.lastEventSeq('a1')).toBe(1);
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
  it('deleteProgress removes attempts and events but keeps the profile and install id', async () => {
    const s = freshStore(); const id = await s.getInstallId(); await s.saveProfile(profile()); await s.createAttempt(attempt()); await s.appendEvents('a1', [ev(1)]);
    await s.deleteProgress(); expect(await s.listAttempts()).toEqual([]); expect(await s.listEvents('a1')).toEqual([]); expect(await s.getProfile()).toEqual(profile()); expect(await s.getInstallId()).toBe(id);
  });
  it('settings persist, and survive deleting progress but not deleting everything', async () => {
    const s = freshStore(); expect(await s.getSetting('language')).toBeNull(); await s.setSetting('language', 'ar'); expect(await s.getSetting('language')).toBe('ar');
    await s.deleteProgress(); expect(await s.getSetting('language')).toBe('ar'); await s.deleteEverything(); expect(await s.getSetting('language')).toBeNull();
  });
  it('deleteEverything also removes the profile and install id', async () => {
    const s = freshStore(); const id = await s.getInstallId(); await s.saveProfile(profile()); await s.deleteEverything();
    expect(await s.getProfile()).toBeNull(); expect(await s.getInstallId()).not.toBe(id);
  });
});
