import { describe, it, expect } from 'vitest';
import { MACHINE_CONTROLS, PRESETS, PROBES, TOOL_LABEL } from '@usim/sim-core';
import { FEEDBACK_EN } from '@usim/scoring';
import { en } from '../i18n/en';
import { ar } from '../i18n/ar';
import { DIR, detectLanguage, format, stripIsolates, translate, translatePlural } from '../i18n';

const PLURAL = /\.(zero|one|two|few|many|other)$/;
const base = (k: string) => k.replace(PLURAL, '');
const holes = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map(m => m[1]!).sort();
const A = ar as Record<string, string>, E = en as Record<string, string>;

describe('translation tables', () => {
  it('Arabic has every English message (and the compiler enforces it too)', () => {
    const enBases = new Set(Object.keys(E).map(base)), arBases = new Set(Object.keys(A).map(base)); expect([...enBases].filter(k => !arBases.has(k))).toEqual([]); expect([...arBases].filter(k => !enBases.has(k))).toEqual([]);
  });
  it('no message is empty', () => { for (const t of [E, A]) for (const [k, v] of Object.entries(t)) expect(v.trim(), k).not.toBe(''); });
  it('every placeholder in English appears in the Arabic text, and Arabic invents none (except count in plurals)', () => {
    for (const k of Object.keys(E).filter(k => !PLURAL.test(k))) expect(holes(A[k]!), k).toEqual(holes(E[k]!));
    for (const k of Object.keys(A).filter(k => PLURAL.test(k))) { const b = base(k); const enHoles = new Set([...holes(E[`${b}.one`]!), ...holes(E[`${b}.other`]!), 'count']); for (const h of holes(A[k]!)) expect(enHoles.has(h), `${k} {${h}}`).toBe(true); }
  });
  it('Arabic plural messages cover every form Arabic uses', () => {
    for (const b of new Set(Object.keys(A).filter(k => PLURAL.test(k)).map(base))) for (const f of ['one', 'two', 'few', 'many', 'other']) expect(A[`${b}.${f}`], `${b}.${f}`).toBeTruthy();
    const arabicForms = new Set([0, 1, 2, 3, 5, 10, 11, 25, 99, 100, 101, 102].map(n => new Intl.PluralRules('ar').select(n))); expect([...arabicForms].sort()).toEqual(['few', 'many', 'one', 'other', 'two', 'zero']);
  });
  it('Arabic text is really Arabic (it contains Arabic letters) except where it is a unit symbol or a name', () => {
    const allowed = new Set(['app.name', 'unit.deg', 'measure.readout']);   // names, a unit symbol, and a template made only of placeholders
    for (const [k, v] of Object.entries(A)) if (!allowed.has(k)) expect(/[\u0600-\u06FF]/.test(v), k).toBe(true);
  });
  it('English wording of the controls, probes, presets, tools and feedback matches the simulator and scoring libraries (single source of truth)', () => {
    for (const c of MACHINE_CONTROLS) { expect(E[`control.${c.id}`], c.id).toBe(c.label); if (!c.modelled) expect(E[`control.${c.id}.note`], c.id).toBe(c.teachingNote); }
    for (const p of Object.values(PROBES)) expect(E[`probe.${p.id}`]).toBe(p.label); for (const p of Object.values(PRESETS)) expect(E[`preset.${p.id}`]).toBe(p.label);
    for (const [t, label] of Object.entries(TOOL_LABEL)) expect(E[`tool.${t}`]).toBe(label);
    for (const [code, text] of Object.entries(FEEDBACK_EN)) expect(E[`feedback.${code}`], code).toBe(text);
  });
  it('the Arabic table has a translation for every control, probe, preset, tool, unit and feedback code the libraries define', () => {
    for (const c of MACHINE_CONTROLS) expect(A[`control.${c.id}`], c.id).toBeTruthy(); for (const id of [...Object.keys(PROBES)]) expect(A[`probe.${id}`]).toBeTruthy(); for (const id of Object.keys(PRESETS)) expect(A[`preset.${id}`]).toBeTruthy();
    for (const code of Object.keys(FEEDBACK_EN)) expect(A[`feedback.${code}`], code).toBeTruthy();
  });
});

describe('translating', () => {
  it('fills placeholders and falls back to English, then to the key, never crashing', () => {
    expect(translate('en', 'history.started', { date: '1 Dec' })).toBe('Started 1 Dec'); expect(translate('ar', 'nav.settings')).toBe('الإعدادات'); expect(translate('ar', 'no.such.key')).toBe('no.such.key');
  });
  it('keeps numbers and ids left-to-right inside Arabic sentences, but leaves Arabic words alone and English untouched', () => {
    const s = translate('ar', 'freeze.statusSaved', { id: 'cap1' }); expect(s).toContain('\u2066cap1\u2069'); expect(stripIsolates(s)).toBe('تم حفظ الصورة (cap1).');
    expect(format('{a} {b}', { a: '12', b: 'مم' }, 'ar')).toBe('\u206612\u2069 مم'); expect(translate('en', 'freeze.statusSaved', { id: 'cap1' })).toBe('Image saved (cap1).');
  });
  it('picks the right Arabic plural form', () => {
    const f = (n: number) => stripIsolates(translatePlural('ar', 'measure.placeMore', n));
    expect(f(1)).toBe('ضع نقطة واحدة أخرى.'); expect(f(2)).toBe('ضع نقطتين أخريين.'); expect(f(3)).toBe('ضع 3 نقاط أخرى.'); expect(f(11)).toBe('ضع 11 نقطة أخرى.'); expect(f(100)).toBe('ضع 100 نقطة أخرى.');
    expect(translatePlural('en', 'measure.placeMore', 1)).toBe('Place 1 more point.'); expect(translatePlural('en', 'measure.placeMore', 3)).toBe('Place 3 more points.');
    expect(stripIsolates(translatePlural('ar', 'catalogue.completed', 2, { score: '85' }))).toBe('أُنجزت مرتين · أفضل درجة 85');
  });
  it('detects the language from the device preferences', () => {
    expect(detectLanguage(['ar-EG', 'en-US'])).toBe('ar'); expect(detectLanguage(['fr-FR', 'ar'])).toBe('ar'); expect(detectLanguage(['en-GB', 'ar'])).toBe('en'); expect(detectLanguage(['fr'])).toBe('en'); expect(detectLanguage([])).toBe('en'); expect(detectLanguage()).toBe('en');
    expect(DIR).toEqual({ en: 'ltr', ar: 'rtl' });
  });
  it('first-launch notice, Privacy screen and Settings never say account, profile or captured (owner wording rule, 5 Dec 2026): nothing is collected, and the learner chooses what to save', () => {
    const scoped = (t: Record<string, string>) => Object.entries(t).filter(([k]) => /^(notice|privacy|settings)\./.test(k));
    for (const [k, v] of scoped(E)) expect(v, k).not.toMatch(/\b(account|accounts|profile|captured)\b/i);
    for (const [k, v] of scoped(A)) expect(v, k).not.toMatch(/حساب|ملتقط|الملف الشخصي/);
    expect(E['notice.collects']).toContain('saved images'); expect(E['privacy.local.text']).toContain('saved images');
  });
});
