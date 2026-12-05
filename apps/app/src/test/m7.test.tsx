import { describe, it, expect, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';
import { History } from '../pages/History';
import { I18nProvider } from '../i18n';
import { listCases } from '../content';
import type { AttemptRecord, StoredResult } from '../store/types';
import type { Register } from '../registration';
import { CASE, answerCorrectly, chooseSetup, measureOrgan, openSubmit } from './scan';
import { freshStore, profile } from './testkit';

vi.mock('../sim/ScenePanel', () => ({ default: () => <div data-testid="scene" /> }));
const never: Register = async () => { throw new Error('the app must not use the network'); };
const result = (total: number): StoredResult => ({ answers: { findings: [], diagnosisId: null }, keyCaptureId: null, total, possible: 100, domains: [], rulesVersion: '1.0.0' });
const attempt = (o: Partial<AttemptRecord>): AttemptRecord => ({ id: 'a1', caseId: CASE, caseVersion: 6, scoringRulesVersion: '1.0.0', simVersion: '0.5.0', startedAt: '2026-12-01T10:00:00.000Z', status: 'submitted', score: 60, result: result(60), ...o });
const openHistory = async (user: ReturnType<typeof userEvent.setup>) => user.click(await screen.findByRole('button', { name: 'History' }));

describe('attempt history (Milestone 7a)', () => {
  it('says so when there are no attempts yet', async () => {
    const store = freshStore(); await store.saveProfile(profile()); const user = userEvent.setup(); render(<App store={store} register={never} />);
    await user.click(await screen.findByRole('button', { name: 'History' })); expect(await screen.findByRole('heading', { name: 'Your attempts' })).toBeInTheDocument();
    expect(screen.getByText(/have not made any attempts yet/i)).toBeInTheDocument(); expect(screen.queryAllByTestId('attempt-row')).toHaveLength(0);
  });
  it('lists every attempt newest first, with status and score; only a submitted attempt can be reopened', async () => {
    const store = freshStore(); await store.saveProfile(profile());
    await store.createAttempt(attempt({ id: 'old', startedAt: '2026-12-01T10:00:00.000Z', result: result(60), score: 60 }));
    await store.createAttempt(attempt({ id: 'new', startedAt: '2026-12-03T09:30:00.000Z', result: result(85.25), score: 85.25 }));
    await store.createAttempt(attempt({ id: 'mid', startedAt: '2026-12-02T08:00:00.000Z', status: 'in_progress', score: undefined, result: undefined }));
    await store.createAttempt(attempt({ id: 'gone', startedAt: '2026-12-02T07:00:00.000Z', status: 'abandoned', score: undefined, result: undefined }));
    const user = userEvent.setup(); render(<App store={store} register={never} />); await openHistory(user);
    const rows = await screen.findAllByTestId('attempt-row'); expect(rows).toHaveLength(4);
    expect(rows[0]).toHaveTextContent('Submitted'); expect(rows[0]).toHaveTextContent('Score: 85.3 out of 100'); expect(rows[0]).toHaveTextContent(/3 Dec 2026|Dec 3, 2026/);
    expect(rows[1]).toHaveTextContent('Not finished'); expect(rows[2]).toHaveTextContent('Abandoned'); expect(rows[3]).toHaveTextContent('Score: 60.0 out of 100');
    expect(rows.map(r => within(r).queryAllByRole('button', { name: 'View debrief' }).length)).toEqual([1, 0, 0, 1]);
    expect(rows[0]).toHaveTextContent('Case version 6 · scoring rules 1.0.0');
  });
  it('a real attempt can be reopened from the history, shows the same score, and Back returns to the history', async () => {
    const store = freshStore(); await store.saveProfile(profile()); const user = userEvent.setup(); render(<App store={store} register={never} />);
    await user.click(await screen.findByRole('button', { name: /view briefing/i })); await user.click(screen.getByRole('button', { name: /begin/i })); await user.click(await screen.findByRole('button', { name: /open scanning workspace/i }));
    await chooseSetup(user); await measureOrgan(user); await openSubmit(user); await answerCorrectly(user); await user.click(screen.getByRole('button', { name: /^submit$/i }));
    expect(await screen.findByRole('heading', { name: 'Debrief' })).toBeInTheDocument(); const first = screen.getByTestId('total-score').textContent;
    await user.click(screen.getByRole('button', { name: /back to cases/i })); await openHistory(user);
    const row = (await screen.findAllByTestId('attempt-row'))[0]!; expect(row).toHaveTextContent('Submitted'); expect(row).toHaveTextContent('Score: 100.0 out of 100');
    await user.click(within(row).getByRole('button', { name: 'View debrief' }));
    expect(await screen.findByRole('heading', { name: 'Debrief' })).toBeInTheDocument(); expect(screen.getByTestId('total-score').textContent).toBe(first);   // rebuilt from storage, not from memory
    await user.click(screen.getByRole('button', { name: 'Back to your attempts' })); expect(await screen.findByRole('heading', { name: 'Your attempts' })).toBeInTheDocument();
  });
  it('an attempt whose case version is not in this app is listed (by case id) and fails gracefully, with Back going to the history', async () => {
    const store = freshStore(); await store.saveProfile(profile()); await store.createAttempt(attempt({ id: 'x', caseId: 'case-from-another-build', caseVersion: 99 }));
    const user = userEvent.setup(); render(<App store={store} register={never} />); await openHistory(user);
    const row = await screen.findByTestId('attempt-row'); expect(row).toHaveTextContent('case-from-another-build');
    await user.click(within(row).getByRole('button', { name: 'View debrief' })); expect(await screen.findByRole('alert')).toHaveTextContent('This attempt could not be opened.');
    await user.click(screen.getByRole('button', { name: 'Back to your attempts' })); expect(await screen.findByRole('heading', { name: 'Your attempts' })).toBeInTheDocument();
  });
  it('Arabic: the screen is Arabic, the page flips to right-to-left, and dates keep Western digits', () => {
    const cases = listCases(true, 'ar'); const a = attempt({ id: 'ar1', startedAt: '2026-12-03T09:30:00.000Z', result: result(85), score: 85 });
    render(<I18nProvider initial="ar"><History attempts={[a]} cases={cases} onOpen={() => {}} onBack={() => {}} /></I18nProvider>);
    expect(screen.getByRole('heading', { name: 'محاولاتك' })).toBeInTheDocument(); expect(document.documentElement.dir).toBe('rtl');
    const text = screen.getByTestId('attempt-row').textContent ?? ''; expect(text).toContain('تم التسليم'); expect(/[\u0660-\u0669]/.test(text)).toBe(false); expect(text).toMatch(/2026/);
    expect(screen.getByRole('button', { name: 'عرض التقييم' })).toBeInTheDocument();
  });
});
