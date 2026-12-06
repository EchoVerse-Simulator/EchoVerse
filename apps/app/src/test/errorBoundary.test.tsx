import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';
import { ErrorBoundary } from '../ErrorBoundary';
import { I18nProvider } from '../i18n';
import { freshStore } from './testkit';

// A screen that crashes while rendering used to unmount the whole app (blank screen with no explanation).
vi.mock('../sim/ScenePanel', () => ({ default: () => { throw new TypeError('boom from the 3D scene'); } }));

const Bomb = () => { throw new RangeError('test crash'); };
afterEach(() => vi.restoreAllMocks());

describe('error boundary', () => {
  it('shows a message, a reload button and the technical details instead of a blank screen (English)', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    render(<I18nProvider initial="en"><ErrorBoundary><Bomb /></ErrorBoundary></I18nProvider>);
    const box = screen.getByRole('alert');
    expect(within(box).getByRole('heading', { name: 'Something went wrong' })).toBeInTheDocument();
    expect(within(box).getByRole('button', { name: 'Reload' })).toBeInTheDocument();
    expect(box).toHaveTextContent('RangeError: test crash');
  });
  it('is shown in Arabic, with the technical details kept left-to-right', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    render(<I18nProvider initial="ar"><ErrorBoundary><Bomb /></ErrorBoundary></I18nProvider>);
    expect(screen.getByRole('heading', { name: 'حدث خطأ ما' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'إعادة التحميل' })).toBeInTheDocument();
    expect(document.querySelector('pre')).toHaveAttribute('dir', 'ltr');
  });
  it('is wired into the app: a crash inside the workspace shows the message, not a blank page', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const user = userEvent.setup(); render(<App store={freshStore({ noticeSeen: true })} allowDemo />);
    await user.click(await screen.findByRole('button', { name: /view briefing/i })); await user.click(screen.getByRole('button', { name: /begin/i }));
    await user.click(await screen.findByRole('button', { name: /open scanning workspace/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/boom from the 3D scene/);
    expect(screen.getByRole('heading', { name: 'Something went wrong' })).toBeInTheDocument();
  });
});
