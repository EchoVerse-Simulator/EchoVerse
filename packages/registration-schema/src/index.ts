import { z } from 'zod';

/**
 * The one record each installation sends, once, to the developer's statistics database.
 * Shared by the app (form validation) and the registration service (authoritative validation).
 */
export const CONSENT_VERSION = '2026-12-03-v1';   // must match the notice text shown in the app (a test enforces this). Bump whenever the notice wording changes.
/** Registrations are deleted automatically after this long (the server enforces it; the privacy notice states it). */
export const RETENTION_YEARS = 2;
export const MAX_RETENTION_DAYS = RETENTION_YEARS * 365;
export const PLATFORMS = ['windows', 'android'] as const;
export type Platform = (typeof PLATFORMS)[number];

/** Normalise like a person would expect: Unicode NFC, inner whitespace collapsed, ends trimmed. */
export const clean = (s: string) => s.normalize('NFC').replace(/\s+/g, ' ').trim();

// Any language and script are allowed: letters, combining marks, digits, spaces and a little punctuation. No control or invisible characters, no markup characters.
const NAME_CHARS = /^[\p{L}\p{M}\p{N} .,'’()\-]+$/u;
const ORG_CHARS = /^[\p{L}\p{M}\p{N} .,'’()\-&/:]+$/u;
const NUMBER_CHARS = /^[\p{L}\p{N}][\p{L}\p{N}\-_/.]*$/u;
const HAS_LETTER = /\p{L}/u;

export type FieldErrorCode = 'required' | 'tooShort' | 'tooLong' | 'badChars' | 'noLetter';
const text = (min: number, max: number, chars: RegExp, needsLetter: boolean) =>
  z.string({ required_error: 'required', invalid_type_error: 'required' }).transform(clean).pipe(
    z.string().min(1, 'required').min(min, 'tooShort').max(max, 'tooLong')
      .regex(chars, 'badChars')
      .refine(v => !needsLetter || HAS_LETTER.test(v), 'noLetter'));

export const FullName = text(2, 120, NAME_CHARS, true);
export const UniversityName = text(2, 160, ORG_CHARS, true);
export const UniversityNumber = text(1, 40, NUMBER_CHARS, false);
export const LIMITS = { fullName: 120, universityName: 160, universityNumber: 40 } as const;

export const RegistrationRequest = z.object({
  installId: z.string().uuid(),
  fullName: FullName,
  universityName: UniversityName,
  universityNumber: UniversityNumber,
  consentAccepted: z.literal(true, { errorMap: () => ({ message: 'consentRequired' }) }),
  consentVersion: z.string().regex(/^\d{4}-\d{2}-\d{2}-v\d+$/).max(20),
  platform: z.enum(PLATFORMS),
  appVersion: z.string().regex(/^\d+\.\d+\.\d+(-[0-9A-Za-z.]+)?$/).max(32),
}).strict();
export type RegistrationRequest = z.infer<typeof RegistrationRequest>;
export type RegistrationInput = z.input<typeof RegistrationRequest>;

export const RegistrationResponse = z.object({ registrationId: z.string().uuid() }).strict();
export type RegistrationResponse = z.infer<typeof RegistrationResponse>;

export type FormField = 'fullName' | 'universityName' | 'universityNumber' | 'consent';
export interface FormInput { fullName: string; universityName: string; universityNumber: string; consentAccepted: boolean }
export type FormErrorCode = FieldErrorCode | 'consentRequired';
export type FormResult = { ok: true; value: { fullName: string; universityName: string; universityNumber: string } } | { ok: false; errors: Partial<Record<FormField, FormErrorCode>> };

/** What the registration form checks before anything is sent. One error CODE per field; the interface turns codes into plain words in the user's language. */
export function validateForm(i: FormInput): FormResult {
  const errors: Partial<Record<FormField, FormErrorCode>> = {};
  const check = (field: Exclude<FormField, 'consent'>, schema: z.ZodTypeAny, v: string) => { const r = schema.safeParse(v); if (!r.success) errors[field] = r.error.issues[0]!.message as FieldErrorCode; return r.success ? (r.data as string) : ''; };
  const fullName = check('fullName', FullName, i.fullName), universityName = check('universityName', UniversityName, i.universityName), universityNumber = check('universityNumber', UniversityNumber, i.universityNumber);
  if (!i.consentAccepted) errors.consent = 'consentRequired';
  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, value: { fullName, universityName, universityNumber } };
}
