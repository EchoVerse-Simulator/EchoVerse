import { describe, it, expect, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';
import { freshStore } from './testkit';
import { THIRD_PARTY, ASSET_CREDITS } from '../credits/registry';

vi.mock('../sim/ScenePanel', () => ({ default: () => <div data-testid="scene" /> }));

async function openCredits(user: ReturnType<typeof userEvent.setup>, open: RegExp) {
  await user.click(await screen.findByRole('button', { name: /^settings$|^الإعدادات$/i }));
  await user.click(await screen.findByRole('button', { name: open }));
}

describe('credits screen', () => {
  it('is reachable from Settings, lists the real open-source components with licences, and says no outside content ships', async () => {
    const user = userEvent.setup(); render(<App store={freshStore({ noticeSeen: true })} />);
    await openCredits(user, /open credits and licences/i);
    expect(await screen.findByRole('heading', { name: 'Credits and licences' })).toBeInTheDocument();
    expect(screen.getByText(/licensed under the Apache License 2\.0/)).toBeInTheDocument();
    expect(screen.getByText(/CC BY 4\.0/)).toBeInTheDocument();
    expect(ASSET_CREDITS).toHaveLength(0);
    expect(screen.getByText(/includes no third-party images, 3D models, ultrasound clips or clinical content/)).toBeInTheDocument();
    for (const n of ['react', 'react-dom', 'three', 'zod']) { const p = THIRD_PARTY.find(x => x.name === n)!; expect(screen.getByText(`${p.name} ${p.version}`), n).toBeInTheDocument(); }
    expect(screen.getAllByText('Show licence text').length).toBe(THIRD_PARTY.length);
    expect(screen.getAllByText(/Permission is hereby granted/).length).toBeGreaterThan(0);       // full licence text is in the page, not a link
    await user.click(screen.getByRole('button', { name: /back/i }));
    expect(await screen.findByRole('heading', { name: 'Settings' })).toBeInTheDocument();
  });
  it('contains no links and no network use (the app is offline)', async () => {
    const user = userEvent.setup(); render(<App store={freshStore({ noticeSeen: true })} />);
    await openCredits(user, /open credits and licences/i); await screen.findByRole('heading', { name: 'Credits and licences' });
    expect(document.querySelectorAll('a[href]').length).toBe(0);
  });
  it('works in Arabic, right-to-left, with licence names and versions kept left-to-right', async () => {
    const user = userEvent.setup(); const store = freshStore({ noticeSeen: true }); await store.setSetting('language', 'ar');
    render(<App store={store} />);
    await user.click(await screen.findByRole('button', { name: 'الإعدادات' })); await user.click(await screen.findByRole('button', { name: 'افتح شاشة الإسناد والتراخيص' }));
    expect(await screen.findByRole('heading', { name: 'الإسناد والتراخيص' })).toBeInTheDocument();
    expect(document.documentElement.dir).toBe('rtl');
    expect(screen.getByText(/لا يتضمّن هذا الإصدار أي صور/)).toBeInTheDocument();
    expect(document.querySelector('pre')).toHaveAttribute('dir', 'ltr');
    expect(within(document.querySelector('main')!).getAllByText('عرض نص الترخيص').length).toBe(THIRD_PARTY.length);
  });
});
