import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { CONSENT_VERSION, type RegistrationRequest } from '@usim/registration-schema';
import App from '../App';
import { NOTICE_VERSION } from '../pages/PrivacyNotice';
import { RegistrationError, type Register } from '../registration';
import { SCORING_RULES_VERSION } from '@usim/scoring';
import { SIM_CORE_VERSION } from '@usim/sim-core';
import { freshStore, profile } from './testkit';

vi.mock('../sim/ScenePanel', () => ({ default: () => <div data-testid="scene" /> }));   // WebGL needs a real browser; covered by typecheck, build and the pose-agreement test

const ID = '9d5b9c1a-6a0e-4a5e-9f36-6b8c5d3a7e11';
const okRegister = () => vi.fn(async (_req: RegistrationRequest) => ({ registrationId: ID }));
const neverCalled = () => vi.fn(async () => { throw new Error('the app must not use the network after registration'); });
const grading = JSON.parse(readFileSync(resolve(process.cwd(), '../../content/demo-case-001/grading.json'), 'utf8'));

async function fill(user: ReturnType<typeof userEvent.setup>, o: { name?: string; uni?: string; num?: string; consent?: boolean } = {}) {
  await user.type(screen.getByLabelText('Full name'), o.name ?? '  Sam   Student '); await user.type(screen.getByLabelText('University name'), o.uni ?? 'University of Example');
  await user.type(screen.getByLabelText('University number'), o.num ?? '2021-04417'); if (o.consent !== false) await user.click(screen.getByRole('checkbox'));
}
const submit = (user: ReturnType<typeof userEvent.setup>) => user.click(screen.getByRole('button', { name: /register|try again/i }));

describe('first run: mandatory registration', () => {
  it('shows the privacy notice and the form, and nothing else, before registration', async () => {
    render(<App store={freshStore()} register={okRegister()} />);
    expect(await screen.findByRole('heading', { name: /welcome/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /privacy notice/i })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Cases' })).not.toBeInTheDocument(); expect(screen.queryByRole('button', { name: /settings/i })).not.toBeInTheDocument();
  });
  it('the privacy notice version is the consent version that gets stored (they cannot drift apart)', () => expect(NOTICE_VERSION).toBe(CONSENT_VERSION));
  it('blocks an incomplete form with a message per field, sends nothing, and focuses the first problem', async () => {
    const reg = okRegister(); const user = userEvent.setup(); render(<App store={freshStore()} register={reg} />); await screen.findByRole('heading', { name: /welcome/i });
    await user.click(screen.getByRole('button', { name: /register/i }));
    expect(reg).not.toHaveBeenCalled(); expect(screen.getAllByText(/is required|too short|agree/i).length).toBeGreaterThanOrEqual(3); expect(screen.getByLabelText('Full name')).toHaveFocus();
    expect(screen.getByLabelText('Full name')).toHaveAttribute('aria-invalid', 'true');
  });
  it('requires explicit consent even when the details are valid', async () => {
    const reg = okRegister(); const user = userEvent.setup(); render(<App store={freshStore()} register={reg} />); await screen.findByRole('heading', { name: /welcome/i });
    expect(screen.getByRole('checkbox')).not.toBeChecked();                              // never pre-ticked
    await fill(user, { consent: false }); await submit(user);
    expect(reg).not.toHaveBeenCalled(); expect(screen.getByText(/tick the box to agree/i)).toBeInTheDocument();
  });
  it('rejects markup or formula-like input before it leaves the device', async () => {
    const reg = okRegister(); const user = userEvent.setup(); render(<App store={freshStore()} register={reg} />); await screen.findByRole('heading', { name: /welcome/i });
    await fill(user, { name: '<b>Sam</b>', num: '=1+1' }); await submit(user); expect(reg).not.toHaveBeenCalled(); expect(screen.getAllByText(/characters that are not allowed/i)).toHaveLength(2);
  });
  it('registers once with the exact payload, stores the profile locally, then opens the app', async () => {
    const reg = okRegister(), store = freshStore(); const user = userEvent.setup(); render(<App store={store} register={reg} />); await screen.findByRole('heading', { name: /welcome/i });
    await fill(user); await submit(user);
    expect(await screen.findByRole('heading', { name: 'Cases' })).toBeInTheDocument();
    expect(reg).toHaveBeenCalledTimes(1); const req = reg.mock.calls[0]![0];
    expect(req).toMatchObject({ fullName: 'Sam Student', universityName: 'University of Example', universityNumber: '2021-04417', consentAccepted: true, consentVersion: CONSENT_VERSION, platform: 'windows' });
    expect(req.installId).toBe(await store.getInstallId()); expect(req.appVersion).toMatch(/^\d+\.\d+\.\d+/);
    expect(await store.getProfile()).toMatchObject({ fullName: 'Sam Student', registrationId: ID, installId: req.installId, consentVersion: CONSENT_VERSION });
    expect(screen.getByText('Sam Student')).toBeInTheDocument();
  });
  it('accepts names in other scripts and keeps their direction automatic', async () => {
    const reg = okRegister(); const user = userEvent.setup(); render(<App store={freshStore()} register={reg} />); await screen.findByRole('heading', { name: /welcome/i });
    expect(screen.getByLabelText('Full name')).toHaveAttribute('dir', 'auto');
    await fill(user, { name: 'أمينة يوسف', uni: 'جامعة القاهرة', num: '٢٠٢١٠٤٤١٧' }); await submit(user); await screen.findByRole('heading', { name: 'Cases' }); expect(reg.mock.calls[0]![0].fullName).toBe('أمينة يوسف');
  });
  it('while offline the gate stays shut, explains why, keeps what was typed, and a retry reuses the same install id', async () => {
    const store = freshStore(); const calls: string[] = []; let n = 0;
    const reg: Register = async req => { calls.push(req.installId); if (n++ < 2) throw new RegistrationError('offline'); return { registrationId: ID }; };
    const user = userEvent.setup(); render(<App store={store} register={reg} />); await screen.findByRole('heading', { name: /welcome/i }); await fill(user); await submit(user);
    expect(await screen.findByRole('alert')).toHaveTextContent(/connect to the internet/i); expect(screen.queryByRole('heading', { name: 'Cases' })).not.toBeInTheDocument();
    expect(screen.getByLabelText('Full name')).toHaveValue('  Sam   Student '); expect(await store.getProfile()).toBeNull();
    await submit(user); await waitFor(() => expect(calls).toHaveLength(2)); expect(screen.queryByRole('heading', { name: 'Cases' })).not.toBeInTheDocument();
    await submit(user); expect(await screen.findByRole('heading', { name: 'Cases' })).toBeInTheDocument();
    expect(new Set(calls).size).toBe(1);                                                // one installation => one server record, however many retries
  });
  it('explains each kind of failure in plain words', async () => {
    for (const [kind, text] of [['busy', /busy/i], ['rejected', /could not accept/i], ['server', /on our side/i], ['not_configured', /no registration server/i]] as const) {
      const user = userEvent.setup(); const { unmount } = render(<App store={freshStore()} register={async () => { throw new RegistrationError(kind); }} />);
      await screen.findByRole('heading', { name: /welcome/i }); await fill(user); await submit(user); expect(await screen.findByRole('alert')).toHaveTextContent(text); unmount();
    }
  });
  it('if the device cannot save the result, says so and a retry does not register a second time on the server (same install id)', async () => {
    const store = freshStore(), real = store.saveProfile.bind(store); let fail = true; store.saveProfile = async p => { if (fail) { fail = false; throw new Error('disk full'); } return real(p); };
    const ids: string[] = []; const reg: Register = async req => { ids.push(req.installId); return { registrationId: ID }; };
    const user = userEvent.setup(); render(<App store={store} register={reg} />); await screen.findByRole('heading', { name: /welcome/i }); await fill(user); await submit(user);
    expect(await screen.findByRole('alert')).toHaveTextContent(/couldn't save/i); await submit(user); await screen.findByRole('heading', { name: 'Cases' }); expect(new Set(ids).size).toBe(1);
  });
});

describe('every later launch: fully offline', () => {
  it('goes straight to the cases without ever calling the network', async () => {
    const store = freshStore(); await store.saveProfile(profile()); const reg = neverCalled();
    render(<App store={store} register={reg as never} />); expect(await screen.findByRole('heading', { name: 'Cases' })).toBeInTheDocument(); expect(screen.queryByRole('heading', { name: /welcome/i })).not.toBeInTheDocument(); expect(reg).not.toHaveBeenCalled();
  });
  it('shows a clear message instead of a blank screen if device storage cannot be opened', async () => {
    const store = freshStore(); store.getProfile = async () => { throw new Error('blocked'); };
    render(<App store={store} register={neverCalled() as never} />); expect(await screen.findByRole('alert')).toHaveTextContent(/storage could not be opened/i);
  });
  it('shows demo content only when allowed, labelled; release builds show an honest empty state', async () => {
    const store = freshStore(); await store.saveProfile(profile());
    const { unmount } = render(<App store={store} register={neverCalled() as never} allowDemo />); expect(await screen.findByRole('note')).toHaveTextContent(/not clinically reviewed/i); unmount();
    render(<App store={store} register={neverCalled() as never} allowDemo={false} />); expect(await screen.findByText(/no cases are available/i)).toBeInTheDocument();
  });
  it('catalogue → briefing → local attempt → clinical briefing → workspace, pinning the versions; progress shows on return', async () => {
    const store = freshStore(); await store.saveProfile(profile()); const user = userEvent.setup(); render(<App store={store} register={neverCalled() as never} />);
    expect(await screen.findByText(/progress: not started/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /view briefing/i })); await user.click(screen.getByRole('button', { name: /begin/i }));
    expect(await screen.findByRole('heading', { name: /clinical briefing/i })).toBeInTheDocument();
    const [a] = await store.listAttempts(); expect(a).toMatchObject({ caseId: 'demo-001-phantom-renal-long-axis', status: 'in_progress', scoringRulesVersion: SCORING_RULES_VERSION, simVersion: SIM_CORE_VERSION });
    await user.click(screen.getByRole('button', { name: /open scanning workspace/i })); expect(await screen.findByTestId('scene')).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: /simulated ultrasound image/i })).not.toBeInTheDocument();      // nothing is pre-selected
    await user.click(screen.getByRole('button', { name: /settings/i })); await user.click(screen.getByRole('button', { name: /back/i }));
    expect(await screen.findByText(/progress: in progress/i)).toBeInTheDocument();
  });
  it('shows no answer-key text anywhere in the learner flow', async () => {
    const store = freshStore(); await store.saveProfile(profile()); const user = userEvent.setup(); const { container } = render(<App store={store} register={neverCalled() as never} />);
    await user.click(await screen.findByRole('button', { name: /view briefing/i })); await user.click(screen.getByRole('button', { name: /begin/i })); await user.click(await screen.findByRole('button', { name: /open scanning workspace/i }));
    await screen.findByTestId('scene'); expect(container.textContent).not.toContain(grading.explanation); expect(container.textContent).not.toContain('PLACEHOLDER TEXT');
  });
});

describe('settings', () => {
  it('shows who is registered and what is stored; deleting progress keeps the registration', async () => {
    const store = freshStore(); await store.saveProfile(profile()); const user = userEvent.setup(); render(<App store={store} register={neverCalled() as never} />);
    await user.click(await screen.findByRole('button', { name: /view briefing/i })); await user.click(screen.getByRole('button', { name: /begin/i })); await screen.findByRole('heading', { name: /clinical briefing/i });
    expect(await store.listAttempts()).toHaveLength(1);
    await user.click(screen.getByRole('button', { name: /settings/i }));
    const about = within(screen.getByRole('main')); expect(about.getByText('2021-04417')).toBeInTheDocument(); expect(about.getAllByText(/stored only on this device/i).length).toBeGreaterThanOrEqual(1);
    await user.click(screen.getByRole('button', { name: /delete my progress/i })); expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /cancel/i })); expect(await store.listAttempts()).toHaveLength(1);                // cancelling deletes nothing
    await user.click(screen.getByRole('button', { name: /delete my progress/i })); await user.click(screen.getByRole('button', { name: /yes, delete/i }));
    await waitFor(async () => expect(await store.listAttempts()).toHaveLength(0)); expect(await store.getProfile()).not.toBeNull();
    await user.click(screen.getByRole('button', { name: /back/i })); expect(await screen.findByText(/progress: not started/i)).toBeInTheDocument();
  });
});
