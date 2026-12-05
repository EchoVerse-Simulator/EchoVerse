import { DEMO_PHANTOM, type Anatomy } from '@usim/sim-core';

/** The simulated body behind each case. Real cases will register their own anatomy here. */
const ANATOMIES: Record<string, Anatomy> = { 'demo-001-phantom-renal-long-axis': DEMO_PHANTOM };
export function anatomyFor(caseId: string): Anatomy {
  const a = ANATOMIES[caseId]; if (!a) throw new Error(`no anatomy is registered for case ${caseId}`); return a;
}
