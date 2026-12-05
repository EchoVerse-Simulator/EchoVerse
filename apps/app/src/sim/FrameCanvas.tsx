import { useEffect, useRef } from 'react';
import { imageMmToPixel, type ImageFrame, type Pt } from '@usim/sim-core';
import { drawFrame } from './ImageViewport';

/** A fixed picture of an ultrasound frame, optionally with caliper lines drawn on it (points are in image millimetres). Never mirrored. */
export function FrameCanvas({ frame, label, lines = [], testId }: { frame: ImageFrame; label: string; lines?: Pt[][]; testId?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => { drawFrame(ref.current, frame); }, [frame]);
  const px = (p: Pt) => { const q = imageMmToPixel(frame, p); return [q[0] + 0.5, q[1] + 0.5] as const; };
  const r = Math.max(3, frame.width / 110);
  return (
    <figure className="viewport" data-testid={testId}>
      <div className="stage" dir="ltr">
        <canvas ref={ref} role="img" aria-label={label} />
        <svg className="overlay static" viewBox={`0 0 ${frame.width} ${frame.height}`} preserveAspectRatio="none" aria-hidden="true">
          {lines.map((l, i) => <g key={i}>
            {l.slice(1).map((p, j) => { const a = px(l[j]!), b = px(p); return <line key={j} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} className="cal-line" />; })}
            {l.map((p, j) => { const a = px(p); return <circle key={j} cx={a[0]} cy={a[1]} r={r} className="cal-pt" data-testid="debrief-point" />; })}</g>)}
        </svg>
      </div>
      <figcaption>{label}</figcaption>
    </figure>
  );
}
