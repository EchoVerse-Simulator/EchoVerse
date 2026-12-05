import { waitFor } from '@testing-library/react';
import { expect } from 'vitest';
import type { SessionEvent } from '@usim/sim-core';
import { IdbStore } from '../store/idb';
import type { LocalStore, Profile } from '../store/types';

let n = 0;
/** A brand-new, empty on-device store for each test. */
export const freshStore = (): LocalStore => new IdbStore(`test-${Date.now()}-${n++}`);
export const profile = (o: Partial<Profile> = {}): Profile => ({ installId: '3b241101-e2bb-4255-8caf-4136c566a962', fullName: 'Sam Student', universityName: 'University of Example',
  universityNumber: '2021-04417', registrationId: '9d5b9c1a-6a0e-4a5e-9f36-6b8c5d3a7e11', consentVersion: '2026-12-02-v1', registeredAt: '2026-12-02T10:00:00.000Z', ...o });
/** Polls the on-device session log until `ok` is satisfied, then returns the events. */
export const waitForEvents = (store: LocalStore, attemptId: string, ok: (e: SessionEvent[]) => boolean, timeout = 2500) =>
  waitFor(async () => { const e = await store.listEvents(attemptId); expect(ok(e), JSON.stringify(e.map(x => x.type))).toBe(true); return e; }, { timeout });
