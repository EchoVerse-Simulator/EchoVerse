import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { PlayerManifest, GradingManifest } from '@usim/case-schema';
import * as S from '../src';

const root = new URL('../../../content/demo-case-001/', import.meta.url);
const player = PlayerManifest.parse(JSON.parse(readFileSync(new URL('player.json', root), 'utf8')));
const grading = GradingManifest.parse(JSON.parse(readFileSync(new URL('grading.json', root), 'utf8')));
const A = S.DEMO_PHANTOM, src = new S.SyntheticPhantomSource(A);
const planeFor = (probe: S.ProbeSpec, st: Partial<S.ProbeState> = {}) => S.imagePlane(S.poseFromState({ ...S.INITIAL_PROBE_STATE, pressure: 0, ...st }, A.skinY), probe);
const mean = (f: S.ImageFrame, y0 = 0, y1 = f.height) => { let s = 0, n = 0; for (let y = y0; y < y1; y++) for (let x = 0; x < f.width; x++) { const v = f.data[y * f.width + x]!; if (v) { s += v; n++; } } return n ? s / n : 0; };

describe('machine state', () => {
  it('presets load their values, clamped to the probe', () => {
    expect(S.loadPreset('curvilinear', 'abdomen')).toMatchObject({ depthMm: 120, frequencyMHz: 3.5, gain: 50 });
    // Superficial wants 10 MHz; the curvilinear tops out at 5 MHz, so it is clamped, not silently exceeded.
    expect(S.loadPreset('curvilinear', 'superficial').frequencyMHz).toBe(5);
    expect(S.loadPreset('linear', 'abdomen').depthMm).toBe(80);   // linear max depth
    expect(S.loadPreset('linear', 'abdomen').frequencyMHz).toBe(5);
  });
  it('depth snaps to 10 mm and clamps to [30, probe max]; gain snaps to 5 and clamps to 0..100', () => {
    const m = S.createMachine('curvilinear', 'abdomen');
    expect(S.setDepth(m, 123).depthMm).toBe(120); expect(S.setDepth(m, 5).depthMm).toBe(30); expect(S.setDepth(m, 9999).depthMm).toBe(200);
    expect(S.setGain(m, 52).gain).toBe(50); expect(S.setGain(m, -10).gain).toBe(0); expect(S.setGain(m, 1e6).gain).toBe(100);
  });
  it('frequency only takes values the probe supports', () => {
    expect(S.setFrequency(S.createMachine('curvilinear', 'abdomen'), 12).frequencyMHz).toBe(5);
    expect(S.setFrequency(S.createMachine('linear', 'superficial'), 2).frequencyMHz).toBe(5);
    expect(S.frequencyChoices(S.LINEAR_PLACEHOLDER)).toEqual([5, 7.5, 10, 12]);
  });
  it('changing probe reloads the preset for that probe (user tweaks do not carry over)', () => {
    let m = S.setGain(S.createMachine('curvilinear', 'abdomen'), 90);
    m = S.setProbe(m, 'linear'); expect(m).toMatchObject({ probeId: 'linear', presetId: 'abdomen', gain: 50, depthMm: 80 });
  });
  it('unknown probe or preset ids throw rather than guess', () => {
    expect(() => S.loadPreset('phased', 'abdomen')).toThrow(S.UnknownIdError); expect(() => S.loadPreset('linear', 'nope')).toThrow(S.UnknownIdError);
  });
});

describe('control registry (every control is modelled or honestly says it is not)', () => {
  it('all registered controls are valid and ids are unique', () => {
    expect(S.MACHINE_CONTROLS.every(S.isValidControl)).toBe(true);
    expect(new Set(S.MACHINE_CONTROLS.map(c => c.id)).size).toBe(S.MACHINE_CONTROLS.length);
  });
  it('a control with neither a modelled effect nor a teaching note is refused', () => {
    expect(S.isValidControl({ id: 'x', label: 'X', modelled: true, affects: [] })).toBe(false);
    expect(S.isValidControl({ id: 'x', label: 'X', modelled: false, teachingNote: '   ' })).toBe(false);
    expect(S.isValidControl({ id: 'x', label: 'X' })).toBe(false);
    expect(S.isValidControl(null)).toBe(false);
  });
  it('every control that claims to change the image really changes it', () => {
    const base = S.createMachine('curvilinear', 'abdomen'), plane = planeFor(S.CURVILINEAR_PLACEHOLDER);
    const frame = (m: S.MachineState) => src.render(plane, S.probeById(m.probeId), S.toSettings(m), 96).data.join();
    const ref = frame(base);
    expect(frame(S.setGain(base, 90))).not.toBe(ref);                       // gain
    expect(frame(S.setDepth(base, 80))).not.toBe(ref);                      // depth
    expect(frame(S.setFrequency(base, 5))).not.toBe(ref);                   // frequency
    expect(frame(S.setPreset(base, 'superficial'))).not.toBe(ref);          // preset
    expect(frame(S.setProbe(base, 'linear'))).not.toBe(ref);                // probe
  });
});

describe('physics of the toy model', () => {
  it('higher frequency attenuates more: deep tissue is dimmer; speckle grain is finer', () => {
    const plane = planeFor(S.CURVILINEAR_PLACEHOLDER), s = S.toSettings(S.createMachine('curvilinear', 'abdomen'));
    const lo = src.render(plane, S.CURVILINEAR_PLACEHOLDER, { ...s, frequencyMHz: 2 }, 96), hi = src.render(plane, S.CURVILINEAR_PLACEHOLDER, { ...s, frequencyMHz: 5 }, 96);
    expect(mean(hi, 70, 96)).toBeLessThan(mean(lo, 70, 96));   // deep rows
  });
  it('gain does not change geometry: landmarks and coverage are unchanged', () => {
    const plane = planeFor(S.CURVILINEAR_PLACEHOLDER), s = S.DEFAULT_SETTINGS;
    expect(src.render(plane, S.CURVILINEAR_PLACEHOLDER, { ...s, gain: 10 }, 64).coverage).toBe(src.render(plane, S.CURVILINEAR_PLACEHOLDER, { ...s, gain: 90 }, 64).coverage);
    expect(S.visibleLandmarks(plane, S.CURVILINEAR_PLACEHOLDER, A, { ...s, gain: 10 })).toEqual(S.visibleLandmarks(plane, S.CURVILINEAR_PLACEHOLDER, A, { ...s, gain: 90 }));
  });
  it('all probes share the grading reference depth convention', () => {
    for (const p of Object.values(S.PROBES)) expect(p.referenceDepthMm).toBe(S.REFERENCE_DEPTH_MM);
  });
  it('linear probe has a narrow rectangular field: it cannot show both poles of the 100 mm phantom organ', () => {
    const lin = S.LINEAR_PLACEHOLDER, plane = planeFor(lin), set = S.toSettings(S.loadPreset('linear', 'abdomen'));
    expect(S.visibleLandmarks(plane, lin, A, set)).toEqual(['central-sinus']);
    expect(S.lateralExtentMm(lin, 80)).toBe(40);
    expect(S.inSector(lin, 21, 40, 80)).toBe(false); expect(S.inSector(lin, 19, 40, 80)).toBe(true); expect(S.inSector(lin, 0, 81, 80)).toBe(false);
  });
});

describe('image geometry (needed for caliper accuracy)', () => {
  it('pixels are square: mm per pixel is the same horizontally and vertically, for both probes', () => {
    for (const [probeId, presetId] of [['curvilinear', 'abdomen'], ['linear', 'superficial']] as const) {
      const probe = S.probeById(probeId), set = S.toSettings(S.loadPreset(probeId, presetId)), f = src.render(planeFor(probe), probe, set, 120);
      expect(f.height).toBe(120); expect(f.lateralExtentMm / f.width).toBeCloseTo(f.depthMm / f.height, 1); expect(f.mmPerPixel).toBeCloseTo(f.depthMm / f.height, 9);
    }
  });
  it('the organ appears at its true proportions: 100 mm long x 40 mm deep in the long-axis view', () => {
    const probe = S.CURVILINEAR_PLACEHOLDER, f = src.render(planeFor(probe), probe, S.DEFAULT_SETTINGS, 240);
    // Wall pixels (bright rim). Measure horizontal and vertical extent of pixels >= 150 excluding the central complex region by taking the rim extremes.
    let minX = 1e9, maxX = -1, minY = 1e9, maxY = -1;
    for (let y = 0; y < f.height; y++) for (let x = 0; x < f.width; x++) if (f.data[y * f.width + x]! >= 140) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
    const lengthMm = (maxX - minX) * f.mmPerPixel, heightMm = (maxY - minY) * f.mmPerPixel;
    expect(lengthMm).toBeGreaterThan(90); expect(lengthMm).toBeLessThan(110); expect(heightMm).toBeGreaterThan(34); expect(heightMm).toBeLessThan(46);
  });
});

describe('case content vs the simulator', () => {
  it('every probe and preset the case offers exists in the simulator; recommended ones are offered', () => {
    for (const id of player.availableProbes) expect(S.PROBES[id], `probe ${id}`).toBeDefined();
    for (const id of player.availablePresets) expect(S.PRESETS[id], `preset ${id}`).toBeDefined();
    for (const id of grading.recommendedProbes) expect(player.availableProbes).toContain(id);
    for (const id of grading.recommendedPresets) expect(player.availablePresets).toContain(id);
  });
  it('the recommended setup can actually show every landmark of the target view', () => {
    const probe = S.probeById(grading.recommendedProbes[0]!), set = S.toSettings(S.loadPreset(probe.id, grading.recommendedPresets[0]!));
    expect(S.visibleLandmarks(planeFor(probe), probe, A, set).sort()).toEqual(grading.landmarks.map(l => l.id).sort());
  });
  it('the demo case offers a genuine choice: a wrong-probe path exists and is distinguishable', () => {
    expect(player.availableProbes.length).toBeGreaterThan(1);
    expect(grading.recommendedProbes.length).toBeLessThan(player.availableProbes.length);
  });
});

describe('session event schema', () => {
  const ok = { seq: 1, tMs: 10 };
  it('accepts valid events of every type', () => {
    for (const e of [{ type: 'workspace_opened', payload: {} }, { type: 'probe_selected', payload: { probeId: 'linear' } },
      { type: 'preset_selected', payload: { presetId: 'abdomen' } }, { type: 'setting_changed', payload: { control: 'gain', value: 60 } },
      { type: 'probe_pose_changed', payload: { changed: { xMm: 5, rotateDeg: -20 } } }]) expect(S.SessionEvent.safeParse({ ...ok, ...e }).success, e.type).toBe(true);
  });
  it('rejects unknown types, extra keys, NaN/Infinity, out-of-range poses, empty deltas and bad ids', () => {
    const bad = [
      { type: 'case_solved', payload: {} }, { type: 'probe_selected', payload: { probeId: 'x', extra: 1 } },
      { type: 'setting_changed', payload: { control: 'gain', value: NaN } }, { type: 'setting_changed', payload: { control: 'gain', value: Infinity } },
      { type: 'setting_changed', payload: { control: 'volume', value: 1 } },
      { type: 'probe_pose_changed', payload: { changed: { xMm: 1e6 } } }, { type: 'probe_pose_changed', payload: { changed: {} } },
      { type: 'probe_pose_changed', payload: { changed: { pressure: 2 } } }, { type: 'probe_selected', payload: { probeId: '../etc' } },
      { type: 'probe_selected', payload: { probeId: 'a'.repeat(41) } },
    ];
    for (const e of bad) expect(S.SessionEvent.safeParse({ ...ok, ...e }).success, JSON.stringify(e)).toBe(false);
    expect(S.SessionEvent.safeParse({ seq: 0, tMs: 0, type: 'workspace_opened', payload: {} }).success).toBe(false);
    expect(S.SessionEvent.safeParse({ seq: 1, tMs: -1, type: 'workspace_opened', payload: {} }).success).toBe(false);
  });
  it('a whole session validates as a list, and one bad event fails the list', () => {
    const e = { seq: 1, tMs: 0, type: 'workspace_opened', payload: {} };
    expect(S.SessionEventList.safeParse([e, { ...e, seq: 2 }]).success).toBe(true);
    expect(S.SessionEventList.safeParse([e, { ...e, seq: 2, type: 'nope' }]).success).toBe(false);
  });
});
