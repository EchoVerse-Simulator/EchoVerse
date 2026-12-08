import { describe, it, expect, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { INITIAL_PROBE_STATE, deriveSessionFacts } from '@usim/sim-core';
import App from '../App';
import { arProgress, enProgress } from '../i18n/progress';
import { resumeState } from '../resume';
import { SessionRecorder } from '../sim/recorder';
import type { LocalStore } from '../store/types';
import { CASE, answerCorrectly, chooseSetup, measureOrgan, openSubmit, type User } from './scan';
import { freshStore, waitForEvents } from './testkit';

vi.mock('../sim/ScenePanel', () => ({ default: () => <div data-testid="scene" /> }));

async function start(store: LocalStore) {
  const user = userEvent.setup(); render(<App store={store} />);
  await user.click(await screen.findByRole('button', { name: /view briefing/i })); await user.click(screen.getByRole('button', { name: /begin/i }));
  await user.click(await screen.findByRole('button', { name: /open scanning workspace/i }));
  return user;
}
const history = (user: User) => user.click(screen.getByRole('button', { name: 'History' }));
const carryOn = async (user: User) => {
  await user.click(await screen.findByRole('button', { name: enProgress['history.resume'] })); await screen.findByRole('main', { name: /scanning/i });
};
const press = (key: string) => fireEvent.keyDown(screen.getByRole('main'), { key });
const submit = (user: User) => user.click(screen.getByRole('button', { name: /^submit$/i }));
const only = async (store: LocalStore) => { const all = await store.listAttempts(); expect(all).toHaveLength(1); return all[0]!; };

describe('continuing an unfinished attempt', () => {
  it('restores the setup, measurement, help and answers, and scores like an uninterrupted attempt', async () => {
    const work = async (user: User) => {
      await chooseSetup(user); await measureOrgan(user);
      await user.click(screen.getByRole('button', { name: 'Help' })); await user.click(await screen.findByRole('button', { name: /^hint 1/i }));
      await user.click(screen.getByRole('button', { name: 'Yes, use it' }));
      await openSubmit(user); await answerCorrectly(user);
    };
    const straight = freshStore(); let user = await start(straight); await work(user); await submit(user);
    await screen.findByRole('heading', { name: 'Debrief' }); const expected = (await only(straight)).result!; cleanup();

    const store = freshStore(); user = await start(store); await work(user); await history(user);
    expect((await only(store)).draft?.answers.diagnosisId).toBeTruthy();
    await carryOn(user);
    expect(screen.getByTestId('recorded-list')).toHaveTextContent('100.0');
    await user.click(screen.getByRole('button', { name: /^freeze/i })); await user.click(screen.getByRole('button', { name: /save/i })); await user.click(screen.getByRole('button', { name: /^unfreeze/i }));
    expect(screen.getByRole('combobox', { name: /^probe/i })).toHaveValue('curvilinear'); expect(screen.getByRole('combobox', { name: /^preset/i })).toHaveValue('abdomen');
    await openSubmit(user); expect(screen.getByRole('radio', { name: /normal appearance/i })).toBeChecked();
    await submit(user); await screen.findByRole('heading', { name: 'Debrief' });
    const done = await only(store);
    expect(done.status).toBe('submitted'); expect(done.draft).toBeUndefined();
    expect(done.result!.domains).toEqual(expected.domains); expect(done.result!.total).toBeLessThan(100);   // the hint still counts
    const events = await store.listEvents(done.id);
    expect(events.map(e => e.seq)).toEqual(events.map((_, i) => i + 1));   // nothing overwritten, no gaps
    expect(deriveSessionFacts(events).captures.map(c => c.captureId)).toEqual(['cap1', 'cap2']);   // numbering continues, so the new image counts
  });

  it('keeps the probe log right: moving back to the start position after continuing is recorded', async () => {
    const store = freshStore(); const user = await start(store); await chooseSetup(user);
    press('ArrowRight'); const id = (await store.listAttempts())[0]!.id;
    await history(user); await waitForEvents(store, id, e => resumeState(e).pose.xMm !== INITIAL_PROBE_STATE.xMm);
    await carryOn(user); press('ArrowLeft'); await history(user);
    await waitForEvents(store, id, e => resumeState(e).pose.xMm === INITIAL_PROBE_STATE.xMm);
  });

  it('finishes a submission that was logged but whose result was never written', async () => {
    const store = freshStore(), real = store.updateAttempt.bind(store);
    store.updateAttempt = (id, patch) => (patch.status === 'submitted' ? Promise.reject(new Error('disk full')) : real(id, patch));   // only the last write fails
    const user = await start(store); await chooseSetup(user); await measureOrgan(user); await openSubmit(user); await answerCorrectly(user); await submit(user);
    await screen.findByRole('alert'); expect((await only(store)).status).toBe('in_progress');
    store.updateAttempt = real; await history(user);
    await user.click(await screen.findByRole('button', { name: enProgress['history.resume'] }));
    expect(await screen.findByRole('heading', { name: 'Debrief' })).toBeInTheDocument(); expect(screen.getByTestId('total-score')).toHaveTextContent('100.0');
    expect((await only(store)).status).toBe('submitted');
  });

  it.each([['another case version', { caseVersion: 5 }], ['another simulator', { simVersion: '0.0.1' }], ['unknown scoring rules', { scoringRulesVersion: '0.9.0' }]])(
    'does not offer it for %s, and says why', async (_n, patch) => {
      const store = freshStore();
      await store.createAttempt({ id: 'a1', caseId: CASE, caseVersion: 6, scoringRulesVersion: '1.0.0', simVersion: '0.5.0', startedAt: '2026-12-01T10:00:00.000Z', status: 'in_progress', ...patch });
      const user = userEvent.setup(); render(<App store={store} />); await user.click(await screen.findByRole('button', { name: 'History' }));
      const row = (await screen.findAllByTestId('attempt-row'))[0]!;
      expect(row).toHaveTextContent(enProgress['history.cannotResume']); expect(within(row).queryByRole('button')).toBeNull();
    });

  it('a late draft save never changes a submitted attempt', async () => {
    const store = freshStore();
    await store.createAttempt({ id: 'a1', caseId: CASE, caseVersion: 6, scoringRulesVersion: '1.0.0', simVersion: '0.5.0', startedAt: '2026-12-01T10:00:00.000Z', status: 'submitted' });
    await store.saveDraft('a1', { answers: { findings: [], diagnosisId: 'x' } });
    expect((await only(store)).draft).toBeUndefined();
  });

  it('has both new strings in Arabic', () => { for (const k of ['history.resume', 'history.cannotResume'] as const) expect(arProgress[k]).toMatch(/[\u0600-\u06FF]/); });

  it('keeps recording after the app was suspended for more than a day', async () => {
    let now = 0; const sent: number[] = [];
    const r = new SessionRecorder(async e => { sent.push(...e.map(x => x.tMs)); }, () => now);
    now = 90_000_000; r.record({ type: 'image_frozen', payload: {} }); await waitFor(async () => expect(await r.flush()).toBe(true));
    expect(sent).toEqual([86_400_000]);
  });
});
