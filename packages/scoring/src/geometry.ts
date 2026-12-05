import type { ViewPlane } from '@usim/case-schema';
type V = [number, number, number];
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const len = (a: V) => Math.sqrt(dot(a, a));
const scale = (a: V, s: number): V => [a[0] * s, a[1] * s, a[2] * s];
const norm = (a: V): V => { const l = len(a); if (l === 0) throw new Error('zero-length vector'); return scale(a, 1 / l); };
const deg = (r: number) => (r * 180) / Math.PI;
const clamp = (x: number) => Math.max(-1, Math.min(1, x));

/** Projects v into the plane with unit normal n. */
const project = (v: V, n: V): V => sub(v, scale(n, dot(v, n)));

export interface PlaneError { centreDistMm: number; normalAngleDeg: number; inPlaneRotationDeg: number; mirrored: boolean }

/**
 * Compares an acquired plane to a target plane.
 * Normal ANGLE is sign-insensitive (the same physical plane), but the signed normals are also compared:
 * opposite signs mean the image is mirrored left-right, reported as `mirrored`. Upside-down is caught by in-plane rotation.
 */
export function planeError(acq: ViewPlane, target: ViewPlane): PlaneError {
  const na = norm(acq.normal as V), nt = norm(target.normal as V);
  const normalAngleDeg = deg(Math.acos(clamp(Math.abs(dot(na, nt)))));
  // Distance of the acquired centre from the target plane plus lateral offset.
  const centreDistMm = len(sub(acq.centreMm as V, target.centreMm as V));
  // Compare "up" directions after projecting both onto the target plane.
  const upA = norm(project(acq.inPlaneUp as V, nt));
  const upT = norm(project(target.inPlaneUp as V, nt));
  const inPlaneRotationDeg = deg(Math.acos(clamp(dot(upA, upT))));
  // Opposite signed normals with a (roughly) matching 'up' means the image is mirrored left-right (marker on the wrong side).
  const mirrored = dot(na, nt) < 0;
  return { centreDistMm, normalAngleDeg, inPlaneRotationDeg, mirrored };
}
