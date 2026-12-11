import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import App from '../App';
import { focusNewScreen } from '../a11y';
import { freshStore } from './testkit';
import { openWorkspace } from './scan';

vi.mock('../sim/ScenePanel', () => ({ default: () => <div data-testid="scene" /> }));

const css = readFileSync(resolve(process.cwd(), 'src/styles.css'), 'utf8');

/* ---------- contrast, computed from the real stylesheet ---------- */
const full = (hex: string) => (hex.length === 4 ? `#${hex[1]}${hex[1]}${hex[2]}${hex[2]}${hex[3]}${hex[3]}` : hex);   // #fff -> #ffffff
const lum = (h: string) => { const hex = full(h); const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!; };
const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x! + 0.05) / (y! + 0.05); };
const vars = (block: string) => Object.fromEntries([...block.matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{3,6})\b/g)].map(m => [m[1]!, m[2]!]));
const lightBlock = /:root \{([^}]*)\}/.exec(css)![1]!;
const darkBlock = /@media \(prefers-color-scheme: dark\) \{ :root \{([^}]*)\}/.exec(css)![1]!;
const light = vars(lightBlock), dark = { ...light, ...vars(darkBlock) };

describe('colour contrast (computed from styles.css)', () => {
  for (const [name, v, buttonText] of [['light', light, '#ffffff'], ['dark', dark, '#0b1220']] as const) {
    it(`${name}: text pairs reach 4.5:1 and the focus ring reaches 3:1`, () => {
      const pairs: [string, string, string][] = [['fg', 'fg', 'bg'], ['fg', 'fg', 'card'], ['accent (links)', 'accent', 'bg'], ['accent (links on cards)', 'accent', 'card'],
        ['muted', 'muted', 'bg'], ['muted (disabled)', 'muted', 'card'], ['warning', 'warn-fg', 'warn-bg'], ['error', 'err', 'bg'], ['error on cards', 'err', 'card']];
      for (const [label, f, b] of pairs) expect(ratio(v[f]!, v[b]!), `${name} ${label}`).toBeGreaterThanOrEqual(4.5);
      expect(ratio(buttonText, v.accent!), `${name} button label`).toBeGreaterThanOrEqual(4.5);
      expect(ratio(v.focus!, v.bg!), `${name} focus on page`).toBeGreaterThanOrEqual(3);
      expect(ratio(v.focus!, v.card!), `${name} focus on card`).toBeGreaterThanOrEqual(3);
    });
  }
  it('the button label colours used above are the ones in the stylesheet', () => {
    expect(css).toMatch(/button \{[^}]*color:#fff;/); expect(css).toMatch(/prefers-color-scheme: dark\) \{ button \{ color:#0b1220; \} \}/);
  });
  it('keeps the visible-state rules: disabled buttons look disabled, one focus colour, the whole page scales with the large-text setting, fieldsets can shrink', () => {
    expect(css).toMatch(/button:disabled \{[^}]*border:1px dashed/);
    expect(css).not.toMatch(/#f59e0b/);
    expect(css).toMatch(/html\[data-text-size="large"\] \{ font-size:125%; \}/); expect(css).not.toMatch(/data-text-size="large"\] body/);
    expect(css).toMatch(/fieldset \{ min-width:0; \}/);
  });
});

/* ---------- landmarks, skip link, focus ---------- */
describe('landmarks and the skip link', () => {
  it('the first-launch notice is the one main landmark (it used to override it with role=region)', async () => {
    render(<App store={freshStore({ noticeSeen: false })} />);
    expect(await screen.findByRole('heading', { name: 'Before you start' })).toBeInTheDocument();
    expect(screen.getAllByRole('main')).toHaveLength(1);
    expect(document.querySelector('main[role]')).toBeNull();
  });
  it('has a labelled navigation and a banner; the skip button is the first tab stop and moves focus to the main area', async () => {
    const user = userEvent.setup(); render(<App store={freshStore()} />);
    await screen.findByRole('heading', { name: 'Cases' });
    expect(screen.getByRole('navigation', { name: 'Main navigation' })).toBeInTheDocument(); expect(screen.getByRole('banner')).toBeInTheDocument();
    await user.tab(); expect(document.activeElement).toHaveTextContent('Skip to main content');
    await user.keyboard('{Enter}'); expect(document.activeElement).toBe(screen.getByRole('main'));
  });
  it('the skip control and the navigation have Arabic names', async () => {
    const store = freshStore(); await store.setSetting('language', 'ar'); const user = userEvent.setup(); render(<App store={store} />);
    await screen.findByRole('heading', { name: 'الحالات' });
    expect(screen.getByRole('navigation', { name: 'التنقل الرئيسي' })).toBeInTheDocument();
    await user.tab(); expect(document.activeElement).toHaveTextContent('تخطَّ إلى المحتوى الرئيسي');
  });
  it('has no link at all (a link could navigate the web view); the skip control is a button', async () => {
    render(<App store={freshStore()} />); await screen.findByRole('heading', { name: 'Cases' });
    expect(document.querySelectorAll('a[href]').length).toBe(0);
  });
});

describe('focus after a screen change', () => {
  it('does not move focus on the first screen, then moves it to the new heading each time the screen changes', async () => {
    const user = userEvent.setup(); render(<App store={freshStore()} />);
    await screen.findByRole('heading', { name: 'Cases' }); expect(document.activeElement).toBe(document.body);
    await user.click(screen.getByRole('button', { name: 'Settings' }));
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Settings' })));
    expect(document.title).toBe('Settings · EchoVerse');
    await user.click(screen.getByRole('button', { name: /^← back$/i }));
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Cases' })));
  });
  it('after the first-launch notice is dismissed, focus goes to the catalogue heading', async () => {
    const user = userEvent.setup(); render(<App store={freshStore({ noticeSeen: false })} />);
    await user.click(await screen.findByRole('button', { name: 'OK' }));
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Cases' })));
  });
  describe('focusNewScreen', () => {
    afterEach(() => { document.body.innerHTML = ''; });
    it('waits for a heading that appears later (screens that load data first)', async () => {
      const cancel = focusNewScreen('App'); expect(document.activeElement).toBe(document.body);
      document.body.innerHTML = '<main><h1>Late page</h1></main>';
      await waitFor(() => expect(document.activeElement?.textContent).toBe('Late page')); expect(document.title).toBe('Late page · App'); cancel();
    });
    it('never steals focus from something the person has already focused', async () => {
      document.body.innerHTML = '<input id="x">'; const input = document.getElementById('x') as HTMLInputElement; input.focus();
      const cancel = focusNewScreen('App'); const m = document.createElement('main'); m.innerHTML = '<h1>Page</h1>'; document.body.append(m);
      await waitFor(() => expect(document.title).toBe('Page · App')); expect(document.activeElement).toBe(input); cancel();
    });
  });
});

describe('confirmation boxes keep the keyboard user in place', () => {
  it('Settings, delete: focus goes to Cancel (the safe choice) and comes back to the Delete button', async () => {
    const user = userEvent.setup(); render(<App store={freshStore()} />);
    await user.click(await screen.findByRole('button', { name: 'Settings' }));
    const del = await screen.findByRole('button', { name: /delete all data on this device/i }); await user.click(del);
    const dlg = screen.getByRole('alertdialog'); expect(document.activeElement).toBe(within(dlg).getByRole('button', { name: 'Cancel' }));
    await user.keyboard('{Enter}'); expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: /delete all data on this device/i }));
  });
  it('Help: focus goes to Cancel; cancelling returns to the same help button; confirming moves to the next help button that is still available', async () => {
    const { user } = await openWorkspace(); await user.click(screen.getByRole('button', { name: /^help$/i }));
    const hint1 = await screen.findByRole('button', { name: /^hint 1/i }); await user.click(hint1);
    const dlg = screen.getByRole('alertdialog', { name: /use this help/i }); expect(document.activeElement).toBe(within(dlg).getByRole('button', { name: /cancel/i }));
    await user.keyboard('{Enter}'); expect(screen.queryByRole('alertdialog')).toBeNull(); expect(document.activeElement).toBe(screen.getByRole('button', { name: /^hint 1/i }));
    await user.click(screen.getByRole('button', { name: /^hint 1/i })); await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: /yes, use it/i }));
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('button', { name: /^hint 2/i })));
  });
});

describe('keyboard shortcut names', () => {
  it('aria-keyshortcuts holds key names (ArrowLeft, Q, [), never the arrow symbols', async () => {
    await openWorkspace();
    const all = [...document.querySelectorAll('[aria-keyshortcuts]')].map(e => e.getAttribute('aria-keyshortcuts')!);
    expect(all.length).toBeGreaterThanOrEqual(12);
    for (const v of all) expect(v).toMatch(/^(Arrow(Left|Right|Up|Down)|[A-Za-z[\]])$/);
    expect(all).toEqual(expect.arrayContaining(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Q', 'E', '[', ']', 'F']));
  });
});
