import { describe, it, expect, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';
import { I18nProvider, type Lang } from '../i18n';
import { arProgress, enProgress } from '../i18n/progress';
import { ProgressBackup } from '../pages/ProgressBackup';
import { MAX_PROGRESS_CHARS, ProgressError, PROGRESS_FORMAT, buildProgress, importProgress, parseProgress, progressFileName, serializeProgress, type ProgressErrorCode } from '../progress';
import type { AttemptRecord, LocalStore } from '../store/types';
import { answerCorrectly, chooseSetup, measureOrgan, openSubmit, openWorkspace, type User } from './scan';
import { freshStore, waitForEvents } from './testkit';

vi.mock('../sim/ScenePanel', () => ({ default: () => <div data-testid="scene" /> }));

/** One finished attempt (with its saved score) and one unfinished attempt (with a draft), both made through the real workspace. */
async function realStore() {
  const store = freshStore();
  let w = await openWorkspace({ store }); await chooseSetup(w.user); await measureOrgan(w.user); await openSubmit(w.user); await answerCorrectly(w.user);
  await w.user.click(screen.getByRole('button', { name: /^submit$/i })); await waitFor(async () => expect((await store.listAttempts())[0]!.status).toBe('submitted'));
  cleanup();
  w = await openWorkspace({ store }); await chooseSetup(w.user); await measureOrgan(w.user); await openSubmit(w.user); await answerCorrectly(w.user);
  await waitFor(async () => expect((await store.listAttempts()).find(a => a.id === w.id)?.draft?.answers.diagnosisId).toBeTruthy());
  await waitForEvents(store, w.id, e => e.length > 4); cleanup();
  return { store, unfinished: w.id };
}
const code = (text: string): ProgressErrorCode | 'ok' => { try { parseProgress(text); return 'ok'; } catch (e) { return e instanceof ProgressError ? e.code : (() => { throw e; })(); } };
const file = (o: Record<string, unknown> = {}) => JSON.stringify({ format: PROGRESS_FORMAT, formatVersion: 1, attempts: [], ...o });
const rec = (o: Partial<AttemptRecord> = {}): Record<string, unknown> => ({ id: 'a1', caseId: 'c', caseVersion: 5, scoringRulesVersion: '1.0.0', simVersion: '0.5.0', startedAt: '2026-12-02T10:00:00.000Z', status: 'in_progress', ...o });
const ev = (seq: number) => ({ seq, tMs: seq, type: 'workspace_opened', payload: {} });
const snap = (total = 80) => ({ rulesVersion: '1.0.0', total, possible: 100, domains: [{ domain: 'acquisition', earned: total, possible: 100, detail: { x: 1 } }], feedback: [{ code: 'view.none' }, { code: 'meas.wrongMethod', params: { expected: 'a', got: 'b' } }] });
const result = (total = 80, withSnap = true): Record<string, unknown> => ({ answers: { findings: ['f-a'], diagnosisId: 'dx-a' }, keyCaptureId: 'cap1', total, possible: 100, domains: [{ domain: 'acquisition', earned: total, possible: 100 }], rulesVersion: '1.0.0', ...(withSnap ? { snapshot: snap(total) } : {}) });
const withAttempts = (...items: { attempt: Record<string, unknown>; events?: unknown[] }[]) => file({ attempts: items.map(i => ({ attempt: i.attempt, events: i.events ?? [ev(1)] })) });

describe('progress file: real attempts round trip', () => {
  it('saves finished and unfinished attempts with their sessions and loads them into an empty device unchanged', async () => {
    const { store: a, unfinished } = await realStore();
    const text = serializeProgress(await buildProgress(a));
    const b = freshStore(); const outcome = await importProgress(b, text);
    expect(outcome).toEqual({ added: 2, skipped: 0 });
    const from = await a.listAttempts(), to = await b.listAttempts();
    expect(to.map(x => ({ ...x }))).toEqual(from.map(x => { const { draft, ...rest } = x; return x.status === 'in_progress' ? { ...rest, draft } : rest; }));
    expect(to.find(x => x.status === 'submitted')!.result!.snapshot).toBeTruthy();      // the saved score travels, so the debrief never changes
    expect(to.find(x => x.id === unfinished)!.draft).toBeTruthy();
    for (const x of from) expect(await b.listEvents(x.id)).toEqual(await a.listEvents(x.id));
  }, 30000);

  it('an imported attempt behaves like one made here: History lists it, it can be continued, and the debrief opens', async () => {
    const { store: a, unfinished } = await realStore();
    const b = freshStore(); await importProgress(b, serializeProgress(await buildProgress(a)));
    const user = userEvent.setup(); render(<App store={b} />);
    await user.click(await screen.findByRole('button', { name: 'History' }));
    expect(await screen.findAllByTestId('attempt-row')).toHaveLength(2);
    await user.click(await screen.findByRole('button', { name: enProgress['history.resume'] })); await screen.findByRole('main', { name: /scanning/i });
    expect((await b.listAttempts()).find(x => x.id === unfinished)!.status).toBe('in_progress');
    cleanup(); const user2 = userEvent.setup(); render(<App store={b} />);
    await user2.click(await screen.findByRole('button', { name: 'History' })); await user2.click(await screen.findByRole('button', { name: /view debrief/i }));
    await screen.findByRole('heading', { name: 'Debrief' });
  }, 40000);

  it('loading the same file again adds nothing and changes nothing', async () => {
    const { store: a } = await realStore(); const text = serializeProgress(await buildProgress(a));
    const b = freshStore(); await importProgress(b, text); const before = await b.listAttempts();
    expect(await importProgress(b, text)).toEqual({ added: 0, skipped: 2 }); expect(await b.listAttempts()).toEqual(before);
  }, 30000);

  it('holds only the known fields: no settings, no identifiers, nothing about the device', async () => {
    const { store: a } = await realStore(); await a.setSetting('language', 'ar'); await a.setSetting('textSize', 'large');
    const f = await buildProgress(a); const text = serializeProgress(f);
    expect(Object.keys(f).sort()).toEqual(['attempts', 'format', 'formatVersion']);
    const allowed = new Set(['id', 'caseId', 'caseVersion', 'scoringRulesVersion', 'simVersion', 'startedAt', 'status', 'submittedAt', 'score', 'result', 'draft']);
    for (const i of f.attempts) { expect(Object.keys(i).sort()).toEqual(['attempt', 'events']); for (const k of Object.keys(i.attempt)) expect(allowed.has(k), k).toBe(true); }
    expect(text).not.toMatch(/textSize|language|installId|profile|userAgent|http/i);
    expect(JSON.parse(text).attempts.every((i: { attempt: Record<string, unknown> }) => !('draft' in i.attempt) || i.attempt.status === 'in_progress')).toBe(true);
  }, 30000);

  it('an attempt that is already on the device is never overwritten by the file', async () => {
    const b = freshStore(); await b.createAttempt({ ...rec({ id: 'same', status: 'submitted', score: 11 }), result: undefined } as unknown as AttemptRecord);
    const out = await importProgress(b, withAttempts({ attempt: rec({ id: 'same', status: 'submitted', score: 99, result: result(99) as never }) }, { attempt: rec({ id: 'new' }) }));
    expect(out).toEqual({ added: 1, skipped: 1 });
    expect((await b.listAttempts()).find(x => x.id === 'same')).toMatchObject({ score: 11 }); expect(await b.listEvents('same')).toEqual([]);
  });
});

describe('progress file: reading is strict', () => {
  it('names the file by date only', () => { expect(progressFileName(new Date('2026-12-10T23:59:59Z'))).toBe('echoverse-progress-2026-12-10.json'); });
  it('accepts a good file, with a byte-order mark, and an empty one', () => {
    expect(parseProgress(withAttempts({ attempt: rec() }))).toHaveLength(1); expect(parseProgress(`\uFEFF${withAttempts({ attempt: rec() })}`)).toHaveLength(1); expect(parseProgress(file())).toEqual([]);
  });
  it.each<[string, string, ProgressErrorCode]>([
    ['empty text', '', 'notProgress'], ['plain words', 'hello', 'notProgress'], ['another JSON document', '{"a":1}', 'notProgress'], ['a JSON list', '[1,2]', 'notProgress'], ['a different format name', file({ format: 'other' }), 'notProgress'],
    ['a truncated progress file', withAttempts({ attempt: rec() }).slice(0, 60), 'damaged'],
    ['a newer format version', file({ formatVersion: 2 }), 'newer'], ['a far newer format version', file({ formatVersion: 99 }), 'newer'],
    ['a version of 0', file({ formatVersion: 0 }), 'damaged'], ['a text version', file({ formatVersion: '1' }), 'damaged'], ['a fractional version', file({ formatVersion: 1.5 }), 'damaged'],
    ['attempts that is not a list', file({ attempts: {} }), 'damaged'], ['an item that is not an object', file({ attempts: [1] }), 'damaged'],
    ['a missing id', withAttempts({ attempt: { ...rec(), id: undefined } }), 'damaged'], ['an id with a slash', withAttempts({ attempt: rec({ id: 'a/b' }) }), 'damaged'],
    ['an unknown status', withAttempts({ attempt: rec({ status: 'done' as never }) }), 'damaged'], ['a bad date', withAttempts({ attempt: rec({ startedAt: 'yesterday' }) }), 'damaged'],
    ['a non-integer case version', withAttempts({ attempt: rec({ caseVersion: 1.5 }) }), 'damaged'], ['a text score', withAttempts({ attempt: rec({ status: 'submitted', score: 'high' as never }) }), 'damaged'],
    ['an unfinished attempt that has a result', withAttempts({ attempt: rec({ result: result() as never }) }), 'damaged'],
    ['a saved score whose total disagrees with its snapshot', withAttempts({ attempt: rec({ status: 'submitted', result: { ...result(80), snapshot: snap(70) } as never }) }), 'damaged'],
    ['a snapshot whose possible is not 100', withAttempts({ attempt: rec({ status: 'submitted', result: { ...result(), snapshot: { ...snap(), possible: 50 } } as never }) }), 'damaged'],
    ['a feedback entry with a nested parameter', withAttempts({ attempt: rec({ status: 'submitted', result: { ...result(), snapshot: { ...snap(), feedback: [{ code: 'view.none', params: { a: { b: 1 } } }] } } as never }) }), 'damaged'],
    ['a draft that is not an object', withAttempts({ attempt: { ...rec(), draft: 5 } }), 'damaged'],
    ['an event of an unknown type', withAttempts({ attempt: rec() }, { attempt: rec({ id: 'a2' }), events: [{ seq: 1, tMs: 0, type: 'nope', payload: {} }] }), 'damaged'],
    ['an event with an out-of-range value', withAttempts({ attempt: rec(), events: [{ seq: 1, tMs: 0, type: 'setting_changed', payload: { control: 'gain', value: 5000 } }] }), 'damaged'],
    ['events that are not in order', withAttempts({ attempt: rec(), events: [ev(2), ev(1)] }), 'damaged'], ['events with the same number twice', withAttempts({ attempt: rec(), events: [ev(1), ev(1)] }), 'damaged'],
    ['the same attempt twice', withAttempts({ attempt: rec() }, { attempt: rec() }), 'damaged'],
    ['too much text', ' '.repeat(MAX_PROGRESS_CHARS + 1), 'tooBig'],
  ])('rejects %s', (_name, text, expected) => { expect(code(text)).toBe(expected); });

  it('rejects the whole file when only the last attempt is bad, and stores nothing', async () => {
    const store = freshStore(); const text = withAttempts({ attempt: rec({ id: 'good' }) }, { attempt: rec({ id: 'bad', status: 'weird' as never }) });
    await expect(importProgress(store, text)).rejects.toMatchObject({ code: 'damaged' }); expect(await store.listAttempts()).toEqual([]);
  });
  it('copies only the known fields and ignores a draft on a finished attempt', () => {
    const [item] = parseProgress(withAttempts({ attempt: { ...rec({ status: 'submitted', result: result() as never }), draft: { answers: { findings: [], diagnosisId: null } }, secret: 'x', __proto__: { polluted: true } } }));
    expect(item!.attempt).not.toHaveProperty('secret'); expect(item!.attempt).not.toHaveProperty('draft'); expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });
  it('keeps an unfinished attempt\'s draft', () => {
    const [item] = parseProgress(withAttempts({ attempt: { ...rec(), draft: { answers: { findings: ['f-a'], diagnosisId: null }, keyChoice: 'cap1' } } }));
    expect(item!.attempt.draft).toEqual({ answers: { findings: ['f-a'], diagnosisId: null }, keyChoice: 'cap1' });
  });
});

describe('progress file: storing is all or nothing', () => {
  it('a failure part-way leaves the device exactly as it was', async () => {
    const store = freshStore(); await store.createAttempt(rec({ id: 'old' }) as unknown as AttemptRecord);
    const items = [{ attempt: rec({ id: 'one' }) as unknown as AttemptRecord, events: [ev(1)] as never }, { attempt: rec({ id: 'two' }) as unknown as AttemptRecord, events: [{ seq: 1, tMs: 0, type: 'x', payload: { f: () => 1 } }] as never }];
    await expect(store.importAttempts(items)).rejects.toBeTruthy();
    expect((await store.listAttempts()).map(a => a.id)).toEqual(['old']); expect(await store.listEvents('one')).toEqual([]);
  });
  it('reports a store failure as such, and stores nothing', async () => {
    const store = freshStore(); store.importAttempts = () => Promise.reject(new Error('disk full'));
    await expect(importProgress(store, withAttempts({ attempt: rec() }))).rejects.toMatchObject({ code: 'storeFailed' });
  });
});

const inApp = (store: LocalStore, lang: Lang = 'en', textMode = false) => render(<I18nProvider initial={lang}><ProgressBackup store={store} textMode={textMode} /></I18nProvider>);
const upload = (user: User, content: string, name = 'p.json') => user.upload(screen.getByTestId('progress-file'), new File([content], name, { type: 'application/json' }));

describe('Settings: save and load progress (Windows route: system dialogs)', () => {
  it('saves a file named by date whose content loads back', async () => {
    const { store } = await realStore(); const blobs: Blob[] = [];
    URL.createObjectURL = vi.fn((b: Blob) => { blobs.push(b); return 'blob:test'; }); URL.revokeObjectURL = vi.fn();
    const names: string[] = []; const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) { names.push(this.download); });
    const user = userEvent.setup(); inApp(store);
    await user.click(screen.getByRole('button', { name: enProgress['progress.save'] }));
    expect(await screen.findByText('Your device will now ask where to save the file. Attempts: 2.')).toBeInTheDocument();
    expect(names).toHaveLength(1); expect(names[0]).toMatch(/^echoverse-progress-\d{4}-\d\d-\d\d\.json$/);
    expect(blobs[0]!.type).toBe('application/json'); expect(parseProgress(await blobs[0]!.text())).toHaveLength(2);
    click.mockRestore();
  }, 30000);

  it('says so and saves nothing when there is no progress', async () => {
    const store = freshStore(); const make = vi.fn(() => 'blob:x'); URL.createObjectURL = make;
    const user = userEvent.setup(); inApp(store); await user.click(screen.getByRole('button', { name: enProgress['progress.save'] }));
    expect(await screen.findByRole('alert')).toHaveTextContent(enProgress['progress.exportEmpty']); expect(make).not.toHaveBeenCalled();
  });

  it('loads a chosen file and reports what was added and what was already there', async () => {
    const { store: a } = await realStore(); const text = serializeProgress(await buildProgress(a));
    const store = freshStore(); const user = userEvent.setup(); inApp(store);
    await upload(user, text); expect(await screen.findByText('Attempts added: 2.')).toBeInTheDocument(); expect(await store.listAttempts()).toHaveLength(2);
    await upload(user, text); expect(await screen.findByText('Already on this device and left unchanged: 2.')).toBeInTheDocument(); expect(screen.queryByText(/Attempts added/)).toBeNull();
  }, 30000);

  it.each<[string, string, string]>([
    ['a file that is not a progress file', 'hello', enProgress['progress.error.notProgress']],
    ['a damaged file', withAttempts({ attempt: rec() }).slice(0, 50), enProgress['progress.error.damaged']],
    ['a newer file', file({ formatVersion: 7 }), enProgress['progress.error.newer']],
  ])('shows a clear message for %s and loads nothing', async (_n, content, message) => {
    const store = freshStore(); const user = userEvent.setup(); inApp(store); await upload(user, content);
    expect(await screen.findByRole('alert')).toHaveTextContent(message); expect(await store.listAttempts()).toEqual([]);
  });
  it('says an empty progress file holds no attempts', async () => { const user = userEvent.setup(); inApp(freshStore()); await upload(user, file()); expect(await screen.findByText(enProgress['progress.importedNone'])).toBeInTheDocument(); });
  it('reports a file that cannot be read', async () => {
    const user = userEvent.setup(); inApp(freshStore()); const f = new File(['{}'], 'p.json'); f.text = () => Promise.reject(new Error('gone'));
    await user.upload(screen.getByTestId('progress-file'), f); expect(await screen.findByRole('alert')).toHaveTextContent(enProgress['progress.error.readFailed']);
  });
  it('is reachable from the Settings screen of the app', async () => {
    const user = userEvent.setup(); render(<App store={freshStore()} />); await user.click(await screen.findByRole('button', { name: 'Settings' }));
    expect(await screen.findByRole('heading', { name: enProgress['progress.title'] })).toBeInTheDocument();
  });
});

describe('Settings: save and load progress (Android route: text)', () => {
  it('shows the text to copy, copies it, and loads pasted text', async () => {
    const { store: a } = await realStore(); const user = userEvent.setup(); inApp(a, 'en', true);
    expect(screen.queryByRole('button', { name: enProgress['progress.save'] })).toBeNull();      // no file route: it would silently do nothing in the web view
    await user.click(screen.getByRole('button', { name: enProgress['progress.showText'] }));
    const box = await screen.findByRole('textbox', { name: enProgress['progress.textLabel'] }) as HTMLTextAreaElement; expect(parseProgress(box.value)).toHaveLength(2);
    const write = vi.fn(() => Promise.resolve()); Object.defineProperty(navigator, 'clipboard', { value: { writeText: write }, configurable: true });
    await user.click(screen.getByRole('button', { name: enProgress['progress.copy'] })); expect(write).toHaveBeenCalledWith(box.value); expect(await screen.findByText(enProgress['progress.copied'])).toBeInTheDocument();
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('no')) }, configurable: true });
    await user.click(screen.getByRole('button', { name: enProgress['progress.copy'] })); expect(await screen.findByRole('alert')).toHaveTextContent(enProgress['progress.copyFailed']);
    cleanup(); const b = freshStore(); inApp(b, 'en', true); const load = screen.getByRole('button', { name: enProgress['progress.loadPasted'] }); expect(load).toBeDisabled();
    const paste = screen.getByRole('textbox', { name: enProgress['progress.pasteLabel'] }); await user.click(paste); await user.paste(box.value);
    await user.click(load); expect(await screen.findByText('Attempts added: 2.')).toBeInTheDocument(); expect(await b.listAttempts()).toHaveLength(2); expect(paste).toHaveValue('');
  }, 40000);
  it('keeps the pasted text when it cannot be loaded, so the person can fix it', async () => {
    const user = userEvent.setup(); inApp(freshStore(), 'en', true); const paste = screen.getByRole('textbox', { name: enProgress['progress.pasteLabel'] });
    await user.click(paste); await user.paste('not a progress file'); await user.click(screen.getByRole('button', { name: enProgress['progress.loadPasted'] }));
    expect(await screen.findByRole('alert')).toHaveTextContent(enProgress['progress.error.notProgress']); expect(paste).toHaveValue('not a progress file');
  });
  it('still offers loading from a file', () => { inApp(freshStore(), 'en', true); expect(screen.getByRole('button', { name: enProgress['progress.load'] })).toBeInTheDocument(); expect(screen.getByTestId('progress-file')).not.toHaveAttribute('accept'); });
});

describe('progress strings', () => {
  it('every new string exists in Arabic, is Arabic, and keeps the same placeholders', () => {
    for (const k of Object.keys(enProgress) as (keyof typeof enProgress)[]) {
      expect(arProgress[k], k).toMatch(/[\u0600-\u06FF]/); expect(arProgress[k].match(/\{\w+\}/g)?.sort() ?? [], k).toEqual(enProgress[k].match(/\{\w+\}/g)?.sort() ?? []);
    }
  });
  it('the Arabic screen shows Arabic text and the brand name stays Latin', async () => {
    inApp(freshStore(), 'ar'); expect(screen.getByRole('heading', { name: arProgress['progress.title'] })).toBeInTheDocument();
    const user = userEvent.setup(); await upload(user, 'hello'); expect(await screen.findByRole('alert')).toHaveTextContent('EchoVerse');
  });
});
