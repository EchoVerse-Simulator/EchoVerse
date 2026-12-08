import { INITIAL_PROBE_STATE, type ProbeState, type SessionEvent, type SessionEventInput } from '@usim/sim-core';
import { PermanentError } from '../store/types';

export type Sink = (events: SessionEvent[]) => Promise<void>;
const BATCH = 200;
const r2 = (n: number) => Math.round(n * 100) / 100;
const POSE_KEYS = ['xMm', 'zMm', 'rotateDeg', 'tiltDeg', 'rockDeg', 'pressure'] as const;

/**
 * Records what the learner does, in order, to the on-device log.
 *  - seq is assigned here and is contiguous (to continue an existing attempt pass `startSeq` and the last recorded pose).
 *  - tMs counts from the start of this sitting and is capped at the schema's 24 hours, so a long-suspended app keeps recording.
 *  - Probe pose is delta-compressed and committed at most once per flush, always BEFORE any later event (order is preserved).
 *  - If the device cannot store a batch right now, nothing is lost: it is kept and retried on the next flush.
 *    A batch that can never be stored (invalid data, attempt deleted) is dropped instead of blocking everything.
 */
export class SessionRecorder {
  private seq: number; private unsent: SessionEvent[] = []; private pendingPose: ProbeState | null = null;
  private committedPose: ProbeState; private inflight: Promise<boolean> | null = null;
  private startedAt: number; failures = 0; dropped = 0;
  constructor(private sink: Sink, private now: () => number = () => Date.now(), startSeq = 0, startPose: ProbeState = INITIAL_PROBE_STATE) { this.seq = startSeq; this.committedPose = startPose; this.startedAt = now(); }

  get pending() { return this.unsent.length; }

  record(e: SessionEventInput) { this.commitPose(); this.push(e); }
  recordPose(state: ProbeState) { this.pendingPose = state; }

  private push(e: SessionEventInput) { this.unsent.push({ seq: ++this.seq, tMs: Math.min(86_400_000, Math.max(0, Math.round(this.now() - this.startedAt))), ...e } as SessionEvent); }
  private commitPose() {
    const next = this.pendingPose; this.pendingPose = null; if (!next) return;
    const changed: Record<string, number> = {};
    for (const k of POSE_KEYS) { const v = r2(next[k]); if (Math.abs(v - r2(this.committedPose[k])) > 1e-9) changed[k] = v; }
    if (Object.keys(changed).length === 0) return;
    this.committedPose = next; this.push({ type: 'probe_pose_changed', payload: { changed } });
  }

  /** Writes everything buffered. Safe to call repeatedly or concurrently: at most one write runs at a time. Resolves true if fully stored. */
  flush(): Promise<boolean> {
    this.commitPose();
    if (this.inflight) return this.inflight.then(() => this.flush());
    this.inflight = this.drain().finally(() => { this.inflight = null; });
    return this.inflight;
  }
  private async drain(): Promise<boolean> {
    while (this.unsent.length) {
      const batch = this.unsent.slice(0, BATCH), last = batch[batch.length - 1]!.seq;
      try { await this.sink(batch); this.failures = 0; }
      catch (err) {
        if (err instanceof PermanentError) { this.dropped += batch.length; console.error('session events dropped:', err.message); }
        else { this.failures++; return false; }                // storage busy or full: keep everything and try again next flush
      }
      this.unsent = this.unsent.filter(e => e.seq > last);
    }
    return true;
  }
}
