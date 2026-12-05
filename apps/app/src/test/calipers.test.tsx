import { describe, it, expect, vi } from 'vitest';
import { useState } from 'react';
import { render, screen, fireEvent, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { GradingManifest } from '@usim/case-schema';
import { scoreMeasurement } from '@usim/scoring';
import * as Sim from '@usim/sim-core';
import { launchCase } from '../launch';
import { Workspace } from '../pages/Workspace';
import { MeasureOverlay } from '../sim/MeasureOverlay';
import * as C from '../sim/calipers';
import { freshStore, waitForEvents } from './testkit';

vi.mock('../sim/ScenePanel', () => ({ default: () => <div data-testid="scene" /> }));

const grading = GradingManifest.parse(JSON.parse(readFileSync(resolve(process.cwd(), '../../content/demo-case-001/grading.json'), 'utf8')));
// The exact frame the workspace produces when frozen at the start pose with Curvilinear / Abdomen (same render call, same height).
const A = Sim.DEMO_PHANTOM, spec = Sim.CURVILINEAR_PLACEHOLDER, machine = Sim.loadPreset('curvilinear', 'abdomen');
const refFrame = new Sim.SyntheticPhantomSource(A).render(Sim.imagePlane(Sim.poseFromState(Sim.INITIAL_PROBE_STATE, A.skinY), spec), spec, Sim.toSettings(machine), 384);
const organDepth = A.skinY - Sim.INITIAL_PROBE_STATE.pressure * Sim.LIMITS.maxCompressionMm;   // compression lowers the probe, so the organ appears slightly shallower
const clientFor = (u: number, d: number) => { const q = Sim.imageMmToPixel(refFrame, [u, d]); return { clientX: q[0] + 0.5, clientY: q[1] + 0.5 }; };
const fakeRect = (el: Element, f: { width: number; height: number } = refFrame) => Object.defineProperty(el, 'getBoundingClientRect', { value: () => ({ left: 0, top: 0, width: f.width, height: f.height, right: f.width, bottom: f.height, x: 0, y: 0, toJSON() {} }) });
const click = (el: Element, pos: { clientX: number; clientY: number }) => { fireEvent.pointerDown(el, { ...pos, button: 0, pointerId: 1 }); fireEvent.pointerUp(el, { ...pos, button: 0, pointerId: 1 }); };
const score = (m: { taskId: string; value: number; unit: Sim.MeasureUnit; tool: Sim.Tool; points: Sim.Pt[] }) =>
  scoreMeasurement(grading.measurementTasks[0]!, { taskId: m.taskId, value: m.value, unit: m.unit, method: m.tool, caliperPoints: m.points });

async function openFrozen() {
  const store = freshStore(), launch = await launchCase(store, 'demo-001-phantom-renal-long-axis', true), user = userEvent.setup();
  render(<Workspace store={store} launch={launch} flushIntervalMs={15} />);
  await user.selectOptions(screen.getByRole('combobox', { name: /^probe/i }), 'curvilinear'); await user.selectOptions(screen.getByRole('combobox', { name: /^preset/i }), 'abdomen');
  await user.click(screen.getByRole('button', { name: /^freeze/i }));
  const layer = await screen.findByTestId('caliper-layer'); fakeRect(layer);
  return { store, id: launch.attemptId, user, layer };
}
const measurements = (ev: Sim.SessionEvent[]) => ev.filter(e => e.type === 'measurement_recorded').map(e => e.payload as { captureId: string; taskId: string; tool: Sim.Tool; points: Sim.Pt[]; value: number; unit: Sim.MeasureUnit });

describe('caliper state (pure)', () => {
  it("places up to the tool's point count, then ignores extra points", () => {
    let c = C.emptyCalipers('distance'); c = C.placePoint(c, [1.004, 2]); expect(C.isComplete(c)).toBe(false);
    c = C.placePoint(c, [3, 4]); expect(C.isComplete(c)).toBe(true); expect(C.placePoint(c, [9, 9])).toBe(c); expect(c.points[0]).toEqual([1, 2]);
  });
  it('moves and removes points; nearestHandle respects the radius', () => {
    let c = C.placePoint(C.placePoint(C.emptyCalipers('distance'), [0, 0]), [10, 0]);
    c = C.movePoint(c, 1, [20, 5]); expect(c.points[1]).toEqual([20, 5]); expect(C.movePoint(c, 5, [0, 0])).toBe(c);
    expect(C.nearestHandle(c, [19, 5], 3)).toBe(1); expect(C.nearestHandle(c, [10, 10], 3)).toBeNull(); expect(C.undoPoint(c).points).toHaveLength(1);
  });
  it('values convert units and are null until complete or when degenerate', () => {
    const c = C.placePoint(C.placePoint(C.emptyCalipers('distance'), [0, 0]), [30, 40]);
    expect(C.currentValue(c, 'mm')).toBe(50); expect(C.currentValue(c, 'cm')).toBe(5); expect(C.currentValue(C.emptyCalipers('distance'), 'mm')).toBeNull();
    const deg = ([[1, 1], [1, 1], [2, 2]] as Sim.Pt[]).reduce((acc, p) => C.placePoint(acc, p), C.emptyCalipers('ellipse')); expect(C.currentValue(deg, 'mm2')).toBeNull();
  });
  it('maps screen positions to the scaled canvas grid', () => {
    expect(C.clientToPixel({ left: 100, top: 50, width: 200, height: 100 }, { width: 400, height: 300 }, 200, 100)).toEqual([200, 150]);
    expect(C.clientToPixel({ left: 0, top: 0, width: 0, height: 0 }, { width: 10, height: 10 }, 5, 6)).toEqual([5, 6]);
  });
});

describe('caliper overlay', () => {
  function Harness({ tool = 'distance' as Sim.Tool }) {
    const [c, setC] = useState(C.emptyCalipers(tool));
    return <><MeasureOverlay frame={refFrame} calipers={c} onPlace={p => setC(x => C.placePoint(x, p))} onMove={(i, p) => setC(x => C.movePoint(x, i, p))} onUndo={() => setC(x => C.undoPoint(x))} /><output data-testid="pts">{JSON.stringify(c.points)}</output></>;
  }
  const pts = () => JSON.parse(screen.getByTestId('pts').textContent!) as Sim.Pt[];
  it('a click lands exactly where it was pointed (calibration round trip)', () => {
    render(<Harness />); const layer = screen.getByTestId('caliper-layer'); fakeRect(layer); click(layer, clientFor(-50, 57.6)); click(layer, clientFor(50, 57.6));
    expect(pts()[0]![0]).toBeCloseTo(-50, 1); expect(pts()[1]![0]).toBeCloseTo(50, 1); expect(pts()[0]![1]).toBeCloseTo(57.6, 1); expect(screen.getAllByTestId('cal-point')).toHaveLength(2);
  });
  it('still correct when the image is shown at a different size than its pixel grid (CSS scaling)', () => {
    render(<Harness />); const layer = screen.getByTestId('caliper-layer'); fakeRect(layer, { width: refFrame.width / 2, height: refFrame.height / 2 });
    const q = Sim.imageMmToPixel(refFrame, [-30, 40]); click(layer, { clientX: (q[0] + 0.5) / 2, clientY: (q[1] + 0.5) / 2 }); expect(pts()[0]![0]).toBeCloseTo(-30, 1); expect(pts()[0]![1]).toBeCloseTo(40, 1);
  });
  it('dragging a placed point moves it instead of adding a new one; right-click does nothing', () => {
    render(<Harness />); const layer = screen.getByTestId('caliper-layer'); fakeRect(layer); click(layer, clientFor(-50, 57.6));
    fireEvent.pointerDown(layer, { ...clientFor(-49, 57.6), button: 0, pointerId: 1 }); fireEvent.pointerMove(layer, { ...clientFor(-40, 50), pointerId: 1 }); fireEvent.pointerUp(layer, { pointerId: 1 });
    expect(pts()).toHaveLength(1); expect(pts()[0]![0]).toBeCloseTo(-40, 1); expect(pts()[0]![1]).toBeCloseTo(50, 1);
    fireEvent.pointerDown(layer, { ...clientFor(0, 30), button: 2, pointerId: 1 }); expect(pts()).toHaveLength(1);
  });
  it('a complete tool ignores further clicks away from its points', () => {
    render(<Harness />); const layer = screen.getByTestId('caliper-layer'); fakeRect(layer); click(layer, clientFor(-50, 57.6)); click(layer, clientFor(50, 57.6)); click(layer, clientFor(0, 20)); expect(pts()).toHaveLength(2);
  });
  it('keyboard: arrows move a cursor, Shift moves faster, Enter places, Backspace removes', () => {
    render(<Harness />); const layer = screen.getByTestId('caliper-layer'); layer.focus(); fireEvent.keyDown(layer, { key: 'Enter' });
    for (let i = 0; i < 3; i++) fireEvent.keyDown(layer, { key: 'ArrowRight', shiftKey: true }); fireEvent.keyDown(layer, { key: 'Enter' });
    expect(pts()).toHaveLength(2); expect(Math.abs(pts()[1]![0] - pts()[0]![0])).toBeCloseTo(30 * refFrame.lateralExtentMm / refFrame.width, 1);
    fireEvent.keyDown(layer, { key: 'Backspace' }); expect(pts()).toHaveLength(1);
  });
  it('arrow keys on the layer never reach the workspace (they must not move the probe)', () => {
    const outer = vi.fn(); render(<div onKeyDown={outer}><Harness /></div>); fireEvent.keyDown(screen.getByTestId('caliper-layer'), { key: 'ArrowLeft' }); expect(outer).not.toHaveBeenCalled();
  });
  it('draws the ellipse once its third point is placed, at the right size', () => {
    render(<Harness tool="ellipse" />); const layer = screen.getByTestId('caliper-layer'); fakeRect(layer);
    click(layer, clientFor(-50, 57.6)); click(layer, clientFor(50, 57.6)); expect(screen.queryByTestId('cal-ellipse')).toBeNull(); click(layer, clientFor(0, 77.6));
    const el = screen.getByTestId('cal-ellipse'); expect(Number(el.getAttribute('rx'))).toBeCloseTo(50 / refFrame.mmPerPixel, 0); expect(Number(el.getAttribute('ry'))).toBeCloseTo(20 / refFrame.mmPerPixel, 0);
  });
});

describe('freeze, save and measure in the workspace', () => {
  it('freezing locks the probe and machine; unfreezing unlocks them', async () => {
    const { user } = await openFrozen();
    expect(screen.getByText(/^FROZEN/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^slide right/i })).toBeDisabled(); expect(screen.getByRole('slider', { name: /^gain/i })).toBeDisabled(); expect(screen.getByRole('combobox', { name: /^probe/i })).toBeDisabled();
    fireEvent.keyDown(screen.getByRole('main', { name: /scanning workspace/i }), { key: 'ArrowRight' });
    expect(within(screen.getByLabelText('Probe position')).getByText('0 / 0 mm')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^unfreeze/i })); expect(screen.getByRole('button', { name: /^slide right/i })).toBeEnabled(); expect(screen.queryByTestId('caliper-layer')).toBeNull();
  });
  it('F toggles freeze, but only once a probe and preset are chosen', async () => {
    const store = freshStore(), launch = await launchCase(store, 'demo-001-phantom-renal-long-axis', true), user = userEvent.setup(); render(<Workspace store={store} launch={launch} flushIntervalMs={15} />);
    const ws = screen.getByRole('main', { name: /scanning workspace/i }); fireEvent.keyDown(ws, { key: 'f' }); expect(screen.queryByTestId('caliper-layer')).toBeNull();
    await user.selectOptions(screen.getByRole('combobox', { name: /^probe/i }), 'curvilinear'); await user.selectOptions(screen.getByRole('combobox', { name: /^preset/i }), 'abdomen');
    fireEvent.keyDown(ws, { key: 'f' }); expect(await screen.findByTestId('caliper-layer')).toBeInTheDocument(); fireEvent.keyDown(ws, { key: 'F' }); expect(screen.queryByTestId('caliper-layer')).toBeNull();
  });
  it('measuring the organ length with calipers reads ~100 mm and records it; the on-device log is complete and valid', async () => {
    const { user, layer, store, id } = await openFrozen();
    expect(screen.getByRole('button', { name: /record measurement/i })).toBeDisabled();
    click(layer, clientFor(-50, organDepth)); expect(screen.getByTestId('caliper-readout')).toHaveTextContent(/place 1 more point/i); click(layer, clientFor(50, organDepth));
    expect(screen.getByTestId('caliper-readout')).toHaveTextContent(/Distance: 100\.0 mm/);
    await user.selectOptions(screen.getByRole('combobox', { name: 'Unit' }), 'cm'); expect(screen.getByTestId('caliper-readout')).toHaveTextContent(/10\.0 cm/);
    await user.click(screen.getByRole('button', { name: /record measurement/i }));
    expect(screen.getByTestId('recorded-list')).toHaveTextContent(/10\.0 cm/); expect(screen.queryAllByTestId('cal-point')).toHaveLength(0);
    const ev = await waitForEvents(store, id, e => e.some(x => x.type === 'measurement_recorded')); const types = ev.map(e => e.type);
    expect(types.indexOf('image_frozen')).toBeLessThan(types.indexOf('image_captured')); expect(types.indexOf('image_captured')).toBeLessThan(types.indexOf('measurement_recorded'));
    const cap = ev.find(e => e.type === 'image_captured')!.payload as { captureId: string; machine: object }, [m] = measurements(ev);
    expect(cap.machine).toMatchObject({ probeId: 'curvilinear', presetId: 'abdomen', depthMm: 120 }); expect(m!.captureId).toBe(cap.captureId);
    expect(m).toMatchObject({ taskId: 'm1-length', tool: 'distance', unit: 'cm' }); expect(m!.value).toBeCloseTo(10, 2);
    expect(Sim.SessionEventList.safeParse(ev).success).toBe(true); expect(Sim.measure(m!.tool, m!.points, m!.unit)).toBeCloseTo(m!.value, 6);
  });
  it('the recorded points score well against the case answer key (end to end with the grader)', async () => {
    const { user, layer, store, id } = await openFrozen(); click(layer, clientFor(-50, organDepth)); click(layer, clientFor(50, organDepth)); await user.click(screen.getByRole('button', { name: /record measurement/i }));
    const [m] = measurements(await waitForEvents(store, id, e => e.some(x => x.type === 'measurement_recorded'))); expect(score(m!).earned).toBeGreaterThan(0.95);
  });
  it('measuring in the wrong place is recorded as made and scores badly on placement', async () => {
    const { user, layer, store, id } = await openFrozen(); click(layer, clientFor(-50, organDepth + 25)); click(layer, clientFor(50, organDepth + 25)); await user.click(screen.getByRole('button', { name: /record measurement/i }));
    const s = score(measurements(await waitForEvents(store, id, e => e.some(x => x.type === 'measurement_recorded')))[0]!); expect(s.parts.numeric).toBe(1); expect(s.parts.placement).toBe(0);
  });
  it('re-measuring replaces the displayed value but both attempts stay in the log; the image is saved once', async () => {
    const { user, layer, store, id } = await openFrozen();
    click(layer, clientFor(-40, organDepth)); click(layer, clientFor(40, organDepth)); await user.click(screen.getByRole('button', { name: /record measurement/i }));
    click(layer, clientFor(-50, organDepth)); click(layer, clientFor(50, organDepth)); await user.click(screen.getByRole('button', { name: /record measurement/i }));
    expect(screen.getByTestId('recorded-list').querySelectorAll('li')).toHaveLength(1); expect(screen.getByTestId('recorded-list')).toHaveTextContent(/100\.0 mm/);
    const ev = await waitForEvents(store, id, e => e.filter(x => x.type === 'measurement_recorded').length === 2); expect(ev.filter(e => e.type === 'image_captured')).toHaveLength(1);
    expect(screen.getByRole('button', { name: /save image/i })).toBeDisabled();
  });
  it('the ellipse tool records an area in cm² that matches its three points', async () => {
    const { user, layer, store, id } = await openFrozen(); await user.click(screen.getByRole('radio', { name: /ellipse/i }));
    click(layer, clientFor(-50, organDepth)); click(layer, clientFor(50, organDepth)); click(layer, clientFor(0, organDepth + 20));
    expect(screen.getByTestId('caliper-readout')).toHaveTextContent(/Ellipse \(area\): 3141\.\d mm²/);
    await user.selectOptions(screen.getByRole('combobox', { name: 'Unit' }), 'cm2'); expect(screen.getByTestId('caliper-readout')).toHaveTextContent(/31\.4 cm²/);
    await user.click(screen.getByRole('button', { name: /record measurement/i }));
    const [m] = measurements(await waitForEvents(store, id, e => e.some(x => x.type === 'measurement_recorded'))); expect(m).toMatchObject({ tool: 'ellipse', unit: 'cm2' }); expect(m!.value).toBeCloseTo(Math.PI * 1000 / 100, 1);
  });
  it('changing tool clears points and resets the unit to one valid for the tool', async () => {
    const { user, layer } = await openFrozen(); click(layer, clientFor(-50, organDepth)); expect(screen.getAllByTestId('cal-point')).toHaveLength(1);
    await user.click(screen.getByRole('radio', { name: /ellipse/i })); expect(screen.queryAllByTestId('cal-point')).toHaveLength(0); expect((screen.getByRole('combobox', { name: 'Unit' }) as HTMLSelectElement).value).toBe('mm2');
  });
  it('Save image saves without a measurement, once; freezing again makes a new image', async () => {
    const { user, store, id } = await openFrozen();
    await user.click(screen.getByRole('button', { name: /save image/i })); expect(screen.getByText(/image saved \(cap1\)/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^unfreeze/i })); await user.click(screen.getByRole('button', { name: /^freeze/i }));
    await user.click(screen.getByRole('button', { name: /save image/i })); expect(screen.getByText(/image saved \(cap2\)/i)).toBeInTheDocument();
    expect((await waitForEvents(store, id, e => e.filter(x => x.type === 'image_captured').length === 2)).filter(e => e.type === 'image_captured')).toHaveLength(2);
  });
});
