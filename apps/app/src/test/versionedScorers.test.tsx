import { describe, it, expect, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { SCORERS, type Scorer, type Scorers } from '@usim/scoring';
import { loadDebrief } from '../debrief';
import { I18nProvider, type Lang } from '../i18n';
import { arProgress, enProgress } from '../i18n/progress';
import { Debrief } from '../pages/Debrief';
import type { LocalStore, StoredResult } from '../store/types';
import { answerCorrectly, chooseSetup, measureOrgan, openSubmit, openWorkspace } from './scan';

vi.mock('../sim/ScenePanel', () => ({ default: () => <div data-testid="scene" /> }));

/** A real attempt, made and submitted through the real workspace. */
async function submitted() {
  let done = ''; const { store, user, id } = await openWorkspace({ onFinished: x => { done = x; } });
  await chooseSetup(user); await measureOrgan(user); await openSubmit(user); await answerCorrectly(user);
  await user.click(screen.getByRole('button', { name: /^submit$/i })); await waitFor(() => expect(done).toBe(id));
  cleanup(); return { store, id };
}
const saved = async (store: LocalStore, id: string) => (await store.listAttempts()).find(a => a.id === id)!.result!;
/** Makes the record look like one written before snapshots existed. */
async function makeOld(store: LocalStore, id: string, patch: Partial<StoredResult> = {}) {
  const { snapshot: _s, ...rest } = await saved(store, id); await store.updateAttempt(id, { result: { ...rest, ...patch } });
}
const changed: Scorer = (g, a) => { const s = SCORERS['1.0.0']!(g, a); return { ...s, total: s.total - 7 }; };
const broken: Scorer = () => { throw new Error('cannot score'); };

describe('a debrief never changes after submission', () => {
  it('saves the full score, in a form that survives a JSON round trip', async () => {
    const { store, id } = await submitted(); const r = await saved(store, id);
    expect(r.snapshot!.total).toBe(r.total); expect(r.snapshot!.rulesVersion).toBe(r.rulesVersion);
    expect(JSON.parse(JSON.stringify(r.snapshot))).toEqual(r.snapshot);
  });
  it('shows the saved score even if the rules changed or are gone', async () => {
    const { store, id } = await submitted(); const r = await saved(store, id);
    for (const scorers of [{ '1.0.0': changed }, { '1.0.0': broken }, {}] as Scorers[]) {
      const d = await loadDebrief(store, id, scorers); expect(d.detail).toBe('saved'); expect(d.score).toEqual(r.snapshot);
    }
  });
  it('an older attempt is scored again with its own rules and gives the same result', async () => {
    const { store, id } = await submitted(); const before = (await saved(store, id)).snapshot;
    await makeOld(store, id);
    const d = await loadDebrief(store, id); expect(d.detail).toBe('rebuilt'); expect(d.score).toEqual(before);
  });
  it('an older attempt that cannot be reproduced shows only the saved totals', async () => {
    const { store, id } = await submitted(); const r = await saved(store, id);
    await makeOld(store, id);
    for (const scorers of [{ '1.0.0': changed }, { '1.0.0': broken }, { '2.0.0': changed }] as Scorers[]) {
      const d = await loadDebrief(store, id, scorers);
      expect(d.detail).toBe('unavailable'); expect(d.score.total).toBe(r.total); expect(d.score.feedback).toEqual([]);
      expect(d.score.domains.map(x => x.earned)).toEqual(r.domains.map(x => x.earned));
    }
  });
  it.each<[Lang, string, string]>([['en', enProgress['debrief.detailUnavailable'], 'What to improve'], ['ar', arProgress['debrief.detailUnavailable'], 'ما يمكن تحسينه']])(
    'says so on screen (%s), and only then', async (lang, note, feedbackHeading) => {
      const { store, id } = await submitted();
      const show = () => render(<I18nProvider initial={lang}><Debrief store={store} attemptId={id} onBack={() => {}} /></I18nProvider>);
      show(); expect(await screen.findByRole('heading', { name: feedbackHeading })).toBeInTheDocument(); expect(screen.queryByText(note)).toBeNull(); cleanup();
      await makeOld(store, id, { rulesVersion: '0.9.0' });
      show(); expect(await screen.findByText(note)).toBeInTheDocument(); expect(screen.queryByRole('heading', { name: feedbackHeading })).toBeNull();
      expect(screen.getByTestId('total-score')).toHaveTextContent('100');
    });
});
