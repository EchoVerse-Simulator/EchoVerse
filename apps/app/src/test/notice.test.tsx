import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';
import { FIRST_LAUNCH_NOTICE_VERSION, NOTICE_SETTING, noticeIsDue } from '../firstLaunchNotice';
import { freshStore } from './testkit';

vi.mock('../sim/ScenePanel', () => ({ default: () => <div data-testid="scene" /> }));
afterEach(() => { vi.unstubAllGlobals(); document.documentElement.removeAttribute('dir'); document.documentElement.lang = 'en'; });
const NOTICE = 'Before you start';
const POINTS = [/collects no data\. Everything/, /makes no network connections\./, /unencrypted and protected only by your device's user separation\. Uninstalling removes all data\./, /educational simulator, not a medical device or a diagnostic tool\./];

describe('first-launch notice', () => {
  it('is shown on a fresh install with its four statements, a link to the Privacy screen and ONE button; nothing to tick or scroll', async () => {
    render(<App store={freshStore({ noticeSeen: false })} />);
    expect(await screen.findByRole('heading', { name: NOTICE })).toBeInTheDocument();
    for (const re of POINTS) expect(screen.getByText(re)).toBeInTheDocument();
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument(); expect(screen.getByRole('button', { name: 'OK' })).toBeEnabled();   // enabled immediately: no scrolling, no checkbox
    expect(screen.getByRole('button', { name: 'Read the full Privacy screen' })).toBeInTheDocument(); expect(screen.queryByRole('heading', { name: 'Cases' })).not.toBeInTheDocument();
  });
  it('is shown exactly once: dismissed with OK it opens the cases, and is not shown on the next launch', async () => {
    const store = freshStore({ noticeSeen: false }); const user = userEvent.setup(); const first = render(<App store={store} />);
    await user.click(await screen.findByRole('button', { name: 'OK' })); expect(await screen.findByRole('heading', { name: 'Cases' })).toBeInTheDocument();
    await waitFor(async () => expect(await store.getSetting(NOTICE_SETTING)).toBe(String(FIRST_LAUNCH_NOTICE_VERSION))); first.unmount();
    render(<App store={store} />); expect(await screen.findByRole('heading', { name: 'Cases' })).toBeInTheDocument(); expect(screen.queryByRole('heading', { name: NOTICE })).not.toBeInTheDocument();
  });
  it('is shown again once when its version is raised, and not again after that', async () => {
    const store = freshStore({ noticeSeen: false }); await store.setSetting(NOTICE_SETTING, String(FIRST_LAUNCH_NOTICE_VERSION - 1 || 0));   // dismissed at an older version
    const first = render(<App store={store} />); expect(await screen.findByRole('heading', { name: NOTICE })).toBeInTheDocument(); first.unmount();
    expect(noticeIsDue(String(FIRST_LAUNCH_NOTICE_VERSION), FIRST_LAUNCH_NOTICE_VERSION)).toBe(false); expect(noticeIsDue(String(FIRST_LAUNCH_NOTICE_VERSION), FIRST_LAUNCH_NOTICE_VERSION + 1)).toBe(true);
    expect(noticeIsDue(null)).toBe(true); expect(noticeIsDue('garbage')).toBe(true); expect(noticeIsDue(String(FIRST_LAUNCH_NOTICE_VERSION + 5))).toBe(false);
  });
  it('the Privacy screen opens from the notice and returns to it; the notice stays until OK is pressed', async () => {
    const store = freshStore({ noticeSeen: false }); const user = userEvent.setup(); render(<App store={store} />);
    await user.click(await screen.findByRole('button', { name: 'Read the full Privacy screen' })); expect(await screen.findByRole('heading', { name: 'Privacy' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /back/i })); expect(await screen.findByRole('heading', { name: NOTICE })).toBeInTheDocument(); expect(await store.getSetting(NOTICE_SETTING)).toBeNull();
  });
  it('the app is fully usable after dismissal and the notice made no network request', async () => {
    const net = vi.fn(async () => { throw new Error('network used'); }); vi.stubGlobal('fetch', net); vi.stubGlobal('XMLHttpRequest', net); vi.stubGlobal('WebSocket', net);
    const user = userEvent.setup(); render(<App store={freshStore({ noticeSeen: false })} />); await user.click(await screen.findByRole('button', { name: 'OK' }));
    await user.click(await screen.findByRole('button', { name: /view briefing/i })); expect(await screen.findByRole('button', { name: /begin/i })).toBeInTheDocument(); expect(net).not.toHaveBeenCalled();
  });
  it('English is left-to-right', async () => { render(<App store={freshStore({ noticeSeen: false })} />); await screen.findByRole('heading', { name: NOTICE }); expect(document.documentElement).toHaveAttribute('dir', 'ltr'); });
});

describe('Privacy screen in Settings', () => {
  it('is reachable from Settings after the notice is gone, and states every point, with the support contact (the Issues page, as text)', async () => {
    const user = userEvent.setup(); render(<App store={freshStore()} />);
    await user.click(await screen.findByRole('button', { name: /settings/i })); await user.click(screen.getByRole('button', { name: 'Open the Privacy screen' }));
    const main = within(await screen.findByRole('main')); expect(main.getByRole('heading', { name: 'Privacy' })).toBeInTheDocument();
    for (const re of [/EchoVerse collects no data/, /no network connections and works fully offline/, /unencrypted and protected only by your device's user separation/, /Uninstalling the app removes all of its data/, /not a medical device or a diagnostic tool/, /open an issue on the project's public Issues page/]) expect(main.getByText(re)).toBeInTheDocument();
    await user.click(main.getByRole('button', { name: /back/i })); expect(await screen.findByRole('heading', { name: 'Settings' })).toBeInTheDocument();
  });
});
