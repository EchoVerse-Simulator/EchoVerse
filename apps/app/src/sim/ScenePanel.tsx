import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { CURVILINEAR_PLACEHOLDER, DEMO_PHANTOM, poseFromState, rad, type Command, type ProbeSpec, type ProbeState } from '@usim/sim-core';
import { useI18n } from '../i18n';
import { dragModeFor, type DragMode } from './keymap';
import { applyPose } from './applyPose';

/** Fan outline in probe-local coordinates (x = lateral, y = beam depth), so it rides with the probe. */
export function fanGeometry(P: ProbeSpec, depth: number) {
  const d = Math.min(depth, P.maxDepthMm);
  if (P.array === 'linear') { const r = new THREE.Shape(); r.moveTo(-P.footprintMm / 2, 0); r.lineTo(P.footprintMm / 2, 0); r.lineTo(P.footprintMm / 2, d); r.lineTo(-P.footprintMm / 2, d); return new THREE.ShapeGeometry(r); }
  const s = new THREE.Shape(), a0 = rad(P.sectorHalfAngleDeg), N = 24;
  const pt = (r: number, a: number): [number, number] => [r * Math.sin(a), r * Math.cos(a) - P.convexRadiusMm];
  s.moveTo(...pt(P.convexRadiusMm, -a0));
  for (let i = 0; i <= N; i++) s.lineTo(...pt(P.convexRadiusMm, -a0 + (2 * a0 * i) / N));
  for (let i = N; i >= 0; i--) s.lineTo(...pt(P.convexRadiusMm + d, -a0 + (2 * a0 * i) / N));
  return new THREE.ShapeGeometry(s);
}

export default function ScenePanel({ probe, spec, depthMm, onCommand, lowPerformance }: { probe: ProbeState; spec: ProbeSpec | null; depthMm: number; onCommand: (c: Command, a: number) => void; lowPerformance: boolean }) {
  const { t } = useI18n();
  const P = spec ?? CURVILINEAR_PLACEHOLDER;
  const parts = useRef<{ body: THREE.Mesh; marker: THREE.Mesh; fan: THREE.Mesh } | null>(null);
  const mount = useRef<HTMLDivElement>(null);
  const probeGroup = useRef<THREE.Group | null>(null);
  const cmd = useRef(onCommand); cmd.current = onCommand;
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    const el = mount.current!; let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: !lowPerformance }); } catch { setUnavailable(true); return; }
    renderer.setPixelRatio(lowPerformance ? 1 : Math.min(window.devicePixelRatio, 2));
    const w = el.clientWidth || 480, h = el.clientHeight || 360; renderer.setSize(w, h); el.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, w / h, 1, 5000);
    const cam = { az: 0.6, el: 0.55, r: 420 }, target = new THREE.Vector3(0, 40, 0);
    const place = () => { camera.position.set(target.x + cam.r * Math.sin(cam.az) * Math.cos(cam.el), target.y + cam.r * Math.sin(cam.el), target.z + cam.r * Math.cos(cam.az) * Math.cos(cam.el)); camera.lookAt(target); };
    place();

    scene.add(new THREE.AmbientLight(0xffffff, 0.8)); const sun = new THREE.DirectionalLight(0xffffff, 1.2); sun.position.set(200, 400, 200); scene.add(sun);
    const A = DEMO_PHANTOM;   // placeholder body slab; internal anatomy is intentionally not drawn
    const body = new THREE.Mesh(new THREE.BoxGeometry(A.bodyHalfX * 2, 120, A.bodyHalfZ * 2), new THREE.MeshStandardMaterial({ color: 0xd9b59a }));
    body.position.set(0, A.skinY - 60, 0); scene.add(body);
    const grid = new THREE.GridHelper(600, 12, 0x888888, 0xcccccc); grid.position.set(0, A.skinY - 120, 0); scene.add(grid);   // three.js: position is read-only, so it is set with .set(), never assigned

    const g = new THREE.Group(); probeGroup.current = g;
    const bodyMesh = new THREE.Mesh(new THREE.BoxGeometry(P.footprintMm, 80, 25), new THREE.MeshStandardMaterial({ color: 0x334155 })); bodyMesh.position.y = -40; g.add(bodyMesh);
    const marker = new THREE.Mesh(new THREE.SphereGeometry(4), new THREE.MeshStandardMaterial({ color: 0xf59e0b })); marker.position.set(P.markerSide === 'left' ? -P.footprintMm / 2 : P.footprintMm / 2, -6, 13); g.add(marker);
    const fan = new THREE.Mesh(fanGeometry(CURVILINEAR_PLACEHOLDER, 120), new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false })); g.add(fan);
    scene.add(g); parts.current = { body: bodyMesh, marker, fan }; fan.visible = false;

    let raf = 0; const loop = () => { renderer.render(scene, camera); raf = requestAnimationFrame(loop); };
    if (!lowPerformance) loop(); else { renderer.render(scene, camera); }
    const rerender = () => { if (lowPerformance) renderer.render(scene, camera); };

    // --- pointer input: left = probe (shift = rotate/tilt), right = camera orbit; wheel = zoom ---
    let mode: DragMode | null = null, lx = 0, ly = 0;
    const cv = renderer.domElement; cv.style.touchAction = 'none';
    const down = (e: PointerEvent) => { mode = dragModeFor(e.button, e.shiftKey); if (mode) { lx = e.clientX; ly = e.clientY; cv.setPointerCapture(e.pointerId); } };
    const move = (e: PointerEvent) => {
      if (!mode) return; const dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY;
      if (mode === 'orbit') { cam.az -= dx * 0.008; cam.el = Math.max(0.1, Math.min(1.5, cam.el + dy * 0.006)); place(); rerender(); }
      else if (mode === 'slide') {
        const k = cam.r / 600, rx = Math.cos(cam.az), rz = -Math.sin(cam.az), fx = Math.sin(cam.az), fz = Math.cos(cam.az);
        cmd.current('slideX', (rx * dx + fx * dy) * k); cmd.current('slideZ', (rz * dx + fz * dy) * k);
      } else { cmd.current('rotate', dx * 0.5); cmd.current('tilt', -dy * 0.3); }
    };
    const up = () => { mode = null; };
    const wheel = (e: WheelEvent) => { e.preventDefault(); cam.r = Math.max(150, Math.min(900, cam.r * (1 + Math.sign(e.deltaY) * 0.08))); place(); rerender(); };
    const ctx = (e: Event) => e.preventDefault();
    cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', wheel, { passive: false }); cv.addEventListener('contextmenu', ctx);

    const ro = new ResizeObserver(() => { const W = el.clientWidth, H = el.clientHeight; if (W && H) { renderer.setSize(W, H); camera.aspect = W / H; camera.updateProjectionMatrix(); rerender(); } }); ro.observe(el);
    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); cv.removeEventListener('pointerdown', down); cv.removeEventListener('pointermove', move);
      cv.removeEventListener('pointerup', up); cv.removeEventListener('pointercancel', up); cv.removeEventListener('wheel', wheel); cv.removeEventListener('contextmenu', ctx);
      scene.traverse(o => { const m = o as THREE.Mesh; m.geometry?.dispose?.(); (m.material as THREE.Material | undefined)?.dispose?.(); });
      renderer.dispose(); el.removeChild(renderer.domElement); probeGroup.current = null; parts.current = null;
    };
  }, [lowPerformance]);

  // Probe body, marker and fan follow the selected probe and depth (the fan is hidden until a probe is chosen).
  useEffect(() => {
    const p = parts.current; if (!p) return;
    p.body.geometry.dispose(); p.body.geometry = new THREE.BoxGeometry(P.footprintMm, 80, 25);
    p.marker.position.x = P.markerSide === 'left' ? -P.footprintMm / 2 : P.footprintMm / 2;
    p.fan.geometry.dispose(); p.fan.geometry = fanGeometry(P, depthMm); p.fan.visible = spec !== null;
  }, [P, spec, depthMm, lowPerformance]);

  useEffect(() => {
    const g = probeGroup.current; if (!g) return;
    const pose = poseFromState(probe, DEMO_PHANTOM.skinY);
    applyPose(g, pose);
  }, [probe, lowPerformance]);

  return unavailable
    ? <div className="scene fallback" role="status">{t('scene.unavailable')}</div>
    : <div className="scene" ref={mount} role="img" aria-label={t('scene.aria')} dir="ltr" />;
}
