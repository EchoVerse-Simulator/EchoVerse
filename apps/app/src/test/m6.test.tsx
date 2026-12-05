import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { stripIsolates } from '../i18n';
import App from '../App';
import { loadDebrief } from '../debrief';
import { Debrief } from '../pages/Debrief';
import { I18nProvider } from '../i18n';
import { CASE, answerCorrectly, chooseSetup, measureOrgan, openSubmit, openWorkspace, organDepth, type User } from './scan';
import { freshStore, profile, waitForEvents } from './testkit';
import type { Register } from '../registration';

vi.mock('../sim/ScenePanel', () => ({ default: () => <div data-testid="scene" /> }));
const control = vi.hoisted(() => ({ failGrading: false }));
vi.mock('../content', async orig => { const m = await orig<typeof import('../content')>(); return { ...m, loadGrading: (...a: Parameters<typeof m.loadGrading>) => (control.failGrading ? Promise.reject(new Error('gone')) : m.loadGrading(...a)) }; });
const never: Register = async () => { throw new Error('the app must not use the network'); };
const types = (ev: { type: string }[]) => ev.map(e => e.type);

const openHelp = (user: User) => user.click(screen.getByRole('button', { name: /^help$/i }));
async function confirm(user: User, button: RegExp, yes = true) {
  await user.click(screen.getByRole('button', { name: button })); const dlg = screen.getByRole('alertdialog', { name: /use this help/i });
  await user.click(within(dlg).getByRole('button', { name: yes ? /yes, use it/i : /cancel/i })); return dlg;
}

describe('hints and reveals', () => {
  it('shows what each one costs BEFORE it is used, and uses nothing until the learner confirms', async () => {
    const { user, store, id } = await openWorkspace(); await openHelp(user); expect(await screen.findByText(/Help costs points/i)).toBeInTheDocument();
    expect(screen.getAllByText(/costs 5% of your acquisition score \(0\.8 of 15 points\)/)).toHaveLength(1);       // hint 1
    expect(screen.getAllByText(/costs 10% of your acquisition score \(1\.5 of 15 points\)/)).toHaveLength(1);      // hint 2
    expect(screen.getAllByText(/costs 15% of your acquisition score \(2\.3 of 15 points\)/)).toHaveLength(1);      // a landmark
    expect(screen.getByText(/removes all of your acquisition score \(15 points\)\. Your measurements and diagnosis are not affected/)).toBeInTheDocument();
    expect(screen.getByText(/removes all of your diagnosis score \(30 points\)/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Hint 1' })); expect(screen.getByRole('alertdialog')).toHaveTextContent(/costs 5%/);
    await user.click(screen.getByRole('button', { name: /^cancel/i })); expect(screen.queryByRole('alertdialog')).toBeNull();
    await new Promise(r => setTimeout(r, 60)); expect(types(await store.listEvents(id))).not.toContain('hint_used'); expect(screen.queryByText(/Look for an oval organ/)).toBeNull();
  });
  it('only one confirmation can be open at a time', async () => {
    const { user } = await openWorkspace(); await openHelp(user); await screen.findByText(/Help costs points/i); await user.click(screen.getByRole('button', { name: 'Hint 1' }));
    for (const n of ['Hint 2', 'Reveal a landmark', 'Show the target view', 'Show the diagnosis']) expect(screen.getByRole('button', { name: n })).toBeDisabled();
  });
  it('a confirmed hint is recorded, shown, and cannot be bought twice', async () => {
    const { user, store, id } = await openWorkspace(); await openHelp(user); await screen.findByText(/Help costs points/i);
    await confirm(user, /^hint 1$/i); expect(await screen.findByText(/Look for an oval organ with a bright outline/)).toBeInTheDocument(); expect(screen.getByRole('button', { name: 'Hint 1' })).toBeDisabled();
    await confirm(user, /^hint 2$/i); expect(screen.getByText(/The long axis runs from side to side/)).toBeInTheDocument();
    const ev = await waitForEvents(store, id, e => e.filter(x => x.type === 'hint_used').length === 2); expect(ev.filter(e => e.type === 'hint_used').map(e => (e.payload as { level: number }).level)).toEqual([1, 2]);
  });
  it('landmarks are revealed one at a time in the case order until none are left', async () => {
    const { user, store, id } = await openWorkspace(); await openHelp(user); await screen.findByText(/Help costs points/i);
    for (const text of [/One end of the organ appears at the right/, /The other end of the organ appears at the left/, /bright central echo complex sits in the middle/]) { await confirm(user, /reveal a landmark/i); expect(await screen.findByText(text)).toBeInTheDocument(); }
    expect(screen.getByRole('button', { name: 'Reveal a landmark' })).toBeDisabled(); expect(screen.getByText(/No more landmarks to reveal/)).toBeInTheDocument();
    const ev = await waitForEvents(store, id, e => e.filter(x => x.type === 'landmark_revealed').length === 3); expect(ev.filter(e => e.type === 'landmark_revealed').map(e => (e.payload as { landmarkId: string }).landmarkId)).toEqual(['upper-pole', 'lower-pole', 'central-sinus']);
  });
  it('showing the target view draws the expert image (no stored picture) and records it', async () => {
    const { user, store, id } = await openWorkspace(); await openHelp(user); await screen.findByText(/Help costs points/i); expect(screen.queryByTestId('target-view')).toBeNull();
    await confirm(user, /show the target view/i); expect(await screen.findByTestId('target-view')).toBeInTheDocument(); expect(screen.getByText(/expert view for this case/i)).toBeInTheDocument();
    await waitForEvents(store, id, e => types(e).includes('target_view_revealed'));
  });
  it('showing the diagnosis names it and is recorded', async () => {
    const { user, store, id } = await openWorkspace(); await openHelp(user); await screen.findByText(/Help costs points/i); await confirm(user, /show the diagnosis/i);
    expect(await screen.findByText(/Diagnosis: Normal appearance \(demo phantom\)/)).toBeInTheDocument(); await waitForEvents(store, id, e => types(e).includes('answer_revealed'));
  });
  it('if help cannot be loaded it says so and nothing is charged', async () => {
    control.failGrading = true; try { const { user } = await openWorkspace(); await openHelp(user); expect(await screen.findByRole('alert')).toHaveTextContent(/could not be loaded/i); expect(screen.queryByRole('button', { name: 'Hint 1' })).toBeNull(); } finally { control.failGrading = false; }
  });
  it('the costs and hint texts are shown in Arabic, with Arabic grammar', async () => {
    const { user } = await openWorkspace({ lang: 'ar' }); await user.click(screen.getByRole('button', { name: /^المساعدة$/ })); await screen.findByText(/المساعدة تكلّف نقاطًا/);
    const cost = screen.getAllByText((_, el) => el?.tagName === 'SMALL' && stripIsolates(el.textContent ?? '').includes('يكلّفك هذا 5% من درجة الحصول على الصورة (0.8 من 15 نقطة)')); expect(cost).toHaveLength(1); await user.click(screen.getByRole('button', { name: 'تلميح 1' }));
    await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'نعم، استخدمها' })); expect(await screen.findByText(/ابحث عن عضو بيضوي/)).toBeInTheDocument();
  });
});

describe('submitting a case', () => {
  it('asks for a diagnosis first, warns about a missing image and a missing measurement, and can be cancelled', async () => {
    const { user } = await openWorkspace(); await openSubmit(user); const panel = screen.getByRole('heading', { name: /submit your case/i }).closest('section')!;
    expect(within(panel).getByRole('alert')).toHaveTextContent(/not saved any image/i); expect(within(panel).getByText(/No measurement recorded for: Measure the maximum long-axis length/)).toBeInTheDocument();
    expect(within(panel).getByRole('button', { name: /^submit$/i })).toBeDisabled(); expect(within(panel).getByText(/Choose a diagnosis/)).toBeInTheDocument();
    await user.click(within(panel).getByRole('button', { name: /^cancel$/i })); expect(screen.queryByRole('heading', { name: /submit your case/i })).toBeNull();
  });
  it('lets the learner pick which saved image is judged, defaulting to the one that was measured', async () => {
    const { user } = await openWorkspace(); await chooseSetup(user); await user.click(screen.getByRole('button', { name: /^freeze/i })); await user.click(screen.getByRole('button', { name: /save image/i })); await user.click(screen.getByRole('button', { name: /^unfreeze/i }));
    await measureOrgan(user); await openSubmit(user);
    const select = screen.getByRole('combobox', { name: /image to be judged/i }) as HTMLSelectElement; expect(select.options).toHaveLength(3); expect(select.value).toBe('cap2');   // cap2 carries the measurement
    await user.selectOptions(select, 'cap1'); expect(select.value).toBe('cap1');
  });
  it('a complete, correct run: stores the result, records the submission last, and hands over to the debrief', async () => {
    const done = vi.fn(); const { user, store, id } = await openWorkspace({ onFinished: done }); await chooseSetup(user); await measureOrgan(user); await openSubmit(user); await answerCorrectly(user);
    await user.click(screen.getByRole('button', { name: /^submit$/i })); await waitFor(() => expect(done).toHaveBeenCalledWith(id));
    const [a] = await store.listAttempts(); expect(a).toMatchObject({ id, status: 'submitted' }); expect(a!.score).toBeCloseTo(100); expect(a!.result).toMatchObject({ keyCaptureId: 'cap1', total: expect.closeTo(100), answers: { diagnosisId: 'dx-demo-normal-phantom' } });
    const ev = await store.listEvents(id); expect(types(ev).at(-1)).toBe('case_submitted'); expect(types(ev).filter(x => x === 'case_submitted')).toHaveLength(1);
  });
  it('nothing is lost if saving fails: the learner can retry and the submission is recorded exactly once', async () => {
    const done = vi.fn(), store = freshStore(), real = store.updateAttempt.bind(store); let fail = true; store.updateAttempt = async (...a) => { if (fail) { fail = false; throw new Error('disk full'); } return real(...a); };
    const { user, id } = await openWorkspace({ store, onFinished: done }); await chooseSetup(user); await measureOrgan(user); await openSubmit(user); await answerCorrectly(user);
    await user.click(screen.getByRole('button', { name: /^submit$/i })); expect(await screen.findByRole('alert')).toHaveTextContent(/could not be submitted. Nothing was lost/i); expect(done).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: /^submit$/i })); await waitFor(() => expect(done).toHaveBeenCalledWith(id));
    expect((await store.listEvents(id)).filter(e => e.type === 'case_submitted')).toHaveLength(1); expect((await store.listAttempts())[0]!.status).toBe('submitted');
  });
});

describe('the debrief', () => {
  async function submitted(o: { reveal?: 'view' | 'answer'; wrongSetup?: boolean; noImage?: boolean; badPlace?: boolean; wrongAnswer?: boolean; lang?: 'en' | 'ar' } = {}) {
    const done = vi.fn(); const w = await openWorkspace({ onFinished: done });   // the attempt is made in English; the debrief is rebuilt from storage and shown in the chosen language
    if (!o.noImage) { await chooseSetup(w.user, o.wrongSetup ? 'linear' : 'curvilinear', o.wrongSetup ? 'superficial' : 'abdomen'); await measureOrgan(w.user, o.badPlace ? organDepth + 25 : organDepth); }
    if (o.reveal) { await openHelp(w.user); await screen.findByText(/Help costs points/i); await confirm(w.user, o.reveal === 'view' ? /show the target view/i : /show the diagnosis/i); }
    await openSubmit(w.user);
    if (o.wrongAnswer) { await w.user.click(screen.getByRole('checkbox', { name: /anechoic focal lesion/i })); await w.user.click(screen.getByRole('radio', { name: /simple cyst/i })); } else await answerCorrectly(w.user);
    await w.user.click(screen.getByRole('button', { name: /^submit$/i })); await waitFor(() => expect(done).toHaveBeenCalled());
    document.body.innerHTML = ''; render(<I18nProvider initial={o.lang ?? 'en'}><Debrief store={w.store} attemptId={w.id} onBack={() => {}} /></I18nProvider>); await screen.findByTestId('total-score'); return w;
  }
  const dom = (d: string) => screen.getByTestId(`domain-${d}`).textContent!.replace(/[\u2066-\u2069]/g, '');

  it('a perfect run: 100 out of 100, every area full, the learner and expert images with caliper points on both, and the "not official" notice', async () => {
    await submitted(); expect(screen.getByTestId('total-score')).toHaveTextContent('100.0 out of 100'); expect(screen.getByText(/personal feedback calculated on your device\. It is not an official grade/)).toBeInTheDocument();
    expect([dom('acquisition'), dom('interpretation'), dom('measurements'), dom('diagnosis')]).toEqual(['15.0 / 15', '20.0 / 20', '35.0 / 35', '30.0 / 30']); expect(screen.queryByTestId('domain-reasoning')).toBeNull();   // the demo gives reasoning no weight
    expect(screen.getByText('Nothing to improve here.')).toBeInTheDocument(); expect(screen.getByText(/You used no hints or reveals/)).toBeInTheDocument();
    expect(within(screen.getByTestId('your-image')).getAllByTestId('debrief-point')).toHaveLength(2); expect(within(screen.getByTestId('expert-image')).getAllByTestId('debrief-point')).toHaveLength(2);
    expect(screen.getByText(/Your value: 100\.0 mm/)).toBeInTheDocument(); expect(screen.getByText(/Expected: 100 mm · Full credit within ±5 mm/)).toBeInTheDocument();
    expect(screen.getByText(/PLACEHOLDER TEXT/)).toBeInTheDocument(); expect(screen.getByText(/Your answer: Normal appearance/)).toBeInTheDocument();
  });
  it('revealing the target view costs exactly the 15 acquisition points, as disclosed, and the debrief says so', async () => {
    await submitted({ reveal: 'view' }); expect(screen.getByTestId('total-score')).toHaveTextContent('85.0 out of 100'); expect(dom('acquisition')).toBe('0.0 / 15'); expect(dom('measurements')).toBe('35.0 / 35'); expect(dom('diagnosis')).toBe('30.0 / 30');
    expect(screen.getByText(/You revealed the target view, so the acquisition score is zero/)).toBeInTheDocument(); expect(screen.getByText(/acquisition credit was reduced as disclosed/)).toBeInTheDocument();
  });
  it('revealing the diagnosis costs exactly the diagnosis points', async () => {
    await submitted({ reveal: 'answer' }); expect(screen.getByTestId('total-score')).toHaveTextContent('70.0 out of 100'); expect(dom('diagnosis')).toBe('0.0 / 30'); expect(screen.getByText(/revealed the diagnosis, so the diagnosis score is zero/)).toBeInTheDocument();
  });
  it('a poor run explains itself area by area: wrong probe and preset, caliper placement, findings and diagnosis', async () => {
    await submitted({ wrongSetup: true, badPlace: true, wrongAnswer: true }); const list = screen.getByText('What to improve').nextElementSibling!;
    expect(within(list as HTMLElement).getByText(/selected probe is not recommended/)).toBeInTheDocument(); expect(within(list as HTMLElement).getByText(/selected preset is not recommended/)).toBeInTheDocument();
    expect(dom('diagnosis')).toBe('0.0 / 30'); expect(dom('interpretation')).toBe('0.0 / 20'); expect(Number(dom('acquisition').split(' / ')[0])).toBeLessThan(10);
    expect(screen.getByText(/Right tool/).closest('td')).toHaveTextContent(/Placement ✗/);
  });
  it('with no saved image it says so, scores acquisition as zero, and still scores the rest', async () => {
    await submitted({ noImage: true }); expect(screen.getByText('No image was saved.')).toBeInTheDocument(); expect(dom('acquisition')).toBe('0.0 / 15'); expect(dom('diagnosis')).toBe('30.0 / 30'); expect(screen.getByText(/No view was acquired/)).toBeInTheDocument();
    expect(screen.getByText(/Your value: Not measured/)).toBeInTheDocument();
  });
  it('is rebuilt from what is stored on the device, so it can be opened again later; unfinished or unknown attempts are refused', async () => {
    const w = await submitted(); const again = await loadDebrief(w.store, w.id); expect(again.score.total).toBeCloseTo(100); expect(again.facts.submitted).toBe(true);
    await expect(loadDebrief(w.store, 'nope')).rejects.toThrow(/not found/);
    const open = await openWorkspace({ store: w.store }); await expect(loadDebrief(w.store, open.id)).rejects.toThrow(/not been submitted/);
  });
  it('in Arabic: translated, right-to-left, numbers left-to-right, and the pictures not mirrored', async () => {
    await submitted({ lang: 'ar' }); expect(screen.getByRole('heading', { name: 'مراجعة الأداء' })).toBeInTheDocument(); expect(stripIsolates(screen.getByTestId('total-score').textContent!)).toBe('100.0 من 100');
    expect(screen.getByText(/ملاحظات شخصية محسوبة على جهازك/)).toBeInTheDocument(); expect(dom('acquisition')).toBe('15.0 / 15'); expect(screen.getByText('لا شيء يحتاج إلى تحسين هنا.')).toBeInTheDocument();
    expect(screen.getByTestId('your-image').querySelector('.stage')).toHaveAttribute('dir', 'ltr'); expect(screen.getByText(/الشرح/)).toBeInTheDocument(); expect(screen.getByText(/نص تجريبي/)).toBeInTheDocument();   // the Arabic explanation
    expect(screen.getByText(/إجابتك: مظهر طبيعي/)).toBeInTheDocument();
  });
});

describe('the whole journey inside the app', () => {
  it('workspace → submit → debrief → back to the catalogue, which now shows the completed case and its best score', async () => {
    const store = freshStore(); await store.saveProfile(profile()); const user = userEvent.setup(); render(<App store={store} register={never} />);
    await user.click(await screen.findByRole('button', { name: /view briefing/i })); await user.click(screen.getByRole('button', { name: /begin/i })); await user.click(await screen.findByRole('button', { name: /open scanning workspace/i }));
    await chooseSetup(user); await measureOrgan(user); await openSubmit(user); await answerCorrectly(user); await user.click(screen.getByRole('button', { name: /^submit$/i }));
    expect(await screen.findByRole('heading', { name: 'Debrief' })).toBeInTheDocument(); expect(screen.getByTestId('total-score')).toHaveTextContent('100.0 out of 100');
    await user.click(screen.getByRole('button', { name: /back to cases/i })); expect(await screen.findByText(/Progress: Completed once · best score 100\.0/)).toBeInTheDocument();
  });
  it('the catalogue says "Completed 2 times" and shows the BEST score once there are two finished attempts', async () => {
    const store = freshStore(); await store.saveProfile(profile());
    for (const [id, score] of [['a1', 60], ['a2', 85]] as const) { await store.createAttempt({ id, caseId: CASE, caseVersion: 6, scoringRulesVersion: '1.0.0', simVersion: '0.5.0', startedAt: `2026-12-0${id === 'a1' ? 1 : 2}T10:00:00.000Z`, status: 'submitted', score }); }
    render(<App store={store} register={never} />); expect(await screen.findByText(/Completed 2 times · best score 85\.0/)).toBeInTheDocument();
  });
});
