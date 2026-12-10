import 'fake-indexeddb/auto';                    // an in-memory IndexedDB, so the real storage code runs in tests
import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

// jsdom has no PointerEvent; the caliper layer and probe dragging use pointer events, so provide a faithful stand-in.
if (!('PointerEvent' in window)) {
  class PointerEventPolyfill extends MouseEvent { pointerId: number; pointerType: string; constructor(type: string, init: PointerEventInit = {}) { super(type, init); this.pointerId = init.pointerId ?? 1; this.pointerType = init.pointerType ?? 'mouse'; } }
  (window as unknown as { PointerEvent: unknown }).PointerEvent = PointerEventPolyfill;
}
// jsdom's Blob has no text() (every real browser, Electron and Android WebView do); progress loading reads files with it.
if (typeof Blob.prototype.text !== 'function') {
  Blob.prototype.text = function (this: Blob) { return new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = () => rej(r.error); r.readAsText(this); }); };
}
// jsdom has no canvas; make that explicit and quiet. Components must cope with a null 2D context.
HTMLCanvasElement.prototype.getContext = (() => null) as never;
// Vitest globals are off, so Testing Library cannot auto-clean; do it explicitly so tests never see each other's DOM.
afterEach(() => cleanup());
