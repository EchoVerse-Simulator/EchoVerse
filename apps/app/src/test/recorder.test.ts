import { describe, it, expect } from 'vitest';
import * as Sim from '@usim/sim-core';
import { SessionRecorder } from '../sim/recorder';
import { PermanentError } from '../store/types';

const pose = (o: Partial<Sim.ProbeState>) => ({ ...Sim.INITIAL_PROBE_STATE, ...o });
const collect = () => { const got: Sim.SessionEvent[] = []; return { got, sink: async (e: Sim.SessionEvent[]) => { got.push(...e); } }; };

describe('session recorder (on-device log)', () => {
  it('assigns contiguous seq numbers and elapsed milliseconds; can continue an existing attempt', async () => {
    let t = 1000; const c = collect(); const r = new SessionRecorder(c.sink, () => t, 40);
    r.record({ type: 'workspace_opened', payload: {} }); t = 1250; r.record({ type: 'probe_selected', payload: { probeId: 'linear' } }); await r.flush();
    expect(c.got.map(e => [e.seq, e.tMs, e.type])).toEqual([[41, 0, 'workspace_opened'], [42, 250, 'probe_selected']]);
  });
  it('compresses probe pose to changed fields only and drops no-op poses', async () => {
    const c = collect(); const r = new SessionRecorder(c.sink);
    r.recordPose(pose({ xMm: 5.004 })); r.recordPose(pose({ xMm: 5.004, rotateDeg: 10 })); await r.flush();
    r.recordPose(pose({ xMm: 5.004, rotateDeg: 10 })); await r.flush(); r.recordPose(pose({ xMm: 5.004, rotateDeg: 10, tiltDeg: -4 })); await r.flush();
    expect(c.got.map(e => (e.payload as { changed: object }).changed)).toEqual([{ xMm: 5, rotateDeg: 10 }, { tiltDeg: -4 }]);
  });
  it('commits a pending pose BEFORE a later event, so replay order is correct', async () => {
    const c = collect(); const r = new SessionRecorder(c.sink); r.recordPose(pose({ xMm: 10 })); r.record({ type: 'probe_selected', payload: { probeId: 'linear' } }); await r.flush();
    expect(c.got.map(e => e.type)).toEqual(['probe_pose_changed', 'probe_selected']);
  });
  it('keeps everything while the device cannot store, then writes each event exactly once, in order', async () => {
    const stored: number[] = []; let fail = 2;
    const r = new SessionRecorder(async e => { if (fail-- > 0) throw new Error('QuotaExceededError'); stored.push(...e.map(x => x.seq)); });
    for (let i = 0; i < 5; i++) r.record({ type: 'workspace_opened', payload: {} });
    expect(await r.flush()).toBe(false); expect(r.pending).toBe(5); expect(await r.flush()).toBe(false);
    r.record({ type: 'workspace_opened', payload: {} }); expect(await r.flush()).toBe(true); expect(stored).toEqual([1, 2, 3, 4, 5, 6]); expect(r.pending).toBe(0);
  });
  it('drops a batch that can never be stored instead of blocking everything behind it', async () => {
    const stored: number[] = []; let first = true;
    const r = new SessionRecorder(async e => { if (first) { first = false; throw new PermanentError('attempt was deleted'); } stored.push(...e.map(x => x.seq)); });
    r.record({ type: 'workspace_opened', payload: {} }); await r.flush(); r.record({ type: 'workspace_opened', payload: {} }); expect(await r.flush()).toBe(true);
    expect(r.dropped).toBe(1); expect(stored).toEqual([2]);
  });
  it('writes at most 200 events per call', async () => {
    const sizes: number[] = []; const r = new SessionRecorder(async e => { sizes.push(e.length); });
    for (let i = 0; i < 450; i++) r.record({ type: 'workspace_opened', payload: {} }); await r.flush(); expect(sizes).toEqual([200, 200, 50]);
  });
  it('concurrent flushes never write the same events twice', async () => {
    const seen: number[] = []; const r = new SessionRecorder(async e => { await new Promise(res => setTimeout(res, 5)); seen.push(...e.map(x => x.seq)); });
    r.record({ type: 'workspace_opened', payload: {} }); r.record({ type: 'workspace_opened', payload: {} }); await Promise.all([r.flush(), r.flush(), r.flush()]); expect(seen).toEqual([1, 2]);
  });
  it('everything the recorder produces passes the shared event schema', async () => {
    const c = collect(); const r = new SessionRecorder(c.sink); r.record({ type: 'workspace_opened', payload: {} });
    r.recordPose(pose({ xMm: -140, rotateDeg: 179.99, tiltDeg: 45, pressure: 1 })); r.record({ type: 'setting_changed', payload: { control: 'frequencyMHz', value: 7.5 } }); await r.flush();
    expect(Sim.SessionEventList.safeParse(c.got).success).toBe(true);
  });
});
