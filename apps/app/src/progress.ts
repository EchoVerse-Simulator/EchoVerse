import { SessionEventList, type SessionEvent } from '@usim/sim-core';
import type { AttemptDraft, AttemptRecord, LocalStore, StoredResult } from './store/types';

/**
 * Progress file: one JSON document the learner saves and loads themselves. It holds attempts (finished and unfinished, with the saved score
 * and the draft of an unfinished one) and their recorded sessions. It holds no name, no device or install identifier and no settings.
 * Nothing here touches the network: the app writes text, the learner decides where it goes.
 *
 * Import adds attempts. It never changes or replaces an attempt that is already on the device (same id: skipped and counted), and it
 * either stores the whole file or nothing (a damaged, foreign or newer-format file is rejected as a whole).
 */
export const PROGRESS_FORMAT = 'echoverse-progress';
export const PROGRESS_FORMAT_VERSION = 1;
/** Largest file or text that is written or read. A real session is far smaller; the cap stops a hostile or wrong file from filling memory. */
export const MAX_PROGRESS_CHARS = 32 * 1024 * 1024;
export const MAX_ATTEMPTS = 2000;
export const MAX_EVENTS_PER_ATTEMPT = 100_000;

export interface ProgressItem { attempt: AttemptRecord; events: SessionEvent[] }
export interface ProgressFile { format: typeof PROGRESS_FORMAT; formatVersion: number; attempts: ProgressItem[] }

export type ProgressErrorCode = 'notProgress' | 'damaged' | 'newer' | 'tooBig' | 'storeFailed';
export class ProgressError extends Error {
  constructor(readonly code: ProgressErrorCode) { super(`progress file: ${code}`); this.name = 'ProgressError'; }
}

// ---- reading helpers (plain checks, no extra dependency) ----
type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const bad = (): never => { throw new ProgressError('damaged'); };
const str = (v: unknown, max: number, re?: RegExp): string => { if (typeof v !== 'string' || v.length < 1 || v.length > max || (re && !re.test(v))) bad(); return v as string; };
const num = (v: unknown, lo: number, hi: number): number => { if (typeof v !== 'number' || !Number.isFinite(v) || v < lo || v > hi) bad(); return v as number; };
const ID = /^[A-Za-z0-9_.-]+$/, VERSION = /^[0-9A-Za-z.+-]+$/, STAMP = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d{1,6})?Z$/;
const stamp = (v: unknown): string => { const s = str(v, 40, STAMP); if (Number.isNaN(Date.parse(s))) bad(); return s; };
const arr = (v: unknown, max: number): unknown[] => { if (!Array.isArray(v) || v.length > max) bad(); return v as unknown[]; };
const obj = (v: unknown): Obj => { if (!isObj(v)) bad(); return v as Obj; };

function readAnswers(v: unknown) {
  const o = obj(v);
  return { findings: arr(o.findings, 200).map(f => str(f, 200, ID)), diagnosisId: o.diagnosisId === null ? null : str(o.diagnosisId, 200, ID) };
}
function readSnapshot(v: unknown) {
  const o = obj(v);
  const domains = arr(o.domains, 50).map(d => { const x = obj(d); return { domain: str(x.domain, 60), earned: num(x.earned, -1e6, 1e6), possible: num(x.possible, 0, 1e6), detail: x.detail }; });
  const feedback = arr(o.feedback, 500).map(f => {
    const x = obj(f); const out: { code: string; params?: Record<string, string | number> } = { code: str(x.code, 40, /^[A-Za-z.]+$/) };
    if (x.params !== undefined) { const p = obj(x.params), q: Record<string, string | number> = {}; for (const k of Object.keys(p)) { const val = p[k]; if (typeof val === 'string' && val.length <= 400) q[k] = val; else if (typeof val === 'number' && Number.isFinite(val)) q[k] = val; else bad(); } out.params = q; }
    return out;
  });
  if (o.possible !== 100) bad();
  return { rulesVersion: str(o.rulesVersion, 40, VERSION), total: num(o.total, 0, 1000), possible: 100 as const, domains, feedback };
}
function readResult(v: unknown): StoredResult {
  const o = obj(v);
  const domains = arr(o.domains, 50).map(d => { const x = obj(d); return { domain: str(x.domain, 60), earned: num(x.earned, -1e6, 1e6), possible: num(x.possible, 0, 1e6) }; });
  const r: StoredResult = { answers: readAnswers(o.answers), keyCaptureId: o.keyCaptureId === null ? null : str(o.keyCaptureId, 40, ID),
    total: num(o.total, 0, 1000), possible: num(o.possible, 1, 1000), domains, rulesVersion: str(o.rulesVersion, 40, VERSION) };
  if (o.snapshot !== undefined) {
    const s = readSnapshot(o.snapshot);
    if (s.total !== r.total || s.rulesVersion !== r.rulesVersion) bad();      // the debrief shows the snapshot and History shows the totals: they must agree
    r.snapshot = s as unknown as StoredResult['snapshot'];
  }
  return r;
}
function readDraft(v: unknown): AttemptDraft {
  const o = obj(v); const d: AttemptDraft = { answers: readAnswers(o.answers) };
  if (o.keyChoice !== undefined) d.keyChoice = o.keyChoice === null ? null : str(o.keyChoice, 40, ID);
  return d;
}
/** Builds a clean record from untrusted data: only the known fields are copied, each checked. */
function readAttempt(v: unknown): AttemptRecord {
  const o = obj(v);
  const status = o.status; if (status !== 'in_progress' && status !== 'submitted' && status !== 'abandoned') bad();
  const a: AttemptRecord = { id: str(o.id, 80, ID), caseId: str(o.caseId, 80, ID), caseVersion: num(o.caseVersion, 0, 1e6), scoringRulesVersion: str(o.scoringRulesVersion, 40, VERSION),
    simVersion: str(o.simVersion, 40, VERSION), startedAt: stamp(o.startedAt), status: status as AttemptRecord['status'] };
  if (!Number.isInteger(a.caseVersion)) bad();
  if (o.submittedAt !== undefined) a.submittedAt = stamp(o.submittedAt);
  if (o.score !== undefined) a.score = num(o.score, 0, 1000);
  if (o.result !== undefined) a.result = readResult(o.result);
  if (a.status === 'in_progress' && a.result) bad();
  if (a.status === 'in_progress' && o.draft !== undefined && o.draft !== null) a.draft = readDraft(o.draft);   // a draft on a finished attempt is ignored
  return a;
}
function readEvents(v: unknown): SessionEvent[] {
  const list = arr(v, MAX_EVENTS_PER_ATTEMPT);
  const parsed = SessionEventList.safeParse(list); if (!parsed.success) bad();
  const events = (parsed as { data: SessionEvent[] }).data;
  for (let i = 1; i < events.length; i++) if (events[i]!.seq <= events[i - 1]!.seq) bad();   // sequence numbers strictly increase
  return events;
}

/** Reads and checks progress text. Throws ProgressError (nothing is returned for a file that is not entirely good). */
export function parseProgress(text: string): ProgressItem[] {
  if (text.length > MAX_PROGRESS_CHARS) throw new ProgressError('tooBig');
  const body = text.charCodeAt(0) === 0xFEFF ? text.slice(1) : text;
  let raw: unknown;
  try { raw = JSON.parse(body); } catch { throw new ProgressError(body.includes(`"${PROGRESS_FORMAT}"`) ? 'damaged' : 'notProgress'); }
  if (!isObj(raw) || raw.format !== PROGRESS_FORMAT) throw new ProgressError('notProgress');
  const ver = raw.formatVersion;
  if (typeof ver !== 'number' || !Number.isInteger(ver) || ver < 1) throw new ProgressError('damaged');
  if (ver > PROGRESS_FORMAT_VERSION) throw new ProgressError('newer');
  const list = arr(raw.attempts, MAX_ATTEMPTS), seen = new Set<string>(), items: ProgressItem[] = [];
  for (const it of list) {
    const o = obj(it), attempt = readAttempt(o.attempt), events = readEvents(o.events);
    if (seen.has(attempt.id)) bad();          // the same attempt twice in one file
    seen.add(attempt.id); items.push({ attempt, events });
  }
  return items;
}

/** Everything the learner has on this device, as a progress file (a clean copy: only the known fields). */
export async function buildProgress(store: LocalStore): Promise<ProgressFile> {
  const attempts = await store.listAttempts(), items: ProgressItem[] = [];
  for (const a of [...attempts].reverse()) {                       // oldest first, so the file reads in the order things happened
    const events = await store.listEvents(a.id);
    const { draft, ...rest } = a;
    items.push({ attempt: (a.status === 'in_progress' && draft ? { ...rest, draft } : rest) as AttemptRecord, events });
  }
  return { format: PROGRESS_FORMAT, formatVersion: PROGRESS_FORMAT_VERSION, attempts: items };
}
export function serializeProgress(f: ProgressFile): string {
  const text = `${JSON.stringify(f)}\n`;
  if (text.length > MAX_PROGRESS_CHARS) throw new ProgressError('tooBig');
  return text;
}
/** A name that says what it is and when; nothing about the person or the device. */
export const progressFileName = (now: Date = new Date()) => `echoverse-progress-${now.toISOString().slice(0, 10)}.json`;

export interface ImportOutcome { added: number; skipped: number }
/** Checks the text, then stores every new attempt in one all-or-nothing step. Attempts already on the device are left exactly as they are. */
export async function importProgress(store: LocalStore, text: string): Promise<ImportOutcome> {
  const items = parseProgress(text);
  if (items.length === 0) return { added: 0, skipped: 0 };
  try { return await store.importAttempts(items); } catch { throw new ProgressError('storeFailed'); }
}
