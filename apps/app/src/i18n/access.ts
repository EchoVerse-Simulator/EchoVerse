/** Text for the accessibility features (its own module, like credits.ts and progress.ts). The Arabic is listed in ARABIC_STRINGS_FOR_REVIEW.md, section I. */
export const enAccess = {
  'a11y.skip': 'Skip to main content',
  'a11y.nav': 'Main navigation',
} as const;
export type AccessKey = keyof typeof enAccess;

export const arAccess: Record<AccessKey, string> = {
  'a11y.skip': 'تخطَّ إلى المحتوى الرئيسي',
  'a11y.nav': 'التنقل الرئيسي',
};
