import { waitFor } from '@testing-library/react';
import { expect } from 'vitest';
import type { SessionEvent } from '@usim/sim-core';
import { IdbStore } from '../store/idb';
import { FIRST_LAUNCH_NOTICE_VERSION, NOTICE_SETTING } from '../firstLaunchNotice';
import type { LocalStore } from '../store/types';

let n = 0;
/**
 * A brand-new, empty on-device store for each test. The first-launch notice is already dismissed unless `noticeSeen: false`,
 * so tests of other screens open directly on the catalogue (the notice has its own tests).
 */
export const freshStore = (o: { noticeSeen?: boolean } = {}): LocalStore => {
  const s = new IdbStore(`test-${Date.now()}-${n++}`);
  if (o.noticeSeen !== false) void s.setSetting(NOTICE_SETTING, String(FIRST_LAUNCH_NOTICE_VERSION));   // queued first on the same database, so App reads it
  return s;
};
/** Polls the on-device session log until `ok` is satisfied, then returns the events. */
export const waitForEvents = (store: LocalStore, attemptId: string, ok: (e: SessionEvent[]) => boolean, timeout = 2500) =>
  waitFor(async () => { const e = await store.listEvents(attemptId); expect(ok(e), JSON.stringify(e.map(x => x.type))).toBe(true); return e; }, { timeout });
