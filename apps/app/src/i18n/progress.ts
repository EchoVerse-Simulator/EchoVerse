/** Text for the attempt and progress features (its own module, like credits.ts). */
export const enProgress = {
  'debrief.detailUnavailable': 'This version of the app cannot rebuild the detailed feedback for this older attempt. Your saved scores are shown unchanged.',
  'history.resume': 'Continue this attempt',
  'history.cannotResume': 'This unfinished attempt was made with a different version of the app and cannot be continued.',
} as const;
export type ProgressKey = keyof typeof enProgress;
export const arProgress: Record<ProgressKey, string> = {
  'debrief.detailUnavailable': 'لا يستطيع هذا الإصدار من التطبيق إعادة بناء الملاحظات التفصيلية لهذه المحاولة القديمة. تُعرض درجاتك المحفوظة دون تغيير.',
  'history.resume': 'متابعة هذه المحاولة',
  'history.cannotResume': 'أُنشئت هذه المحاولة غير المكتملة بإصدار مختلف من التطبيق، ولا يمكن متابعتها.',
};
