import type { Command, ProbeState } from '@usim/sim-core';
import { useI18n } from '../i18n';
import type { MessageKey } from '../i18n/en';

// Keys and shortcuts stay the same in every language (physical directions: left is left, right is right).
const BUTTONS: { key: MessageKey; cmd: Command; amount: number; hint: string }[] = [
  { key: 'probeCtl.slideLeft', cmd: 'slideX', amount: -5, hint: '←' }, { key: 'probeCtl.slideRight', cmd: 'slideX', amount: 5, hint: '→' },
  { key: 'probeCtl.slideUp', cmd: 'slideZ', amount: -5, hint: '↑' }, { key: 'probeCtl.slideDown', cmd: 'slideZ', amount: 5, hint: '↓' },
  { key: 'probeCtl.rotateCcw', cmd: 'rotate', amount: -5, hint: 'Q' }, { key: 'probeCtl.rotateCw', cmd: 'rotate', amount: 5, hint: 'E' },
  { key: 'probeCtl.tiltBack', cmd: 'tilt', amount: -2, hint: 'S' }, { key: 'probeCtl.tiltForward', cmd: 'tilt', amount: 2, hint: 'W' },
  { key: 'probeCtl.rockLeft', cmd: 'rock', amount: -2, hint: 'A' }, { key: 'probeCtl.rockRight', cmd: 'rock', amount: 2, hint: 'D' },
  { key: 'probeCtl.lessPressure', cmd: 'pressure', amount: -0.1, hint: '[' }, { key: 'probeCtl.morePressure', cmd: 'pressure', amount: 0.1, hint: ']' },
];

/** aria-keyshortcuts wants key names (as in KeyboardEvent.key), not the arrow symbols shown on the buttons. */
export const SHORTCUT_NAME: Record<string, string> = { '←': 'ArrowLeft', '→': 'ArrowRight', '↑': 'ArrowUp', '↓': 'ArrowDown' };

export function ProbeControls({ state, onCommand, onReset, disabled = false }: { state: ProbeState; onCommand: (c: Command, a: number) => void; onReset: () => void; disabled?: boolean }) {
  const { t, ltr } = useI18n();
  return (
    <section aria-labelledby="probe-h">
      <h2 id="probe-h">{t('probeCtl.title')}</h2>
      <div className="buttons">
        {BUTTONS.map(b => <button key={b.key} disabled={disabled} onClick={() => onCommand(b.cmd, b.amount)} aria-keyshortcuts={SHORTCUT_NAME[b.hint] ?? b.hint}>{t(b.key)} <kbd dir="ltr">{b.hint}</kbd></button>)}
        <button onClick={onReset} disabled={disabled}>{t('probeCtl.reset')}</button>
      </div>
      {disabled && <p role="status">{t('probeCtl.locked')}</p>}
      <p><small>{t('probeCtl.hint')}</small></p>
      <dl className="readout" aria-label={t('readout.aria')}>
        <div><dt>{t('readout.slide')}</dt><dd>{ltr(`${state.xMm.toFixed(0)} / ${state.zMm.toFixed(0)}`)} {t('unit.mm')}</dd></div>
        <div><dt>{t('readout.rotation')}</dt><dd>{ltr(`${state.rotateDeg.toFixed(0)}°`)}</dd></div>
        <div><dt>{t('readout.tilt')}</dt><dd>{ltr(`${state.tiltDeg.toFixed(0)}°`)}</dd></div>
        <div><dt>{t('readout.rock')}</dt><dd>{ltr(`${state.rockDeg.toFixed(0)}°`)}</dd></div>
        <div><dt>{t('readout.pressure')}</dt><dd>{ltr(`${Math.round(state.pressure * 100)}%`)}</dd></div>
      </dl>
    </section>
  );
}
