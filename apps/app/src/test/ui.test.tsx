import { describe, it, expect, vi } from 'vitest';
import { render, screen, within, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as THREE from 'three';
import * as Sim from '@usim/sim-core';
import { launchCase } from '../launch';
import { Workspace } from '../pages/Workspace';
import { applyPose } from '../sim/applyPose';
import { frameToRGBA } from '../sim/ImageViewport';
import { MachineControls, RENDERED_CONTROL_IDS } from '../sim/MachineControls';
import { dragModeFor, keyToAction } from '../sim/keymap';
import { freshStore, waitForEvents } from './testkit';

vi.mock('../sim/ScenePanel', () => ({ default: () => <div data-testid="scene" /> }));

const CASE = 'demo-001-phantom-renal-long-axis';
async function openWorkspace(store = freshStore()) {
  const launch = await launchCase(store, CASE, true); const user = userEvent.setup();
  render(<Workspace store={store} launch={launch} flushIntervalMs={15} />);
  return { store, launch, user, id: launch.attemptId };
}
const choose = async (user: ReturnType<typeof userEvent.setup>, probe: string, preset: string) => {
  await user.selectOptions(screen.getByRole('combobox', { name: /^probe/i }), probe); await user.selectOptions(screen.getByRole('combobox', { name: /^preset/i }), preset);
};
const readout = () => within(screen.getByLabelText('Probe position'));

describe('input maps', () => {
  it('keys map to commands; unknown keys are ignored', () => {
    expect(keyToAction('ArrowLeft', false)).toEqual({ cmd: 'slideX', amount: -5 }); expect(keyToAction('q', false)).toEqual({ cmd: 'rotate', amount: -5 });
    expect(keyToAction(']', true)!.amount).toBeCloseTo(0.02); expect(keyToAction('x', false)).toBeNull(); expect(keyToAction('Enter', false)).toBeNull();
  });
  it('pointer buttons never overlap: left drives the probe, right only orbits the camera', () => {
    expect(dragModeFor(0, false)).toBe('slide'); expect(dragModeFor(0, true)).toBe('rotate'); expect(dragModeFor(2, false)).toBe('orbit'); expect(dragModeFor(2, true)).toBe('orbit'); expect(dragModeFor(1, false)).toBeNull();
  });
  it('grayscale frames convert to opaque RGBA', () => {
    const out = frameToRGBA({ width: 2, height: 1, data: new Uint8ClampedArray([10, 200]), fidelity: 'synthetic', lateralExtentMm: 1, depthMm: 1, mmPerPixel: 1, coverage: 1 });
    expect(Array.from(out)).toEqual([10, 10, 10, 255, 200, 200, 200, 255]);
  });
});

describe('3D view agrees with the simulator math', () => {
  it('the fan drawn in probe-local space lands exactly on the image plane for many probe poses', () => {
    const spec = Sim.CURVILINEAR_PLACEHOLDER;
    for (const st of [{}, { xMm: 30, zMm: -20, rotateDeg: 40 }, { tiltDeg: 25, rockDeg: -15 }, { rotateDeg: 180, pressure: 1 }, { xMm: -60, rotateDeg: -100, tiltDeg: -30 }] as Partial<Sim.ProbeState>[]) {
      const pose = Sim.poseFromState({ ...Sim.INITIAL_PROBE_STATE, ...st }, Sim.DEMO_PHANTOM.skinY), plane = Sim.imagePlane(pose, spec);
      const g = new THREE.Group(); applyPose(g, pose);
      for (const [u, d] of [[0, 0], [25, 40], [-30, 90]] as const) {
        const three = g.localToWorld(new THREE.Vector3(u, d, 0)), sim = Sim.add(Sim.add(plane.origin, Sim.scale(plane.right, u)), Sim.scale(plane.beam, d));
        expect(three.x).toBeCloseTo(sim[0], 6); expect(three.y).toBeCloseTo(sim[1], 6); expect(three.z).toBeCloseTo(sim[2], 6);
      }
    }
  });
  it('the probe model sits above the skin: its body extends opposite the beam', () => {
    const pose = Sim.poseFromState(Sim.INITIAL_PROBE_STATE, Sim.DEMO_PHANTOM.skinY), g = new THREE.Group(); applyPose(g, pose);
    expect(g.localToWorld(new THREE.Vector3(0, -40, 0)).y).toBeGreaterThan(pose.position[1]);
  });
});

describe('machine controls', () => {
  const none = { probeId: null, presetId: null, machine: null }, noop = { onProbe() {}, onPreset() {}, onDepth() {}, onGain() {}, onFrequency() {} };
  it('the UI draws exactly the modelled controls in the registry (no silent gaps)', () => {
    expect([...RENDERED_CONTROL_IDS].sort()).toEqual(Sim.MACHINE_CONTROLS.filter(c => c.modelled).map(c => c.id).sort());
  });
  it('unmodelled controls are shown with an honest teaching note, not as working controls', () => {
    render(<MachineControls availableProbes={['curvilinear']} availablePresets={['abdomen']} sel={none} h={noop} />);
    for (const c of Sim.MACHINE_CONTROLS.filter(c => !c.modelled)) { expect(screen.getByText(c.label, { exact: false })).toBeInTheDocument(); expect(screen.getByText((c as { teachingNote: string }).teachingNote)).toBeInTheDocument(); }
    expect(screen.getAllByText(/not modelled/i).length).toBeGreaterThanOrEqual(3);
  });
  it('sliders are disabled until a probe and preset are chosen; only known options appear, alphabetically', () => {
    render(<MachineControls availableProbes={['linear', 'curvilinear', 'phased']} availablePresets={['superficial', 'abdomen']} sel={none} h={noop} />);
    expect(screen.getByRole('slider', { name: /^depth/i })).toBeDisabled(); expect(screen.getByRole('slider', { name: /^gain/i })).toBeDisabled();
    expect(within(screen.getByRole('combobox', { name: /^probe/i })).getAllByRole('option').map(o => o.getAttribute('value'))).toEqual(['', 'curvilinear', 'linear']);
    expect(within(screen.getByRole('combobox', { name: /^preset/i })).getAllByRole('option').map(o => o.getAttribute('value'))).toEqual(['', 'abdomen', 'superficial']);
  });
  it('depth range and frequency choices follow the selected probe', () => {
    render(<MachineControls availableProbes={['linear']} availablePresets={['superficial']} sel={{ probeId: 'linear', presetId: 'superficial', machine: Sim.loadPreset('linear', 'superficial') }} h={noop} />);
    const depth = screen.getByRole('slider', { name: /^depth/i }) as HTMLInputElement; expect([depth.min, depth.max, depth.value]).toEqual(['30', '80', '40']);
    expect(within(screen.getByRole('combobox', { name: /^frequency/i })).getAllByRole('option').map(o => o.textContent)).toEqual(['5 MHz', '7.5 MHz', '10 MHz', '12 MHz']);
  });
});

describe('workspace: machine choices and the on-device session log', () => {
  it('the wrong probe and preset are allowed and recorded; the image appears with the real settings', async () => {
    const { user, store, id } = await openWorkspace();
    await user.selectOptions(screen.getByRole('combobox', { name: /^probe/i }), 'linear'); expect(screen.queryByRole('img', { name: /simulated ultrasound/i })).not.toBeInTheDocument();
    await user.selectOptions(screen.getByRole('combobox', { name: /^preset/i }), 'superficial');
    expect(screen.getByText(/Linear \(placeholder geometry\).*depth 40 mm.*10 MHz/)).toBeInTheDocument();
    const ev = await waitForEvents(store, id, e => e.some(x => x.type === 'preset_selected'));
    expect(ev.map(e => e.type)).toEqual(['workspace_opened', 'probe_selected', 'preset_selected']); expect(ev[1]!.payload).toEqual({ probeId: 'linear' });
  });
  it('setting changes are recorded with the value actually applied (after clamping), and no-ops are not recorded', async () => {
    const { user, store, id } = await openWorkspace(); await choose(user, 'curvilinear', 'abdomen');
    for (const [name, value] of [['gain', '90'], ['gain', '90'], ['depth', '80']] as const) fireEvent.change(screen.getByRole('slider', { name: new RegExp(`^${name}`, 'i') }), { target: { value } });
    const ev = await waitForEvents(store, id, e => e.filter(x => x.type === 'setting_changed').length >= 2);
    expect(ev.filter(e => e.type === 'setting_changed').map(e => e.payload)).toEqual([{ control: 'gain', value: 90 }, { control: 'depthMm', value: 80 }]);
  });
  it('probe movement is recorded as delta-compressed poses, in order, with contiguous seq', async () => {
    const { user, store, id } = await openWorkspace(); const ws = screen.getByRole('main', { name: /scanning workspace/i });
    fireEvent.keyDown(ws, { key: 'ArrowRight' }); fireEvent.keyDown(ws, { key: 'ArrowRight' }); fireEvent.keyDown(ws, { key: 'e' });
    await user.selectOptions(screen.getByRole('combobox', { name: /^probe/i }), 'curvilinear');
    const ev = await waitForEvents(store, id, e => e.some(x => x.type === 'probe_selected'));
    expect(ev.map(e => e.seq)).toEqual(ev.map((_, i) => i + 1)); const types = ev.map(e => e.type); expect(types.indexOf('probe_pose_changed')).toBeLessThan(types.indexOf('probe_selected'));
    expect(ev.filter(e => e.type === 'probe_pose_changed').reduce((a, e) => ({ ...a, ...(e.payload as { changed: object }).changed }), {})).toMatchObject({ xMm: 10, rotateDeg: 5 });
  });
  it('survives a storage hiccup: every event is written once, in order', async () => {
    const real = freshStore(); let fail = 3;
    const store = new Proxy(real, { get: (t, p) => p === 'appendEvents' ? async (id: string, ev: Sim.SessionEvent[]) => { if (fail-- > 0) throw new Error('QuotaExceededError'); return t.appendEvents(id, ev); } : ((t as never)[p] as unknown) });
    const { user, id } = await openWorkspace(store); await choose(user, 'curvilinear', 'abdomen');
    const ev = await waitForEvents(real, id, e => e.length >= 3); expect(ev.map(e => e.seq)).toEqual(ev.map((_, i) => i + 1)); expect(ev.map(e => e.type).slice(0, 3)).toEqual(['workspace_opened', 'probe_selected', 'preset_selected']);
  });
  it('slider keys adjust the slider and never move the probe', async () => {
    const { user } = await openWorkspace(); await choose(user, 'curvilinear', 'abdomen');
    const g = screen.getByRole('slider', { name: /^gain/i }); g.focus(); fireEvent.keyDown(g, { key: 'ArrowRight' }); expect(readout().getByText('0 / 0 mm')).toBeInTheDocument();
  });
  it('keyboard drives the probe only inside the workspace, shift gives fine steps, and the on-screen buttons do the same', async () => {
    const { user } = await openWorkspace(); const ws = screen.getByRole('main', { name: /scanning workspace/i });
    expect(readout().getByText('0 / 0 mm')).toBeInTheDocument();
    fireEvent.keyDown(ws, { key: 'ArrowRight' }); expect(readout().getByText('5 / 0 mm')).toBeInTheDocument();
    fireEvent.keyDown(ws, { key: 'ArrowDown', shiftKey: true }); expect(readout().getByText('5 / 1 mm')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^slide right/i })); expect(readout().getByText('10 / 1 mm')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /reset probe/i })); expect(readout().getByText('0 / 0 mm')).toBeInTheDocument();
  });
  it('the learner interface does not reveal which measurement method or unit is expected', async () => {
    const { launch } = await openWorkspace(); expect(JSON.stringify(launch.playerManifest.measurementPrompts)).not.toMatch(/distance|ellipse|"unit"|"method"/);
  });
});
