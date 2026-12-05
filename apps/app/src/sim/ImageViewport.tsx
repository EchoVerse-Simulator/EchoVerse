import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { useI18n } from '../i18n';
import { DEMO_PHANTOM, SyntheticPhantomSource, imagePlane, poseFromState, probeById, toSettings, type ImageFrame, type MachineState, type ProbeState } from '@usim/sim-core';

export function frameToRGBA(f: ImageFrame) {
  const out = new Uint8ClampedArray(f.width * f.height * 4);
  for (let i = 0; i < f.data.length; i++) { const v = f.data[i]!; out[i * 4] = v; out[i * 4 + 1] = v; out[i * 4 + 2] = v; out[i * 4 + 3] = 255; }
  return out;
}
export function drawFrame(c: HTMLCanvasElement | null, f: ImageFrame) {
  const ctx = c?.getContext?.('2d'); if (!c || !ctx) return;       // no canvas support: fail quietly, controls still work
  c.width = f.width; c.height = f.height; ctx.putImageData(new ImageData(frameToRGBA(f), f.width, f.height), 0, 0);
}

/** Live image follows the probe; a frozen image is a fixed snapshot (and hosts the caliper overlay via children). */
export function ImageViewport({ probe, machine, lowPerformance, frozen, children }: { probe: ProbeState; machine: MachineState | null; lowPerformance: boolean; frozen: ImageFrame | null; children?: ReactNode }) {
  const { t, tOr } = useI18n();
  const ref = useRef<HTMLCanvasElement>(null);
  const source = useMemo(() => new SyntheticPhantomSource(DEMO_PHANTOM), []);
  useEffect(() => {
    if (!machine) return;
    if (frozen) { drawFrame(ref.current, frozen); return; }
    const raf = requestAnimationFrame(() => {
      const spec = probeById(machine.probeId);
      const plane = imagePlane(poseFromState(probe, DEMO_PHANTOM.skinY), spec);
      drawFrame(ref.current, source.render(plane, spec, toSettings(machine), lowPerformance ? 96 : 192));   // size = height; width keeps pixels square
    });
    return () => cancelAnimationFrame(raf);               // coalesces rapid input: only the latest state is drawn
  }, [probe, machine, lowPerformance, source, frozen]);
  if (!machine) return <div className="viewport empty" role="status">{t('image.empty')}</div>;
  return (
    <figure className="viewport">
      <div className="stage" dir="ltr">
        <canvas ref={ref} role="img" aria-label={frozen ? t('image.ariaFrozen') : t('image.aria')} />
        {children}
      </div>
      <figcaption>{frozen ? t('image.frozenPrefix') : ''}{t('image.caption', { probe: tOr(`probe.${machine.probeId}`, probeById(machine.probeId).label), depth: machine.depthMm, freq: machine.frequencyMHz, gain: machine.gain })}</figcaption>
    </figure>
  );
}
