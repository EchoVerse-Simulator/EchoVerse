/**
 * The one-time notice shown on first launch. It is informational only: no gate, no checkbox, one button.
 * Raise the version whenever the wording changes in a way people should see again; the notice is then shown once more.
 */
export const FIRST_LAUNCH_NOTICE_VERSION = 1;
export const NOTICE_SETTING = 'firstLaunchNoticeVersion';

/** True when the notice has never been dismissed, or was dismissed at an older version than the current one. */
export function noticeIsDue(stored: string | null, current: number = FIRST_LAUNCH_NOTICE_VERSION): boolean {
  if (stored === null) return true;
  const n = Number(stored);
  return !Number.isInteger(n) || n < current;
}
