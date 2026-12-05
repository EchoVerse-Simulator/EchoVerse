import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { ellipse, imageMmToPixel, pixelToImageMm, type ImageFrame, type Pt } from '@usim/sim-core';
import { useI18n } from '../i18n';
import { clientToPixel, isComplete, nearestHandle, type Calipers } from './calipers';

const HIT_CSS_PX = 14;   // grab radius for dragging a placed point

/** SVG layer over the frozen image: click/tap to place, drag to adjust; keyboard: arrows move a cursor, Enter places, Backspace removes. */
export function MeasureOverlay({ frame, calipers, onPlace, onMove, onUndo }: {
  frame: ImageFrame; calipers: Calipers; onPlace: (p: Pt) => void; onMove: (i: number, p: Pt) => void; onUndo: () => void;
}) {
  const { t } = useI18n();
  const ref = useRef<SVGSVGElement>(null);
  const drag = useRef<number | null>(null);
  const [cursor, setCursor] = useState<[number, number] | null>(null);   // keyboard cursor, in image pixel coordinates
  const W = frame.width, H = frame.height;

  const toMm = (e: PointerEvent): { mm: Pt; hitMm: number } => {
    const r = ref.current!.getBoundingClientRect();
    const [x, y] = clientToPixel(r, frame, e.clientX, e.clientY);
    const pxPerCss = r.width > 0 ? W / r.width : 1;
    return { mm: pixelToImageMm(frame, x - 0.5, y - 0.5), hitMm: HIT_CSS_PX * pxPerCss * frame.mmPerPixel };
  };
  const down = (e: PointerEvent) => {
    if (e.button !== 0) return;
    const { mm, hitMm } = toMm(e); const h = nearestHandle(calipers, mm, hitMm);
    if (h !== null) { drag.current = h; ref.current?.setPointerCapture?.(e.pointerId); } else if (!isComplete(calipers)) onPlace(mm);
  };
  const move = (e: PointerEvent) => { if (drag.current !== null) onMove(drag.current, toMm(e).mm); };
  const up = () => { drag.current = null; };

  const key = (e: KeyboardEvent) => {
    const step = e.shiftKey ? 10 : 1, c = cursor ?? [Math.floor(W / 2), Math.floor(H / 2)] as [number, number];
    const clampPx = (v: number, hi: number) => Math.max(0, Math.min(hi - 1, v));
    const moves: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    if (moves[e.key]) { e.preventDefault(); e.stopPropagation(); setCursor([clampPx(c[0] + moves[e.key]![0], W), clampPx(c[1] + moves[e.key]![1], H)]); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); setCursor(c); if (!isComplete(calipers)) onPlace(pixelToImageMm(frame, c[0], c[1])); }
    else if (e.key === 'Backspace' || e.key === 'Delete') { e.preventDefault(); e.stopPropagation(); onUndo(); }
  };

  const px = (p: Pt) => { const q = imageMmToPixel(frame, p); return [q[0] + 0.5, q[1] + 0.5] as const; };   // canvas coordinates
  const pts = calipers.points.map(px);
  const r = Math.max(3, W / 110);
  let shape: JSX.Element | null = null;
  if (calipers.tool === 'distance' && pts.length === 2) shape = <line x1={pts[0]![0]} y1={pts[0]![1]} x2={pts[1]![0]} y2={pts[1]![1]} className="cal-line" />;
  if (calipers.tool === 'ellipse') {
    if (pts.length >= 2) shape = <line x1={pts[0]![0]} y1={pts[0]![1]} x2={pts[1]![0]} y2={pts[1]![1]} className="cal-line" />;
    if (pts.length === 3 && isComplete(calipers)) {
      try {
        const e = ellipse(calipers.points[0]!, calipers.points[1]!, calipers.points[2]!), c = px(e.centre);
        shape = <g><line x1={pts[0]![0]} y1={pts[0]![1]} x2={pts[1]![0]} y2={pts[1]![1]} className="cal-line dashed" />
          <ellipse data-testid="cal-ellipse" cx={c[0]} cy={c[1]} rx={e.majorMm / 2 / frame.mmPerPixel} ry={Math.max(0.5, e.minorMm / 2 / frame.mmPerPixel)} transform={`rotate(${(e.angleRad * 180) / Math.PI} ${c[0]} ${c[1]})`} className="cal-line" fill="none" /></g>;
      } catch { /* degenerate: draw points only */ }
    }
  }
  return (
    <svg ref={ref} className="overlay" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" tabIndex={0} role="application" data-testid="caliper-layer"
      aria-label={t('caliper.aria')}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={key} onBlur={() => setCursor(null)}>
      {shape}
      {pts.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r={r} className="cal-pt" data-testid="cal-point" />)}
      {cursor && <g className="cal-cursor"><line x1={cursor[0] - 8} y1={cursor[1] + 0.5} x2={cursor[0] + 9} y2={cursor[1] + 0.5} /><line x1={cursor[0] + 0.5} y1={cursor[1] - 8} x2={cursor[0] + 0.5} y2={cursor[1] + 9} /></g>}
    </svg>
  );
}
