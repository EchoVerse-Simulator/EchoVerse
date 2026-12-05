import type { Vec3 } from './math';
import { toImageCoords, inSector, type ImagePlane } from './beam';
import type { ProbeSpec } from './probe';

export interface Ellipsoid { center: Vec3; semi: Vec3 }
export interface Anatomy {
  skinY: number; bodyHalfX: number; bodyHalfZ: number;
  organ: Ellipsoid; sinus: Ellipsoid; landmarks: { id: string; p: Vec3 }[];
}

/** SYNTHETIC phantom. Long axis along x (2*50 = 100 mm). Not anatomy. */
export const DEMO_PHANTOM: Anatomy = {
  skinY: 60, bodyHalfX: 150, bodyHalfZ: 100,
  organ: { center: [0, 0, 0], semi: [50, 20, 20] },
  sinus: { center: [0, 0, 0], semi: [30, 8, 8] },
  landmarks: [{ id: 'upper-pole', p: [50, 0, 0] }, { id: 'lower-pole', p: [-50, 0, 0] }, { id: 'central-sinus', p: [0, 0, 0] }],
};

export interface MachineSettings { depthMm: number; gain: number; frequencyMHz: number } // gain 0..100
export const DEFAULT_SETTINGS: MachineSettings = { depthMm: 120, gain: 50, frequencyMHz: 3.5 };

export const ellipsoidF = (e: Ellipsoid, p: Vec3) =>
  ((p[0] - e.center[0]) / e.semi[0]) ** 2 + ((p[1] - e.center[1]) / e.semi[1]) ** 2 + ((p[2] - e.center[2]) / e.semi[2]) ** 2;
export const insideBody = (a: Anatomy, p: Vec3) => p[1] <= a.skinY && Math.abs(p[0]) <= a.bodyHalfX && Math.abs(p[2]) <= a.bodyHalfZ;

/** Landmarks lying within the slice thickness AND inside the displayed fan. */
export function visibleLandmarks(plane: ImagePlane, probe: ProbeSpec, a: Anatomy, s: MachineSettings): string[] {
  return a.landmarks.filter(l => {
    const { u, d, w } = toImageCoords(plane, l.p);
    return Math.abs(w) <= probe.sliceHalfThicknessMm && inSector(probe, u, d, s.depthMm);
  }).map(l => l.id);
}
