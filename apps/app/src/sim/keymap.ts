import type { Command } from '@usim/sim-core';

export interface KeyAction { cmd: Command; amount: number }

/**
 * Keyboard map (active only while the workspace has focus, so typing elsewhere never moves the probe).
 *  Arrows slide · Q/E rotate · W/S tilt (fan) · A/D rock · [ ] pressure · Shift = fine steps.
 */
export function keyToAction(key: string, shift: boolean): KeyAction | null {
  const f = shift ? 0.2 : 1;
  switch (key) {
    case 'ArrowRight': return { cmd: 'slideX', amount: 5 * f };
    case 'ArrowLeft': return { cmd: 'slideX', amount: -5 * f };
    case 'ArrowDown': return { cmd: 'slideZ', amount: 5 * f };
    case 'ArrowUp': return { cmd: 'slideZ', amount: -5 * f };
    case 'e': case 'E': return { cmd: 'rotate', amount: 5 * f };
    case 'q': case 'Q': return { cmd: 'rotate', amount: -5 * f };
    case 'w': case 'W': return { cmd: 'tilt', amount: 2 * f };
    case 's': case 'S': return { cmd: 'tilt', amount: -2 * f };
    case 'd': case 'D': return { cmd: 'rock', amount: 2 * f };
    case 'a': case 'A': return { cmd: 'rock', amount: -2 * f };
    case ']': return { cmd: 'pressure', amount: 0.1 * f };
    case '[': return { cmd: 'pressure', amount: -0.1 * f };
    default: return null;
  }
}

/** Pointer mapping, kept separate from the keyboard so the two input modes never fight over the same gesture. */
export type DragMode = 'slide' | 'rotate' | 'orbit';
export function dragModeFor(button: number, shift: boolean): DragMode | null {
  if (button === 2) return 'orbit';           // right button: camera only
  if (button === 0) return shift ? 'rotate' : 'slide'; // left: probe (shift = rotate/tilt)
  return null;
}
