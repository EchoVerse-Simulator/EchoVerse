import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useState, type ReactNode } from 'react';
import { en, type MessageKey } from './en';
import { ar, type PluralBase } from './ar';
import { enCredits, arCredits, type CreditsKey } from './credits';
import { enProgress, arProgress, type ProgressKey } from './progress';
import { enAccess, arAccess, type AccessKey } from './access';

export type Lang = 'en' | 'ar';
export const LANGS: Lang[] = ['en', 'ar'];
export const DIR: Record<Lang, 'ltr' | 'rtl'> = { en: 'ltr', ar: 'rtl' };
/** Each language is named in its own script, so a speaker can always find it. */
export const LANG_NAME: Record<Lang, string> = { en: 'English', ar: 'العربية' };
const TABLES: Record<Lang, Record<string, string | undefined>> = { en: { ...en, ...enCredits, ...enProgress, ...enAccess }, ar: { ...ar, ...arCredits, ...arProgress, ...arAccess } };
export type Params = Record<string, string | number>;

/** First supported language in the device's preference list; English if none. */
export function detectLanguage(preferred: readonly string[] = []): Lang {
  for (const l of preferred) { const c = l.toLowerCase(); if (c.startsWith('ar')) return 'ar'; if (c.startsWith('en')) return 'en'; }
  return 'en';
}
/**
 * Fills {placeholders}. In Arabic, plain-ASCII values (numbers, ids, English names, units written in Latin) are wrapped in a
 * left-to-right isolate so they never get reordered or detach from their punctuation inside right-to-left text.
 */
export function format(template: string, params: Params | undefined, lang: Lang): string {
  return template.replace(/\{(\w+)\}/g, (_m, k: string) => {
    const v = params?.[k]; if (v === undefined) return '';
    const s = String(v); return lang === 'ar' && /^[\x20-\x7E]+$/.test(s) ? `\u2066${s}\u2069` : s;
  });
}
export const stripIsolates = (s: string) => s.replace(/[\u2066-\u2069]/g, '');

export function translate(lang: Lang, key: string, params?: Params): string { return format(TABLES[lang][key] ?? TABLES.en[key] ?? key, params, lang); }
export const hasKey = (lang: Lang, key: string) => TABLES[lang][key] !== undefined || TABLES.en[key] !== undefined;
/** Picks the plural form the language needs (Arabic has six), falling back to ".other". `count` is available as {count}. */
export function translatePlural(lang: Lang, base: PluralBase | string, count: number, params?: Params): string {
  const cat = new Intl.PluralRules(lang).select(count);
  const table = TABLES[lang], k = table[`${base}.${cat}`] !== undefined ? `${base}.${cat}` : `${base}.other`;
  return translate(lang, k, { ...params, count });
}

interface Ctx { lang: Lang; dir: 'ltr' | 'rtl'; setLang: (l: Lang) => void; t: (key: MessageKey | CreditsKey | ProgressKey | AccessKey, params?: Params) => string;
  tOr: (key: string, fallback: string, params?: Params) => string; tn: (base: PluralBase, count: number, params?: Params) => string; ltr: (s: string) => string }
const make = (lang: Lang, setLang: (l: Lang) => void): Ctx => ({ lang, dir: DIR[lang], setLang, t: (k, p) => translate(lang, k, p),
  tOr: (k, fb, p) => (hasKey(lang, k) ? translate(lang, k, p) : format(fb, p, lang)), tn: (b, c, p) => translatePlural(lang, b, c, p), ltr: s => (lang === 'ar' ? `\u2066${s}\u2069` : s) });
const I18nContext = createContext<Ctx>(make('en', () => {}));
export const useI18n = () => useContext(I18nContext);

export function I18nProvider({ initial, onChange, children }: { initial: Lang; onChange?: (l: Lang) => void; children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initial);
  // Set before the browser paints (a passive effect could run after the first Arabic frame, which would show Arabic text left-to-right for a moment).
  useLayoutEffect(() => { document.documentElement.lang = lang; document.documentElement.dir = DIR[lang]; }, [lang]);   // the whole page flips direction
  const setLang = useCallback((l: Lang) => { setLangState(l); onChange?.(l); }, [onChange]);
  const value = useMemo(() => make(lang, setLang), [lang, setLang]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function LanguageSwitch() {
  const { lang, setLang, t } = useI18n(); const other: Lang = lang === 'en' ? 'ar' : 'en';
  return <button className="link lang-switch" lang={other} dir={DIR[other]} aria-label={t('lang.switchTo', { language: LANG_NAME[other] })} onClick={() => setLang(other)}>{LANG_NAME[other]}</button>;
}
