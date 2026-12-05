import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';
import { stripIsolates } from '../i18n';
import { launchCase } from '../launch';
import { Workspace } from '../pages/Workspace';
import { I18nProvider } from '../i18n';
import { freshStore } from './testkit';

vi.mock('../sim/ScenePanel', () => ({ default: () => <div data-testid="scene" /> }));
afterEach(() => { vi.restoreAllMocks(); document.documentElement.removeAttribute('dir'); document.documentElement.lang = 'en'; });

const html = () => document.documentElement;

describe('choosing the language', () => {
  it('follows the device language the first time (Arabic device → Arabic, right-to-left)', async () => {
    vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['ar-SA', 'en-US']);
    render(<App store={freshStore()} />);
    expect(await screen.findByRole('heading', { name: 'الحالات' })).toBeInTheDocument(); expect(html()).toHaveAttribute('dir', 'rtl'); expect(html()).toHaveAttribute('lang', 'ar');
  });
  it('English device → English, left-to-right', async () => {
    render(<App store={freshStore()} />); expect(await screen.findByRole('heading', { name: 'Cases' })).toBeInTheDocument(); expect(html()).toHaveAttribute('dir', 'ltr');
  });
  it('the switch changes language and direction at once, is remembered, and wins over the device language on the next launch', async () => {
    const store = freshStore(); const user = userEvent.setup(); const first = render(<App store={store} />);
    await user.click(await screen.findByRole('button', { name: /switch language to العربية/i }));
    expect(screen.getByRole('heading', { name: 'الحالات' })).toBeInTheDocument(); expect(html()).toHaveAttribute('dir', 'rtl');
    await waitFor(async () => expect(await store.getSetting('language')).toBe('ar')); first.unmount();
    render(<App store={store} />); expect(await screen.findByRole('heading', { name: 'الحالات' })).toBeInTheDocument();       // device is English, saved choice is Arabic
    await user.click(screen.getByRole('button', { name: /تغيير اللغة إلى\s*\u2066?English/ })); expect(await screen.findByRole('heading', { name: 'Cases' })).toBeInTheDocument(); expect(html()).toHaveAttribute('dir', 'ltr');
  });
  it('the language button is labelled in the language it switches TO, in that language\'s own script', async () => {
    render(<App store={freshStore()} />); const b = await screen.findByRole('button', { name: /switch language/i }); expect(b).toHaveTextContent('العربية'); expect(b).toHaveAttribute('lang', 'ar'); expect(b).toHaveAttribute('dir', 'rtl');
  });
});

describe('the first-launch notice and the Privacy screen in Arabic', () => {
  async function arabicFirstLaunch() {
    const store = freshStore({ noticeSeen: false }); await store.setSetting('language', 'ar'); const user = userEvent.setup(); render(<App store={store} />);
    await screen.findByRole('heading', { name: 'قبل أن تبدأ' }); return { user, store };
  }
  it('shows the notice in Arabic, right-to-left, with its four statements, one button, and nothing to tick', async () => {
    await arabicFirstLaunch(); expect(html()).toHaveAttribute('dir', 'rtl');
    for (const re of [/لا يجمع EchoVerse أي بيانات/, /لا يُجري التطبيق أي اتصالات بالشبكة/, /غير مشفّرة ولا يحميها سوى فصل المستخدمين/, /محاكٍ تعليمي، وليس جهازًا طبيًا/]) expect(screen.getByText(re)).toBeInTheDocument();
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument(); expect(screen.getByRole('button', { name: 'حسنًا' })).toBeInTheDocument(); expect(screen.getByRole('button', { name: 'اقرأ شاشة الخصوصية كاملةً' })).toBeInTheDocument();
  });
  it('opens the full Privacy screen in Arabic from the notice, and goes back to the notice (which is still waiting)', async () => {
    const { user } = await arabicFirstLaunch(); await user.click(screen.getByRole('button', { name: 'اقرأ شاشة الخصوصية كاملةً' }));
    expect(await screen.findByRole('heading', { name: 'الخصوصية' })).toBeInTheDocument(); expect(screen.getByText(/غير متاحة بعد \(ستُعلَن لاحقًا\)/)).toBeInTheDocument(); expect(screen.getByText(/لا تُجمَع أي بيانات/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /رجوع|العودة/ })); expect(await screen.findByRole('heading', { name: 'قبل أن تبدأ' })).toBeInTheDocument();
  });
  it('dismissing it in Arabic opens the Arabic catalogue, including the translated case', async () => {
    const { user } = await arabicFirstLaunch(); await user.click(screen.getByRole('button', { name: 'حسنًا' }));
    expect(await screen.findByRole('heading', { name: 'الحالات' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /منظر طولي لعضو وهمي/ })).toBeInTheDocument(); expect(screen.getByText(/التقدّم: لم تبدأ/)).toBeInTheDocument(); expect(screen.getByRole('note')).toHaveTextContent(/محتوى تجريبي/);
  });
});

describe('the app in Arabic', () => {
  it('keeps numbers and ids left-to-right and translates the settings', async () => {
    const store = freshStore(); await store.setSetting('language', 'ar'); const user = userEvent.setup(); render(<App store={store} />);
    await user.click(await screen.findByRole('button', { name: 'الإعدادات' })); expect(await screen.findByRole('heading', { name: 'الإعدادات' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'العرض' })).toBeInTheDocument(); expect(screen.getByRole('button', { name: 'افتح شاشة الخصوصية' })).toBeInTheDocument(); expect(within(screen.getByRole('main')).getByText(/\u20660\.\d+\.\d+ \(windows\)\u2069/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /حذف جميع البيانات/ })); expect(screen.getByRole('alertdialog', { name: 'تأكيد الحذف' })).toBeInTheDocument();
  });
  it('translates the clinical briefing and the case content, and the briefing text is direction-neutral (dir=auto)', async () => {
    const store = freshStore(); await store.setSetting('language', 'ar'); const user = userEvent.setup(); render(<App store={store} />);
    await user.click(await screen.findByRole('button', { name: 'عرض الملخص' })); await user.click(screen.getByRole('button', { name: 'اقرأ الملخص السريري وابدأ' }));
    expect(await screen.findByRole('heading', { name: 'الملخص السريري' })).toBeInTheDocument(); expect(screen.getByText('احصل على منظر طولي للعضو الوهمي وقِس طوله.')).toHaveAttribute('dir', 'auto');
  });
  it('the scanner is translated but never mirrored: image, 3D view and caliper area stay left-to-right', async () => {
    const store = freshStore(), launch = await launchCase(store, 'demo-001-phantom-renal-long-axis', true), user = userEvent.setup();
    render(<I18nProvider initial="ar"><Workspace store={store} launch={launch} flushIntervalMs={15} /></I18nProvider>);
    expect(screen.getByRole('main', { name: /مساحة المسح/ })).toBeInTheDocument(); expect(screen.getByText('أدوات التحكم بالجهاز')).toBeInTheDocument(); expect(screen.getByText('أدوات التحكم بالمسبار')).toBeInTheDocument(); expect(screen.getByText('القياسات')).toBeInTheDocument();
    await user.selectOptions(screen.getByRole('combobox', { name: /^المسبار/ }), 'curvilinear'); await user.selectOptions(screen.getByRole('combobox', { name: /^الإعداد المسبق/ }), 'abdomen');
    const caption = screen.getByText(/نموذج اصطناعي · غير سريري/); expect(stripIsolates(caption.textContent!)).toMatch(/محدَّب \(هندسة تجريبية\) · العمق 120 مم · 3\.5 ميغاهرتز · الكسب 50/);
    expect(screen.getByRole('img', { name: /صورة موجات فوق صوتية/ }).closest('.stage')).toHaveAttribute('dir', 'ltr');
    await user.click(screen.getByRole('button', { name: /^تجميد/ })); expect(screen.getByText(/^مجمّدة/)).toBeInTheDocument(); expect(await screen.findByTestId('caliper-layer')).toHaveAttribute('aria-label', expect.stringContaining('طبقة الفرجار'));
    expect(screen.getByTestId('caliper-readout')).toHaveTextContent(/ضع نقطتين أخريين/);          // Arabic dual form for "2 more points"
    const readout = within(screen.getByLabelText('موضع المسبار')); expect(readout.getByText(/\u20660 \/ 0\u2069 مم/)).toBeInTheDocument();
  });
  it('keyboard shortcuts and probe directions are the same in Arabic (left stays left)', async () => {
    const store = freshStore(), launch = await launchCase(store, 'demo-001-phantom-renal-long-axis', true);
    render(<I18nProvider initial="ar"><Workspace store={store} launch={launch} flushIntervalMs={15} /></I18nProvider>);
    await userEvent.setup().click(screen.getByRole('button', { name: /^تحريك لليمين/ })); expect(within(screen.getByLabelText('موضع المسبار')).getByText(/\u20665 \/ 0\u2069 مم/)).toBeInTheDocument();
  });
});
