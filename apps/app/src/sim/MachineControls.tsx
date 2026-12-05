import { useI18n } from '../i18n';
import type { MessageKey } from '../i18n/en';
import { DEPTH_MIN_MM, DEPTH_STEP_MM, GAIN_STEP, MACHINE_CONTROLS, PRESETS, PROBES, frequencyChoices, isValidControl, probeById, type ControlDescriptor, type MachineState } from '@usim/sim-core';

/** Ids this component knows how to draw. A test keeps this in step with the registry. */
export const RENDERED_CONTROL_IDS = ['probe', 'preset', 'depthMm', 'gain', 'frequencyMHz'];

export interface Selection { probeId: string | null; presetId: string | null; machine: MachineState | null }
export interface MachineHandlers { onProbe(id: string): void; onPreset(id: string): void; onDepth(v: number): void; onGain(v: number): void; onFrequency(v: number): void }



export function MachineControls({ availableProbes, availablePresets, sel, h, disabled = false }: { availableProbes: string[]; availablePresets: string[]; sel: Selection; h: MachineHandlers; disabled?: boolean }) {
  const { t, tOr } = useI18n();
  const m = sel.machine;
  const probeLabel = (id: string) => tOr(`probe.${id}`, PROBES[id]!.label), presetLabel = (id: string) => tOr(`preset.${id}`, PRESETS[id]!.label);
  // alphabetical in the current language: option order must not hint at the answer
  const sorted = (ids: string[], known: Record<string, unknown>, label: (id: string) => string) => ids.filter(i => known[i]).sort((a, b) => label(a).localeCompare(label(b)));
  const effects = (c: ControlDescriptor) => (c.modelled ? t('machine.changes', { list: c.affects.map(a => tOr(`effect.${a}`, a.replace(/-/g, ' '))).join(', ') }) : undefined);
  const render = (c: ControlDescriptor) => {
    const hint = effects(c); const id = `ctl-${c.id}`;
    if (!c.modelled) {
      return <details key={c.id} className="unmodelled"><summary>{tOr(`control.${c.id}`, c.label)} <em>{t('machine.notModelled')}</em></summary><p>{tOr(`control.${c.id}.note`, c.teachingNote)}</p></details>;
    }
    switch (c.id) {
      case 'probe': return <label key={c.id} title={hint}>{tOr(`control.${c.id}`, c.label)}
        <select id={id} disabled={disabled} value={sel.probeId ?? ''} onChange={e => e.target.value && h.onProbe(e.target.value)}>
          <option value="" disabled>{t('machine.chooseProbe')}</option>{sorted(availableProbes, PROBES, probeLabel).map(p => <option key={p} value={p}>{probeLabel(p)}</option>)}</select></label>;
      case 'preset': return <label key={c.id} title={hint}>{tOr(`control.${c.id}`, c.label)}
        <select id={id} disabled={disabled} value={sel.presetId ?? ''} onChange={e => e.target.value && h.onPreset(e.target.value)}>
          <option value="" disabled>{t('machine.choosePreset')}</option>{sorted(availablePresets, PRESETS, presetLabel).map(p => <option key={p} value={p}>{presetLabel(p)}</option>)}</select></label>;
      case 'depthMm': return <label key={c.id} title={hint}>{tOr(`control.${c.id}`, c.label)}: {m ? `${m.depthMm} ${t('unit.mm')}` : '—'}
        <input id={id} type="range" disabled={disabled || !m} min={DEPTH_MIN_MM} max={m ? probeById(m.probeId).maxDepthMm : 200} step={DEPTH_STEP_MM} value={m?.depthMm ?? DEPTH_MIN_MM} onChange={e => h.onDepth(Number(e.target.value))} /></label>;
      case 'gain': return <label key={c.id} title={hint}>{tOr(`control.${c.id}`, c.label)}: {m ? m.gain : '—'}
        <input id={id} type="range" disabled={disabled || !m} min={0} max={100} step={GAIN_STEP} value={m?.gain ?? 50} onChange={e => h.onGain(Number(e.target.value))} /></label>;
      case 'frequencyMHz': return <label key={c.id} title={hint}>{tOr(`control.${c.id}`, c.label)}
        <select id={id} disabled={disabled || !m} value={m?.frequencyMHz ?? ''} onChange={e => h.onFrequency(Number(e.target.value))}>
          {m ? frequencyChoices(probeById(m.probeId)).map(f => <option key={f} value={f}>{f} {t('unit.MHz')}</option>) : <option value="">—</option>}</select></label>;
      default: return null;
    }
  };
  return (
    <section aria-labelledby="machine-h" className="machine">
      <h2 id="machine-h">{t('machine.title')}</h2>
      {!m && <p role="status">{t('machine.choose')}</p>}
      {disabled && <p role="status">{t('machine.locked')}</p>}
      <div className="controls">{MACHINE_CONTROLS.filter(isValidControl).map(render)}</div>
    </section>
  );
}
