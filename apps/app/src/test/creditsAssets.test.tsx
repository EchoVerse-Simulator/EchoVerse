import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';
import { freshStore } from './testkit';

vi.mock('../sim/ScenePanel', () => ({ default: () => <div data-testid="scene" /> }));
vi.mock('../credits/registry', () => ({
  THIRD_PARTY: [{ name: 'lib', version: '1.2.3', license: 'MIT', copyright: 'Copyright (c) 2020 Someone', text: 'MIT TEXT' }],
  ASSET_CREDITS: [{ id: 'kidney-ct', kind: 'model', title: { en: 'Kidney model', ar: 'نموذج الكلية' }, creator: 'A. Author', source: 'Dataset X (record 123)', licence: 'CC-BY-4.0',
    changes: { en: 'Simplified and smoothed.', ar: 'تم تبسيطه وتنعيمه.' }, usedIn: { en: 'Case 1', ar: 'الحالة 1' }, files: ['case-1/kidney.glb'] }],
}));

describe('credits screen with a credited asset', () => {
  it('shows creator, source, licence, where it is used and what was changed, instead of the "no third-party content" statement', async () => {
    const user = userEvent.setup(); render(<App store={freshStore({ noticeSeen: true })} />);
    await user.click(await screen.findByRole('button', { name: /^settings$/i })); await user.click(await screen.findByRole('button', { name: /open credits and licences/i }));
    expect(await screen.findByText('Kidney model')).toBeInTheDocument();
    for (const t of [/Creator: A\. Author/, /Source: Dataset X \(record 123\)/, /Licence: CC-BY-4\.0/, /Used in: Case 1/, /Changes made: Simplified and smoothed\./]) expect(screen.getByText(t)).toBeInTheDocument();
    expect(screen.queryByText(/includes no third-party images/)).not.toBeInTheDocument();
    expect(screen.getByText('lib 1.2.3')).toBeInTheDocument(); expect(screen.getByText('MIT TEXT')).toBeInTheDocument();
  });
  it('shows the Arabic title, use and changes in Arabic', async () => {
    const user = userEvent.setup(); const store = freshStore({ noticeSeen: true }); await store.setSetting('language', 'ar'); render(<App store={store} />);
    await user.click(await screen.findByRole('button', { name: 'الإعدادات' })); await user.click(await screen.findByRole('button', { name: 'افتح شاشة الإسناد والتراخيص' }));
    expect(await screen.findByText('نموذج الكلية')).toBeInTheDocument();
    expect(screen.getByText(/يُستخدم في: .*الحالة 1/)).toBeInTheDocument(); expect(screen.getByText(/التعديلات: .*تم تبسيطه وتنعيمه/)).toBeInTheDocument();
  });
});
