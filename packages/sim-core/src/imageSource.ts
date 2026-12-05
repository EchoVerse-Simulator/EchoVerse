import { add, scale, type Vec3 } from './math';
import { ellipsoidF, insideBody, type Anatomy, type MachineSettings } from './anatomy';
import { inSector, lateralExtentMm, type ImagePlane } from './beam';
import type { ProbeSpec } from './probe';

export interface ImageFrame {
  width: number; height: number; data: Uint8ClampedArray; // grayscale
  fidelity: 'real' | 'derived' | 'synthetic' | 'hybrid';
  lateralExtentMm: number; depthMm: number;
  mmPerPixel: number;                                      // identical in x and y (square pixels): what calipers need
  coverage: number;                                        // fraction of the fan that contains tissue
}
import type { Pt } from './measure';
/** Pixel centre -> image mm [u, d]. Uses the same mapping as `render`, so calipers are calibrated by construction. */
export const pixelToImageMm = (f: ImageFrame, px: number, py: number): Pt =>
  [((px + 0.5) / f.width) * f.lateralExtentMm - f.lateralExtentMm / 2, ((py + 0.5) / f.height) * f.depthMm];
/** Inverse of pixelToImageMm (fractional pixel coordinates, pixel centres at +0.5 removed). */
export const imageMmToPixel = (f: ImageFrame, p: Pt): Pt =>
  [((p[0] + f.lateralExtentMm / 2) / f.lateralExtentMm) * f.width - 0.5, (p[1] / f.depthMm) * f.height - 0.5];

/** The seam where Stage B/C (real or derived images) will later plug in without touching scoring or UI. */
export interface ImageSource {
  fidelity: ImageFrame['fidelity'];
  /** `size` is the image HEIGHT in pixels; width follows the field of view so pixels are square. */
  render(plane: ImagePlane, probe: ProbeSpec, s: MachineSettings, size?: number): ImageFrame;
}

/** Deterministic hash noise in [0,1) keyed to a tissue position, so speckle stays attached to the tissue as the probe moves. */
function speckle(p: Vec3, q: number): number {
  const x = Math.floor(p[0] / q), y = Math.floor(p[1] / q), z = Math.floor(p[2] / q);
  let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

export class SyntheticPhantomSource implements ImageSource {
  fidelity = 'synthetic' as const;
  constructor(private anatomy: Anatomy) {}

  render(plane: ImagePlane, probe: ProbeSpec, s: MachineSettings, size = 192): ImageFrame {
    const depth = Math.min(s.depthMm, probe.maxDepthMm), extent = lateralExtentMm(probe, depth);
    const H = size, W = Math.max(1, Math.round((size * extent) / depth));
    const data = new Uint8ClampedArray(W * H);
    const gainF = 0.5 + s.gain / 100;
    const f0 = s.frequencyMHz, grain = 4.2 / f0, atten = 0.00114 * f0; // grain (mm) shrinks, attenuation (1/mm) grows with frequency
    let fan = 0, tissue = 0;
    for (let py = 0; py < H; py++) {
      const d = ((py + 0.5) / H) * depth;
      for (let px = 0; px < W; px++) {
        const u = ((px + 0.5) / W) * extent - extent / 2;
        if (!inSector(probe, u, d, depth)) continue;
        fan++;
        const P = add(add(plane.origin, scale(plane.right, u)), scale(plane.beam, d));
        if (!insideBody(this.anatomy, P)) continue;
        tissue++;
        const n = speckle(P, grain);
        const f = ellipsoidF(this.anatomy.organ, P);
        let v = 70 + 40 * n;                                         // background parenchyma
        if (f < 1) v = 25 + 25 * n;                                  // hypoechoic interior
        if (Math.abs(Math.sqrt(f) - 1) < 0.06) v += 120;             // bright wall
        if (ellipsoidF(this.anatomy.sinus, P) < 1) v = 170 + 60 * n; // central echo complex
        data[py * W + px] = Math.min(255, v * Math.exp(-atten * d) * gainF);
      }
    }
    return { width: W, height: H, data, fidelity: this.fidelity, lateralExtentMm: extent, depthMm: depth, mmPerPixel: depth / H, coverage: fan ? tissue / fan : 0 };
  }
}
