import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as Sim from '@usim/sim-core';
import { I18nProvider, type Lang } from '../i18n';
import { launchCase } from '../launch';
import { Workspace } from '../pages/Workspace';
import type { LocalStore } from '../store/types';
import { freshStore } from './testkit';

export const CASE = 'demo-001-phantom-renal-long-axis';
// The exact frame the workspace shows when frozen at the start pose with Curvilinear / Abdomen.
const A = Sim.DEMO_PHANTOM, spec = Sim.CURVILINEAR_PLACEHOLDER, machine = Sim.loadPreset('curvilinear', 'abdomen');
export const refFrame = new Sim.SyntheticPhantomSource(A).render(Sim.imagePlane(Sim.poseFromState(Sim.INITIAL_PROBE_STATE, A.skinY), spec), spec, Sim.toSettings(machine), 384);
export const organDepth = A.skinY - Sim.INITIAL_PROBE_STATE.pressure * Sim.LIMITS.maxCompressionMm;
export const clientFor = (u: number, d: number) => { const q = Sim.imageMmToPixel(refFrame, [u, d]); return { clientX: q[0] + 0.5, clientY: q[1] + 0.5 }; };
export const fakeRect = (el: Element) => Object.defineProperty(el, 'getBoundingClientRect', { value: () => ({ left: 0, top: 0, width: refFrame.width, height: refFrame.height, right: refFrame.width, bottom: refFrame.height, x: 0, y: 0, toJSON() {} }) });
export const click = (el: Element, pos: { clientX: number; clientY: number }) => { fireEvent.pointerDown(el, { ...pos, button: 0, pointerId: 1 }); fireEvent.pointerUp(el, { ...pos, button: 0, pointerId: 1 }); };

export type User = ReturnType<typeof userEvent.setup>;
/** Opens the scanning workspace for a fresh attempt. */
export async function openWorkspace(o: { store?: LocalStore; lang?: Lang; onFinished?: (id: string) => void } = {}) {
  const store = o.store ?? freshStore(), launch = await launchCase(store, CASE, true), user = userEvent.setup();
  render(<I18nProvider initial={o.lang ?? 'en'}><Workspace store={store} launch={launch} flushIntervalMs={15} onFinished={o.onFinished} /></I18nProvider>);
  return { store, launch, user, id: launch.attemptId };
}
export const chooseSetup = async (user: User, probe = 'curvilinear', preset = 'abdomen', names = { probe: /^probe/i, preset: /^preset/i }) => {
  await user.selectOptions(screen.getByRole('combobox', { name: names.probe }), probe); await user.selectOptions(screen.getByRole('combobox', { name: names.preset }), preset);
};
/** Freezes, measures the organ pole to pole and records it (which also saves the image). */
export async function measureOrgan(user: User, y = organDepth) {
  await user.click(screen.getByRole('button', { name: /^freeze/i })); const layer = await screen.findByTestId('caliper-layer'); fakeRect(layer);
  click(layer, clientFor(-50, y)); click(layer, clientFor(50, y)); await user.click(screen.getByRole('button', { name: /record measurement/i }));
  await user.click(screen.getByRole('button', { name: /^unfreeze/i }));
}
export const answerCorrectly = async (user: User) => {
  await user.click(screen.getByRole('checkbox', { name: /smooth organ outline/i })); await user.click(screen.getByRole('checkbox', { name: /central echo complex visible/i }));
  await user.click(screen.getByRole('radio', { name: /normal appearance/i }));
};
export const openSubmit = (user: User) => user.click(screen.getByRole('button', { name: /finish and submit/i }));
