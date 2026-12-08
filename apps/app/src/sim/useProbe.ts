import { useCallback, useReducer } from 'react';
import { applyCommand, INITIAL_PROBE_STATE, type Command, type ProbeState } from '@usim/sim-core';

type Action = { type: 'cmd'; cmd: Command; amount: number } | { type: 'reset' };
const reducer = (s: ProbeState, a: Action): ProbeState => (a.type === 'reset' ? INITIAL_PROBE_STATE : applyCommand(s, a.cmd, a.amount));

export function useProbe(initial: ProbeState = INITIAL_PROBE_STATE) {
  const [state, dispatch] = useReducer(reducer, initial);
  const command = useCallback((cmd: Command, amount: number) => dispatch({ type: 'cmd', cmd, amount }), []);
  const reset = useCallback(() => dispatch({ type: 'reset' }), []);
  return { state, command, reset };
}
