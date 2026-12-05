import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';
import { stripIsolates } from '../i18n';
import { launchCase } from '../launch';
import { Workspace } from '../pages/Workspace';
import { I18nProvider } from '../i18n';
import { freshStore, profile } from './testkit';
import { RegistrationError, type Register } from '../registration';

vi.mock('../sim/ScenePanel', () => ({ default: () => <div data-testid="scene" /> }));
afterEach(() => { vi.restoreAllMocks(); document.documentElement.removeAttribute('dir'); document.documentElement.lang = 'en'; });

const reg: Register = async () => ({ registrationId: '9d5b9c1a-6a0e-4a5e-9f36-6b8c5d3a7e11' });
const never: Register = async () => { throw new RegistrationError('offline'); };
const html = () => document.documentElement;

describe('choosing the language', () => {
  it('follows the device language the first time (Arabic device → Arabic, right-to-left)', async () => {
    vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['ar-SA', 'en-US']);
    render(<App store={freshStore()} register={reg} />);
    expect(await screen.findByRole('heading', { name: /مرحبًا بك/ })).toBeInTheDocument(); expect(html()).toHaveAttribute('dir', 'rtl'); expect(html()).toHaveAttribute('lang', 'ar');
  });
  it('English device → English, left-to-right', async () => {
    render(<App store={freshStore()} register={reg} />); expect(await screen.findByRole('heading', { name: /welcome/i })).toBeInTheDocument(); expect(html()).toHaveAttribute('dir', 'ltr');
  });
  it('the switch changes language and direction at once, is remembered, and wins over the device language on the next launch', async () => {
    const store = freshStore(); const user = userEvent.setup(); const first = render(<App store={store} register={reg} />);
    await user.click(await screen.findByRole('button', { name: /switch language to العربية/i }));
    expect(screen.getByRole('heading', { name: /مرحبًا بك/ })).toBeInTheDocument(); expect(html()).toHaveAttribute('dir', 'rtl');
    await waitFor(async () => expect(await store.getSetting('language')).toBe('ar')); first.unmount();
    render(<App store={store} register={reg} />); expect(await screen.findByRole('heading', { name: /مرحبًا بك/ })).toBeInTheDocument();       // device is English, saved choice is Arabic
    await user.click(screen.getByRole('button', { name: /تغيير اللغة إلى\s*\u2066?English/ })); expect(await screen.findByRole('heading', { name: /welcome/i })).toBeInTheDocument(); expect(html()).toHaveAttribute('dir', 'ltr');
  });
  it('the language button is labelled in the language it switches TO, in that language\'s own script', async () => {
    render(<App store={freshStore()} register={reg} />); const b = await screen.findByRole('button', { name: /switch language/i }); expect(b).toHaveTextContent('العربية'); expect(b).toHaveAttribute('lang', 'ar'); expect(b).toHaveAttribute('dir', 'rtl');
  });
});

describe('the whole first-run flow in Arabic', () => {
  async function arabic(register: Register = reg, store = freshStore()) {
    await store.setSetting('language', 'ar'); const user = userEvent.setup(); render(<App store={store} register={register} />); await screen.findByRole('heading', { name: /مرحبًا بك/ }); return { user, store };
  }
  it('shows the privacy notice in Arabic, with the retention period in correct Arabic grammar ("two years")', async () => {
    await arabic(); expect(screen.getByRole('heading', { name: /إشعار الخصوصية/ })).toBeInTheDocument(); expect(screen.getByText(/بعد سنتين كحدٍّ أقصى/)).toBeInTheDocument();
  });
  it('reports validation problems in Arabic, using the Arabic names of the fields', async () => {
    const { user } = await arabic(); await user.click(screen.getByRole('button', { name: 'سجّل وتابع' }));
    expect(screen.getByText('الاسم الكامل مطلوب')).toBeInTheDocument(); expect(screen.getByText('اسم الجامعة مطلوب')).toBeInTheDocument(); expect(screen.getByText('الرقم الجامعي مطلوب')).toBeInTheDocument(); expect(screen.getByText(/يرجى تحديد المربع للموافقة/)).toBeInTheDocument();
  });
  it('explains an offline failure in Arabic and lets the user retry', async () => {
    const { user } = await arabic(never);
    await user.type(screen.getByLabelText('الاسم الكامل'), 'أمينة يوسف'); await user.type(screen.getByLabelText('اسم الجامعة'), 'جامعة القاهرة'); await user.type(screen.getByLabelText('الرقم الجامعي'), '2021');
    await user.click(screen.getByRole('checkbox')); await user.click(screen.getByRole('button', { name: 'سجّل وتابع' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/تعذّر الوصول إلى خادم التسجيل/); expect(screen.getByRole('button', { name: 'حاول مرة أخرى' })).toBeInTheDocument();
  });
  it('registers with Arabic input and then shows the Arabic catalogue, including the translated case', async () => {
    const { user, store } = await arabic();
    await user.type(screen.getByLabelText('الاسم الكامل'), 'أمينة يوسف'); await user.type(screen.getByLabelText('اسم الجامعة'), 'جامعة القاهرة'); await user.type(screen.getByLabelText('الرقم الجامعي'), '٢٠٢١٠٤٤١٧');
    await user.click(screen.getByRole('checkbox')); await user.click(screen.getByRole('button', { name: 'سجّل وتابع' }));
    expect(await screen.findByRole('heading', { name: 'الحالات' })).toBeInTheDocument(); expect((await store.getProfile())!.fullName).toBe('أمينة يوسف');
    expect(screen.getByRole('heading', { name: /منظر طولي لعضو وهمي/ })).toBeInTheDocument(); expect(screen.getByText(/التقدّم: لم تبدأ/)).toBeInTheDocument(); expect(screen.getByRole('note')).toHaveTextContent(/محتوى تجريبي/);
  });
});

describe('the app in Arabic after registration', () => {
  it('keeps numbers and ids left-to-right and translates the settings', async () => {
    const store = freshStore(); await store.saveProfile(profile()); await store.setSetting('language', 'ar'); const user = userEvent.setup(); render(<App store={store} register={never} />);
    await user.click(await screen.findByRole('button', { name: 'الإعدادات' })); expect(await screen.findByRole('heading', { name: 'الإعدادات' })).toBeInTheDocument();
    expect(screen.getByText('2021-04417')).toBeInTheDocument(); expect(within(screen.getByRole('main')).getByText(/\u20660\.\d+\.\d+ \(windows\)\u2069/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /حذف تقدّمي/ })); expect(screen.getByRole('alertdialog', { name: 'تأكيد الحذف' })).toBeInTheDocument();
  });
  it('translates the clinical briefing and the case content, and the briefing text is direction-neutral (dir=auto)', async () => {
    const store = freshStore(); await store.saveProfile(profile()); await store.setSetting('language', 'ar'); const user = userEvent.setup(); render(<App store={store} register={never} />);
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
