import { clamp } from './math';
import { PROBES, type ProbeSpec } from './probe';
import type { MachineSettings } from './anatomy';

export interface Preset { id: string; label: string; depthMm: number; gain: number; frequencyMHz: number }
/** PLACEHOLDER presets: teaching defaults, not manufacturer or clinical protocols. */
export const PRESETS: Record<string, Preset> = {
  abdomen: { id: 'abdomen', label: 'Abdomen (placeholder)', depthMm: 120, gain: 50, frequencyMHz: 3.5 },
  superficial: { id: 'superficial', label: 'Superficial (placeholder)', depthMm: 40, gain: 50, frequencyMHz: 10 },
};
export const DEPTH_MIN_MM = 30, DEPTH_STEP_MM = 10, GAIN_STEP = 5;
export const FREQ_STEPS_MHZ = [2, 3.5, 5, 7.5, 10, 12];

export interface MachineState { probeId: string; presetId: string; depthMm: number; gain: number; frequencyMHz: number }

export class UnknownIdError extends Error {}
export const probeById = (id: string): ProbeSpec => { const p = PROBES[id]; if (!p) throw new UnknownIdError(`unknown probe ${id}`); return p; };
export const presetById = (id: string): Preset => { const p = PRESETS[id]; if (!p) throw new UnknownIdError(`unknown preset ${id}`); return p; };

export const frequencyChoices = (p: ProbeSpec) => FREQ_STEPS_MHZ.filter(f => f >= p.freqRangeMHz[0] && f <= p.freqRangeMHz[1]);
const snap = (v: number, step: number) => Math.round(v / step) * step;
const nearest = (v: number, choices: number[]) => choices.reduce((a, b) => (Math.abs(b - v) < Math.abs(a - v) ? b : a));
const depthFor = (probe: ProbeSpec, d: number) => clamp(snap(d, DEPTH_STEP_MM), DEPTH_MIN_MM, probe.maxDepthMm);

/** A preset loads its values, clamped to what the probe can actually do. */
export function loadPreset(probeId: string, presetId: string): MachineState {
  const probe = probeById(probeId), pr = presetById(presetId);
  return { probeId, presetId, depthMm: depthFor(probe, pr.depthMm), gain: pr.gain, frequencyMHz: nearest(pr.frequencyMHz, frequencyChoices(probe)) };
}
export const createMachine = loadPreset;
/** Changing probe reloads the current preset for the new probe (as a real machine does). */
export const setProbe = (m: MachineState, probeId: string) => loadPreset(probeId, m.presetId);
export const setPreset = (m: MachineState, presetId: string) => loadPreset(m.probeId, presetId);
export const setDepth = (m: MachineState, v: number): MachineState => ({ ...m, depthMm: depthFor(probeById(m.probeId), v) });
export const setGain = (m: MachineState, v: number): MachineState => ({ ...m, gain: clamp(snap(v, GAIN_STEP), 0, 100) });
export const setFrequency = (m: MachineState, v: number): MachineState => ({ ...m, frequencyMHz: nearest(v, frequencyChoices(probeById(m.probeId))) });
export const toSettings = (m: MachineState): MachineSettings => ({ depthMm: m.depthMm, gain: m.gain, frequencyMHz: m.frequencyMHz });

/**
 * Control registry. A control may only be shown if it either changes the simulation (modelled, with declared effects)
 * or explains honestly that it is not modelled (teaching note). Anything else is refused by `isValidControl`.
 */
export type Effect = 'field-of-view' | 'image-scale' | 'brightness' | 'penetration' | 'resolution' | 'scoring-probe' | 'scoring-preset';
export type ControlDescriptor =
  | { id: string; label: string; modelled: true; affects: Effect[] }
  | { id: string; label: string; modelled: false; teachingNote: string };

export const MACHINE_CONTROLS: ControlDescriptor[] = [
  { id: 'probe', label: 'Probe', modelled: true, affects: ['field-of-view', 'penetration', 'resolution', 'scoring-probe'] },
  { id: 'preset', label: 'Preset', modelled: true, affects: ['image-scale', 'brightness', 'penetration', 'resolution', 'scoring-preset'] },
  { id: 'depthMm', label: 'Depth', modelled: true, affects: ['image-scale', 'field-of-view'] },
  { id: 'gain', label: 'Gain', modelled: true, affects: ['brightness'] },
  { id: 'frequencyMHz', label: 'Frequency', modelled: true, affects: ['penetration', 'resolution'] },
  { id: 'focus', label: 'Focus', modelled: false, teachingNote: 'Not modelled here. On a real machine the focal zone is placed at the depth of interest to sharpen detail there.' },
  { id: 'tgc', label: 'Time-gain compensation (TGC)', modelled: false, teachingNote: 'Not modelled here; only overall gain is. On a real machine TGC amplifies deeper echoes more than shallow ones to even out the image.' },
  { id: 'harmonics', label: 'Tissue harmonic imaging', modelled: false, teachingNote: 'Not modelled here. On a real machine harmonic imaging can reduce some artefacts; it is not simulated.' },
];

export function isValidControl(c: unknown): c is ControlDescriptor {
  if (!c || typeof c !== 'object') return false;
  const x = c as Record<string, unknown>;
  if (typeof x.id !== 'string' || typeof x.label !== 'string') return false;
  if (x.modelled === true) return Array.isArray(x.affects) && x.affects.length > 0;
  if (x.modelled === false) return typeof x.teachingNote === 'string' && x.teachingNote.trim().length > 0;
  return false;
}

/** True if the state is one the machine could really be in (known ids; values inside what this probe supports). */
export function isConsistentMachine(m: MachineState): boolean {
  const probe = PROBES[m.probeId]; if (!probe || !PRESETS[m.presetId]) return false;
  return Number.isFinite(m.depthMm) && m.depthMm >= DEPTH_MIN_MM && m.depthMm <= probe.maxDepthMm && m.depthMm % DEPTH_STEP_MM === 0
    && Number.isFinite(m.gain) && m.gain >= 0 && m.gain <= 100 && m.gain % GAIN_STEP === 0 && frequencyChoices(probe).includes(m.frequencyMHz);
}
