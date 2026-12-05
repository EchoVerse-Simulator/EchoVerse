import { clamp, qAxisAngle, qMul, qNormalize, rad, type Quat, type Vec3 } from './math';

export interface Pose6DOF { position: Vec3; orientation: Quat; pressure: number } // mm, unit quaternion, 0..1

/**
 * Probe local frame: x = lateral (image left-right), y = beam direction (into tissue), z = elevation (image-plane normal).
 * Image "up" is -y (toward the probe face). Right-handed.
 */
export interface ProbeSpec {
  id: string; label: string; array: 'linear' | 'curvilinear' | 'phased' | 'endocavitary';
  footprintMm: number; convexRadiusMm: number; sectorHalfAngleDeg: number; maxDepthMm: number;
  sliceHalfThicknessMm: number;
  /** Must equal REFERENCE_DEPTH_MM for every probe: the grading convention for ViewPlane.centreMm. Independent of the depth setting. */
  referenceDepthMm: number;
  freqRangeMHz: [number, number]; markerSide: 'left' | 'right';
}
/** Grading convention: an acquired plane's centre is this far along the beam from the probe face, for every probe. */
export const REFERENCE_DEPTH_MM = 60;

/** PLACEHOLDER geometry for the demo; not modelled on any manufacturer's transducer. */
export const CURVILINEAR_PLACEHOLDER: ProbeSpec = {
  id: 'curvilinear', label: 'Curvilinear (placeholder geometry)', array: 'curvilinear',
  footprintMm: 60, convexRadiusMm: 60, sectorHalfAngleDeg: 35, maxDepthMm: 200, sliceHalfThicknessMm: 3,
  referenceDepthMm: REFERENCE_DEPTH_MM, freqRangeMHz: [2, 5], markerSide: 'left',
};
/** PLACEHOLDER linear array: narrow rectangular field, shallow, high frequency. */
export const LINEAR_PLACEHOLDER: ProbeSpec = {
  id: 'linear', label: 'Linear (placeholder geometry)', array: 'linear',
  footprintMm: 40, convexRadiusMm: 0, sectorHalfAngleDeg: 0, maxDepthMm: 80, sliceHalfThicknessMm: 3,
  referenceDepthMm: REFERENCE_DEPTH_MM, freqRangeMHz: [5, 12], markerSide: 'left',
};
export const PROBES: Record<string, ProbeSpec> = { curvilinear: CURVILINEAR_PLACEHOLDER, linear: LINEAR_PLACEHOLDER };

/** Sonographic motions as an explicit, clamp-able state (Euler-like state keeps limits simple and deterministic). */
export interface ProbeState {
  xMm: number; zMm: number;      // slide on the skin
  rotateDeg: number;             // spin about the vertical (beam) axis
  tiltDeg: number;               // fan: about the lateral axis (changes plane normal)
  rockDeg: number;               // rock: about the elevation axis (swings beam within the plane)
  pressure: number;              // 0..1 compression
}
export const INITIAL_PROBE_STATE: ProbeState = { xMm: 0, zMm: 0, rotateDeg: 0, tiltDeg: 0, rockDeg: 0, pressure: 0.3 };

export const LIMITS = { xMm: [-140, 140], zMm: [-90, 90], tiltDeg: [-45, 45], rockDeg: [-45, 45], pressure: [0, 1], maxCompressionMm: 8 } as const;

export type Command = 'slideX' | 'slideZ' | 'rotate' | 'tilt' | 'rock' | 'pressure';

const wrap180 = (d: number) => ((((d + 180) % 360) + 360) % 360) - 180;

/** Returns a new, clamped state. Pure. */
export function applyCommand(s: ProbeState, cmd: Command, amount: number): ProbeState {
  switch (cmd) {
    case 'slideX': return { ...s, xMm: clamp(s.xMm + amount, ...LIMITS.xMm) };
    case 'slideZ': return { ...s, zMm: clamp(s.zMm + amount, ...LIMITS.zMm) };
    case 'rotate': return { ...s, rotateDeg: wrap180(s.rotateDeg + amount) };
    case 'tilt': return { ...s, tiltDeg: clamp(s.tiltDeg + amount, ...LIMITS.tiltDeg) };
    case 'rock': return { ...s, rockDeg: clamp(s.rockDeg + amount, ...LIMITS.rockDeg) };
    case 'pressure': return { ...s, pressure: clamp(s.pressure + amount, ...LIMITS.pressure) };
  }
}

// Upright probe: beam = world -y, lateral = world +x, elevation = world -z (a 180° turn about x keeps the frame right-handed).
const Q_UPRIGHT = qAxisAngle([1, 0, 0], Math.PI);

export function poseFromState(s: ProbeState, skinY: number): Pose6DOF {
  let q = qMul(qAxisAngle([0, 1, 0], rad(s.rotateDeg)), Q_UPRIGHT);
  q = qMul(q, qAxisAngle([1, 0, 0], rad(s.tiltDeg)));
  q = qMul(q, qAxisAngle([0, 0, 1], rad(s.rockDeg)));
  return { position: [s.xMm, skinY - s.pressure * LIMITS.maxCompressionMm, s.zMm], orientation: qNormalize(q), pressure: s.pressure };
}
