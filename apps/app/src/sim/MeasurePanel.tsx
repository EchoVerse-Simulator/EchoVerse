import { TOOLS, TOOL_POINTS, TOOL_UNITS, type MeasureUnit, type Tool } from '@usim/sim-core';
import { useI18n } from '../i18n';
import type { MessageKey } from '../i18n/en';
import { currentValue, isComplete, type Calipers } from './calipers';

export interface Recorded { captureId: string; tool: Tool; value: number; unit: MeasureUnit }

export function MeasurePanel(p: {
  frozen: boolean; calipers: Calipers; unit: MeasureUnit; prompts: { taskId: string; instruction: string }[]; taskId: string; recorded: Record<string, Recorded>;
  onTool(t: Tool): void; onUnit(u: MeasureUnit): void; onTask(id: string): void; onUndo(): void; onClear(): void; onRecord(): void;
}) {
  const { t, tn } = useI18n();
  const unitLabel = (u: MeasureUnit) => t(`unit.${u}` as MessageKey), toolLabel = (x: Tool) => t(`tool.${x}` as MessageKey);
  const v = currentValue(p.calipers, p.unit); const tool = p.calipers.tool;
  const need = TOOL_POINTS[tool] - p.calipers.points.length;
  return (
    <section aria-labelledby="measure-h" className="measure">
      <h2 id="measure-h">{t('measure.title')}</h2>
      {!p.frozen && <p role="status">{t('measure.freezeFirst')}</p>}
      <fieldset disabled={!p.frozen}>
        <legend>{t('measure.tool')}</legend>
        {TOOLS.map(x => <label key={x} className="inline"><input type="radio" name="tool" checked={tool === x} onChange={() => p.onTool(x)} /> {toolLabel(x)}</label>)}
        <label className="inline">{t('measure.unit')} <select value={p.unit} onChange={e => p.onUnit(e.target.value as MeasureUnit)} aria-label={t('measure.unit')}>
          {TOOL_UNITS[tool].map(u => <option key={u} value={u}>{unitLabel(u)}</option>)}</select></label>
        <label>{t('measure.task')} <select value={p.taskId} onChange={e => p.onTask(e.target.value)} aria-label={t('measure.task')}>
          {p.prompts.map(x => <option key={x.taskId} value={x.taskId}>{x.instruction}</option>)}</select></label>
        <p aria-live="polite" className="readout-line" data-testid="caliper-readout">
          {v !== null ? t('measure.readout', { tool: toolLabel(tool), value: v.toFixed(1), unit: unitLabel(p.unit) }) : p.frozen ? tn('measure.placeMore', need) : ''}</p>
        <div className="buttons">
          <button onClick={p.onUndo} disabled={p.calipers.points.length === 0}>{t('measure.removeLast')}</button>
          <button onClick={p.onClear} disabled={p.calipers.points.length === 0}>{t('measure.clear')}</button>
          <button onClick={p.onRecord} disabled={!isComplete(p.calipers) || v === null || !p.taskId}>{t('measure.record')}</button>
        </div>
      </fieldset>
      <h3>{t('measure.recorded')}</h3>
      {Object.keys(p.recorded).length === 0 ? <p><small>{t('measure.none')}</small></p> :
        <ul data-testid="recorded-list">{p.prompts.filter(x => p.recorded[x.taskId]).map(x => { const r = p.recorded[x.taskId]!;
          return <li key={x.taskId} dir="auto">{t('measure.item', { task: x.instruction, value: r.value.toFixed(1), unit: unitLabel(r.unit), tool: toolLabel(r.tool), id: r.captureId })}</li>; })}</ul>}
    </section>
  );
}
