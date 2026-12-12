import { describe, it, expect, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';
import { SUPPORT_ISSUES_ADDRESS } from '../appInfo';
import { freshStore } from './testkit';

vi.mock('../sim/ScenePanel', () => ({ default: () => <div data-testid="scene" /> }));

async function openPrivacy(lang: 'en' | 'ar') {
  const store = freshStore(); await store.setSetting('language', lang); const user = userEvent.setup(); render(<App store={store} />);
  await user.click(await screen.findByRole('button', { name: lang === 'en' ? 'Settings' : 'الإعدادات' }));
  await user.click(await screen.findByRole('button', { name: lang === 'en' ? 'Open the Privacy screen' : 'افتح شاشة الخصوصية' }));
  return within(await screen.findByRole('main'));
}

describe('support contact (C5): the repository Issues page, as text only', () => {
  it('the address names the project repository, with no scheme, so nothing can turn it into a link', () => {
    expect(SUPPORT_ISSUES_ADDRESS).toBe('github.com/EchoVerse-Simulator/EchoVerse/issues');
    expect(SUPPORT_ISSUES_ADDRESS).not.toMatch(/^[a-z]+:|\s/i);
  });
  it('English: the Privacy screen shows the address, says it is public and asks for no personal or patient information; the old "to be announced" is gone', async () => {
    const main = await openPrivacy('en');
    const li = main.getByText(/open an issue on the project's public Issues page/);
    expect(li).toHaveTextContent(SUPPORT_ISSUES_ADDRESS);
    expect(li).toHaveTextContent(/the app has no links and does not connect to the internet/);
    expect(li).toHaveTextContent(/Issues are public.*do not post personal or patient information/);
    expect(main.queryByText(/to be announced/)).toBeNull();
    expect(document.querySelectorAll('a[href]').length).toBe(0);                       // text only, no link
  });
  it('Arabic: the same, with the address kept left-to-right inside the right-to-left sentence', async () => {
    const main = await openPrivacy('ar');
    const li = main.getByText(/افتح بلاغًا في صفحة المشكلات/);
    expect(li.textContent).toContain(`\u2066${SUPPORT_ISSUES_ADDRESS}\u2069`);          // left-to-right isolate around the address
    expect(li).toHaveTextContent(/لا يحتوي التطبيق على روابط ولا يتصل بالإنترنت/);
    expect(li).toHaveTextContent(/معلومات شخصية أو معلومات عن مرضى/);
    expect(main.queryByText(/ستُعلَن لاحقًا/)).toBeNull();
    expect(document.querySelectorAll('a[href]').length).toBe(0);
  });
});
