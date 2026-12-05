/** Scoring explains itself with codes and parameters, never with sentences, so every interface language can word it properly. */
export type FeedbackCode =
  | 'view.revealed' | 'view.none' | 'view.mismatch' | 'view.mirrored' | 'probe.notRecommended' | 'preset.notRecommended'
  | 'meas.missing' | 'meas.wrongMethod' | 'meas.badUnit' | 'meas.needsCalipers' | 'meas.wrongPoints' | 'meas.endpointsOutside' | 'meas.outOfTolerance'
  | 'dx.disabled' | 'dx.wrong';
export interface Feedback { code: FeedbackCode; params?: Record<string, string | number> }
export const fb = (code: FeedbackCode, params?: Feedback['params']): Feedback => (params ? { code, params } : { code });

/** English wording (the default and the fallback). Placeholders look like {name}. */
export const FEEDBACK_EN: Record<FeedbackCode, string> = {
  'view.revealed': 'The target view was revealed; acquisition credit was reduced as disclosed.',
  'view.none': 'No view was acquired.',
  'view.mismatch': 'The acquired plane does not match an accepted view closely enough.',
  'view.mirrored': 'The image is mirrored: the probe marker orientation is reversed relative to convention.',
  'probe.notRecommended': 'The selected probe is not recommended for this study.',
  'preset.notRecommended': 'The selected preset is not recommended for this study.',
  'meas.missing': 'No measurement was submitted.',
  'meas.wrongMethod': 'Expected a {expected} measurement, but a {got} was used.',
  'meas.badUnit': 'Unit {got} is not compatible with {expected}.',
  'meas.needsCalipers': 'This task requires calipers to be placed on the image.',
  'meas.wrongPoints': 'Wrong number of caliper points.',
  'meas.endpointsOutside': 'Some caliper endpoints are outside the accepted landmark region.',
  'meas.outOfTolerance': 'Value is outside the full-credit tolerance (error {error} {unit}).',
  'dx.disabled': 'Diagnostic credit was disabled because the answer was revealed.',
  'dx.wrong': 'The most likely diagnosis does not match the expected answer.',
};
export function describeFeedback(f: Feedback, table: Record<string, string> = FEEDBACK_EN): string {
  return (table[f.code] ?? FEEDBACK_EN[f.code]).replace(/\{(\w+)\}/g, (_, k) => String(f.params?.[k] ?? ''));
}
