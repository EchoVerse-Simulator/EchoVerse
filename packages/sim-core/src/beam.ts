import type { ViewPlane } from '@usim/case-schema';
import { add, cross, dot, normalize, qRotate, rad, scale, sub, type Vec3 } from './math';
import { REFERENCE_DEPTH_MM, type Pose6DOF, type ProbeSpec } from './probe';

export interface ImagePlane {
  origin: Vec3;   // probe face centre
  right: Vec3;    // image lateral axis (u)
  beam: Vec3;     // image depth axis (d), into tissue
  normal: Vec3;   // elevation (plane normal)
  up: Vec3;       // image up = -beam
  centre: Vec3;   // origin + beam * referenceDepth  (the grading convention)
}

export function imagePlane(pose: Pose6DOF, probe: ProbeSpec): ImagePlane {
  const right = qRotate(pose.orientation, [1, 0, 0]);
  const beam = qRotate(pose.orientation, [0, 1, 0]);
  const normal = qRotate(pose.orientation, [0, 0, 1]);
  return { origin: pose.position, right, beam, normal, up: scale(beam, -1), centre: add(pose.position, scale(beam, probe.referenceDepthMm)) };
}

/** What the grader consumes. */
export const toViewPlane = (p: ImagePlane): ViewPlane => ({ centreMm: p.centre, normal: p.normal, inPlaneUp: p.up });

/** Image-plane coordinates (u lateral, d depth below face), both in mm. */
export function toImageCoords(p: ImagePlane, world: Vec3) {
  const rel = sub(world, p.origin);
  return { u: dot(rel, p.right), d: dot(rel, p.beam), w: dot(rel, p.normal) };
}

/** Curvilinear fan: virtual apex sits convexRadius behind the face. */
export function inSector(probe: ProbeSpec, u: number, d: number, depthMm: number): boolean {
  if (d < 0 || d > Math.min(depthMm, probe.maxDepthMm)) return false;
  if (probe.array === 'linear') return Math.abs(u) <= probe.footprintMm / 2;   // rectangular field
  const apexDist = d + probe.convexRadiusMm;
  if (Math.atan2(Math.abs(u), apexDist) > rad(probe.sectorHalfAngleDeg)) return false;
  return Math.hypot(u, apexDist) <= probe.convexRadiusMm + probe.maxDepthMm;
}
export const lateralExtentMm = (probe: ProbeSpec, depthMm: number) => probe.array === 'linear' ? probe.footprintMm :
  2 * (probe.convexRadiusMm + depthMm) * Math.sin(rad(probe.sectorHalfAngleDeg));

/**
 * The inverse of `toViewPlane`: rebuilds the full image plane (probe face, lateral and beam axes) from a stored target view.
 * This is how a case's expert view can be shown without storing any image: render the phantom through this plane.
 */
export function planeFromViewPlane(vp: ViewPlane): ImagePlane {
  const normal = normalize(vp.normal as Vec3);
  const upIn = vp.inPlaneUp as Vec3, up = normalize(sub(upIn, scale(normal, dot(upIn, normal))));   // 'up' forced to lie in the plane
  const beam = scale(up, -1), right = cross(beam, normal), centre = vp.centreMm as Vec3;
  return { origin: sub(centre, scale(beam, REFERENCE_DEPTH_MM)), right, beam, normal, up, centre };
}
