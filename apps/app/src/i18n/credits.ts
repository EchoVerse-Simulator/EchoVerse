// Strings for the credits screen and its Settings entry. Kept in their own module and merged into the tables in ./index.tsx.
// Arabic wording is listed in ARABIC_STRINGS_FOR_REVIEW.md (section F).
export const enCredits = {
  'settings.credits': 'Credits and licences',
  'settings.creditsOpen': 'Open credits and licences',
  'credits.title': 'Credits and licences',
  'credits.intro': 'EchoVerse is free, open-source software made by EchoVerse contributors.',
  'credits.project.label': 'Source code',
  'credits.project.text': 'The source code is licensed under the Apache License 2.0.',
  'credits.content.label': 'Teaching content',
  'credits.content.text': 'Teaching content written by the project is licensed under CC BY 4.0 unless its own notice says otherwise.',
  'credits.assets.label': 'Third-party images, models and data',
  'credits.assets.none': 'This version includes no third-party images, 3D models, ultrasound clips or clinical content. The demo case and its images are synthetic and were made for this project.',
  'credits.assets.creator': 'Creator: {value}',
  'credits.assets.source': 'Source: {value}',
  'credits.assets.licence': 'Licence: {value}',
  'credits.assets.usedIn': 'Used in: {value}',
  'credits.assets.changes': 'Changes made: {value}',
  'credits.software.label': 'Open-source software',
  'credits.software.text': 'EchoVerse is built with these open-source components. Each is used under its own licence.',
  'credits.software.showLicence': 'Show licence text',
} as const;
export type CreditsKey = keyof typeof enCredits;

export const arCredits: Record<CreditsKey, string> = {
  'settings.credits': 'الإسناد والتراخيص',
  'settings.creditsOpen': 'افتح شاشة الإسناد والتراخيص',
  'credits.title': 'الإسناد والتراخيص',
  'credits.intro': 'EchoVerse برنامج مجاني ومفتوح المصدر، من إعداد مساهمي EchoVerse.',
  'credits.project.label': 'الشيفرة المصدرية',
  'credits.project.text': 'تُرخَّص الشيفرة المصدرية بموجب رخصة Apache 2.0.',
  'credits.content.label': 'المحتوى التعليمي',
  'credits.content.text': 'يُرخَّص المحتوى التعليمي الذي أعدّه المشروع بموجب CC BY 4.0، ما لم يذكر إشعاره الخاص غير ذلك.',
  'credits.assets.label': 'صور ونماذج وبيانات من جهات خارجية',
  'credits.assets.none': 'لا يتضمّن هذا الإصدار أي صور أو نماذج ثلاثية الأبعاد أو مقاطع موجات فوق صوتية أو محتوى سريري من جهات خارجية. الحالة التجريبية وصورها اصطناعية، أُعدّت لهذا المشروع.',
  'credits.assets.creator': 'المُنشئ: {value}',
  'credits.assets.source': 'المصدر: {value}',
  'credits.assets.licence': 'الترخيص: {value}',
  'credits.assets.usedIn': 'يُستخدم في: {value}',
  'credits.assets.changes': 'التعديلات: {value}',
  'credits.software.label': 'البرمجيات مفتوحة المصدر',
  'credits.software.text': 'بُني EchoVerse باستخدام المكوّنات التالية مفتوحة المصدر، وكلٌّ منها مستخدم بموجب ترخيصه الخاص.',
  'credits.software.showLicence': 'عرض نص الترخيص',
};
