/**
 * A release build must carry the real controller name, privacy contact and registration address, or the privacy notice would show
 * placeholders to real users. Development and test builds are not checked.
 */
export function releaseConfigErrors(env: Record<string, string | undefined>, mode: string): string[] {
  if (mode !== 'production') return [];
  const errs: string[] = [];
  const url = env.VITE_REGISTRATION_URL?.trim();
  if (!url) errs.push('VITE_REGISTRATION_URL is not set (the https address of your registration service).');
  else { try { if (new URL(url).protocol !== 'https:') errs.push('VITE_REGISTRATION_URL must start with https://'); } catch { errs.push('VITE_REGISTRATION_URL is not a valid web address.'); } }
  if ((env.VITE_CONTROLLER_NAME ?? '').trim().length < 2) errs.push('VITE_CONTROLLER_NAME is not set (the name of the person or body responsible for the data).');
  const contact = (env.VITE_PRIVACY_CONTACT ?? '').trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact) && !/^https:\/\/\S+$/.test(contact)) errs.push('VITE_PRIVACY_CONTACT must be an email address or an https:// link where people can reach you about their data.');
  return errs;
}
