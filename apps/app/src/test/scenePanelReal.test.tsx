import { describe, it, expect, vi, beforeAll, beforeEach } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import { INITIAL_PROBE_STATE, CURVILINEAR_PLACEHOLDER } from '@usim/sim-core';

// The other tests replace ScenePanel with a dummy, so the real scene-building code (everything in ScenePanel's effect) never ran in any test.
// A bug there (assigning three.js's read-only `position`) threw on first display and left a blank screen on Android and Windows.
// Here the REAL ScenePanel and the REAL three.js scene graph run; only the GPU renderer is faked (jsdom has no WebGL).
const gpu = vi.hoisted(() => ({ frames: 0, fail: false }));
vi.mock('three', async orig => {
  const m = await orig<typeof import('three')>();
  class FakeRenderer {
    domElement = document.createElement('canvas');
    constructor() { if (gpu.fail) throw new Error('WebGL is not available'); }
    setPixelRatio() {} setSize() {} dispose() {}
    render() { gpu.frames++; }
  }
  return { ...m, WebGLRenderer: FakeRenderer };
});
import ScenePanel from '../sim/ScenePanel';

beforeAll(() => { vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} }); });
beforeEach(() => { cleanup(); gpu.frames = 0; gpu.fail = false; });

const props = { probe: INITIAL_PROBE_STATE, spec: null, depthMm: 120, onCommand: () => {} };

describe('ScenePanel with the real scene graph (only the GPU renderer is faked)', () => {
  it('builds the scene without throwing, attaches a canvas and draws a frame', () => {
    const { container } = render(<ScenePanel {...props} lowPerformance={false} />);
    expect(container.querySelector('canvas')).not.toBeNull();
    expect(container.querySelector('.fallback')).toBeNull();
    expect(gpu.frames).toBeGreaterThan(0);
  });
  it('also builds in low-performance mode (single render, no animation loop)', () => {
    const { container } = render(<ScenePanel {...props} lowPerformance />);
    expect(container.querySelector('canvas')).not.toBeNull();
    expect(gpu.frames).toBe(1);
  });
  it('accepts a selected probe and a different depth without throwing', () => {
    const { rerender, container } = render(<ScenePanel {...props} lowPerformance={false} />);
    rerender(<ScenePanel {...props} spec={CURVILINEAR_PLACEHOLDER} depthMm={80} probe={{ ...INITIAL_PROBE_STATE, xMm: 20, rotateDeg: 15 }} lowPerformance={false} />);
    expect(container.querySelector('canvas')).not.toBeNull();
  });
  it('unmounts cleanly', () => {
    const { unmount } = render(<ScenePanel {...props} lowPerformance={false} />);
    expect(() => unmount()).not.toThrow();
  });
  it('shows the fallback message (not a blank screen) when WebGL cannot be created', () => {
    gpu.fail = true;
    const { container } = render(<ScenePanel {...props} lowPerformance={false} />);
    expect(container.querySelector('.fallback')).not.toBeNull();
    expect(container.querySelector('canvas')).toBeNull();
  });
});
