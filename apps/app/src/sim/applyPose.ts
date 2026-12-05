import type * as THREE from 'three';
import type { Pose6DOF } from '@usim/sim-core';
/** Single place where sim-core poses become three.js transforms, so the 3D view and the image can never disagree. */
export function applyPose(obj: THREE.Object3D, pose: Pose6DOF) {
  obj.position.set(...pose.position); obj.quaternion.set(...pose.orientation); obj.updateMatrixWorld(true);
}
