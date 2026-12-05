import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import App from '../App';
import { SCORING_RULES_VERSION } from '@usim/scoring';
import { SIM_CORE_VERSION } from '@usim/sim-core';
import { freshStore } from './testkit';

vi.mock('../sim/ScenePanel', () => ({ default: () => <div data-testid="scene" /> }));   // WebGL needs a real browser; covered by typecheck, build and the pose-agreement test

const grading = JSON.parse(readFileSync(resolve(process.cwd(), '../../content/demo-case-001/grading.json'), 'utf8'));

describe('every later launch: fully offline', () => {
  it('opens directly on the cases (no registration, no gate) and never touches the network', async () => {
    const net = vi.fn(async () => { throw new Error('the app must not use the network'); }); vi.stubGlobal('fetch', net);
    try {
      render(<App store={freshStore()} />); expect(await screen.findByRole('heading', { name: 'Cases' })).toBeInTheDocument();
      expect(screen.queryByRole('textbox')).not.toBeInTheDocument(); expect(screen.queryByRole('checkbox')).not.toBeInTheDocument(); expect(net).not.toHaveBeenCalled();
    } finally { vi.unstubAllGlobals(); }
  });
  it('shows a clear message instead of a blank screen if device storage cannot be opened', async () => {
    const store = freshStore(); store.getSetting = async () => { throw new Error('blocked'); };
    render(<App store={store} />); expect(await screen.findByRole('alert')).toHaveTextContent(/storage could not be opened/i);
  });
  it('shows demo content only when allowed, labelled; release builds show an honest empty state', async () => {
    const store = freshStore();
    const { unmount } = render(<App store={store} allowDemo />); expect(await screen.findByRole('note')).toHaveTextContent(/not clinically reviewed/i); unmount();
    render(<App store={store} allowDemo={false} />); expect(await screen.findByText(/no cases are available/i)).toBeInTheDocument();
  });
  it('catalogue → briefing → local attempt → clinical briefing → workspace, pinning the versions; progress shows on return', async () => {
    const store = freshStore(); const user = userEvent.setup(); render(<App store={store} />);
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
    const store = freshStore(); const user = userEvent.setup(); const { container } = render(<App store={store} />);
    await user.click(await screen.findByRole('button', { name: /view briefing/i })); await user.click(screen.getByRole('button', { name: /begin/i })); await user.click(await screen.findByRole('button', { name: /open scanning workspace/i }));
    await screen.findByTestId('scene'); expect(container.textContent).not.toContain(grading.explanation); expect(container.textContent).not.toContain('PLACEHOLDER TEXT');
  });
});

describe('settings', () => {
  it('has language, display and privacy, and no personal details; deleting all data is local, needs confirmation, and returns the app to its first-launch state', async () => {
    const store = freshStore(); await store.setSetting('textSize', 'large'); const user = userEvent.setup(); render(<App store={store} />);
    await user.click(await screen.findByRole('button', { name: /view briefing/i })); await user.click(screen.getByRole('button', { name: /begin/i })); await screen.findByRole('heading', { name: /clinical briefing/i });
    expect(await store.listAttempts()).toHaveLength(1);
    await user.click(screen.getByRole('button', { name: /settings/i }));
    const main = within(screen.getByRole('main')); expect(main.getByRole('heading', { name: 'Display' })).toBeInTheDocument(); expect(main.getAllByText(/stored only on this device/i).length).toBeGreaterThanOrEqual(1);
    expect(main.queryByText(/university/i)).not.toBeInTheDocument(); expect(main.queryByText(/registered/i)).not.toBeInTheDocument();
    await user.click(main.getByRole('button', { name: /delete all data/i })); expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /cancel/i })); expect(await store.listAttempts()).toHaveLength(1);                // cancelling deletes nothing
    await user.click(main.getByRole('button', { name: /delete all data/i })); await user.click(screen.getByRole('button', { name: /yes, delete everything/i }));
    await waitFor(async () => expect(await store.listAttempts()).toHaveLength(0)); expect(await store.getSetting('textSize')).toBeNull(); expect(await store.getSetting('firstLaunchNoticeVersion')).toBeNull();
    expect(await screen.findByRole('heading', { name: 'Before you start' })).toBeInTheDocument();   // fresh-install state: the notice is shown again
  });
});
