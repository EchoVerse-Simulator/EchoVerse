import { Component, type ReactNode } from 'react';
import { useI18n, type Lang } from './i18n';

// The crash screen keeps its own text, deliberately separate from the translation tables: it must still work if those are what failed.
// Arabic wording is listed in ARABIC_STRINGS_FOR_REVIEW.md (section E).
const TEXT: Record<Lang, { title: string; body: string; reload: string; details: string }> = {
  en: { title: 'Something went wrong', body: 'This screen could not be displayed. Reload the app to continue. If it keeps happening, keep a screenshot of the technical details below.', reload: 'Reload', details: 'Technical details' },
  ar: { title: 'حدث خطأ ما', body: 'تعذّر عرض هذه الشاشة. أعد تحميل التطبيق للمتابعة. وإذا تكرّر ذلك، فاحتفظ بلقطة شاشة للتفاصيل التقنية أدناه.', reload: 'إعادة التحميل', details: 'التفاصيل التقنية' },
};

/** Shown instead of a blank screen if any screen throws while rendering. Everything stays on the device: nothing is logged or sent anywhere. */
function ErrorScreen({ error }: { error: Error }) {
  const { lang } = useI18n();
  const x = TEXT[lang] ?? TEXT.en;
  const stack = (error.stack ?? '').split('\n').slice(0, 6).join('\n');
  return (
    <main className="card" role="alert">
      <h1>{x.title}</h1>
      <p>{x.body}</p>
      <p><button onClick={() => window.location.reload()}>{x.reload}</button></p>
      <details><summary>{x.details}</summary><pre dir="ltr" style={{ whiteSpace: 'pre-wrap' }}>{`${error.name}: ${error.message}\n${stack}`}</pre></details>
    </main>
  );
}

export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state: { error: Error | null } = { error: null };
  static getDerivedStateFromError(error: unknown) { return { error: error instanceof Error ? error : new Error(String(error)) }; }
  render() { return this.state.error ? <ErrorScreen error={this.state.error} /> : this.props.children; }
}
