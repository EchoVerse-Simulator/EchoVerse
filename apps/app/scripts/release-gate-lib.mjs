// Release gate, part 1 (pure checks, unit-tested). The build refuses to ship unless:
//   - the first-launch notice and the Privacy screen exist, are wired into the app, and are reachable from Settings;
//   - every notice and Privacy string exists in BOTH English and Arabic (the Arabic ones must really be Arabic);
// Part 2 (scripts/release-gate.mjs) additionally runs the zero-network tests. Part 3 (check-dist.mjs) inspects the built files.
const Q = `(?:"((?:[^"\\\\]|\\\\.)*)"|'((?:[^'\\\\]|\\\\.)*)')`;
export function parseKeys(src) {
  const out = new Map(); const re = new RegExp(`'([a-zA-Z0-9_.]+)':\\s*${Q}`, 'g'); let m;
  while ((m = re.exec(src))) out.set(m[1], m[2] ?? m[3] ?? '');
  return out;
}
export const privacyItems = (privacySrc) => {
  const m = /const ITEMS = \[([^\]]*)\] as const/.exec(privacySrc ?? ''); return m ? [...m[1].matchAll(/'([A-Za-z]+)'/g)].map(x => x[1]) : [];
};
export function requiredKeys(items) {
  return ['notice.title', 'notice.collects', 'notice.network', 'notice.local', 'notice.medical', 'notice.readPrivacy', 'notice.ok',
    'privacy.title', 'settings.privacy', 'settings.privacyOpen', ...items.flatMap(i => [`privacy.${i}.label`, `privacy.${i}.text`])];
}
export function checkStrings(enSrc, arSrc, items) {
  const errs = []; const en = parseKeys(enSrc), ar = parseKeys(arSrc);
  if (items.length < 5) errs.push('Privacy screen: could not find its list of statements (expected at least 5).');
  for (const k of requiredKeys(items)) {
    if (!(en.get(k) ?? '').trim()) errs.push(`English text missing: ${k}`);
    const a = (ar.get(k) ?? '').trim();
    if (!a) errs.push(`Arabic text missing: ${k}`); else if (!/[\u0600-\u06FF]/.test(a)) errs.push(`Arabic text is not Arabic: ${k}`);
  }
  return errs;
}
export function checkWiring(f) {
  const errs = []; const need = (name, text) => { if (typeof text !== 'string' || !text.trim()) errs.push(`missing file: ${name}`); return typeof text === 'string' ? text : ''; };
  const app = need('App.tsx', f.app), settings = need('Settings.tsx', f.settings), notice = need('FirstLaunchNotice.tsx', f.notice), privacy = need('Privacy.tsx', f.privacy);
  if (app && !/<FirstLaunchNotice\b/.test(app)) errs.push('App.tsx does not show the first-launch notice');
  if (app && !/<PrivacyScreen\b/.test(app)) errs.push('App.tsx does not offer the Privacy screen');
  if (settings && !/onOpenPrivacy/.test(settings)) errs.push('Settings does not link to the Privacy screen');
  if (notice && !/<PrivacyScreen\b/.test(notice)) errs.push('the notice does not link to the Privacy screen');
  if (privacy && !/export function PrivacyScreen/.test(privacy)) errs.push('Privacy.tsx does not export PrivacyScreen');
  return errs;
}
