// Manual accessibility audit: drives the real built app in headless Chromium and runs axe-core on every screen.
// Not part of CI and not a dependency of the repository (see README.md). Usage: node audit.mjs '<json list of configurations>' out.json
import { chromium } from 'playwright-core';
import fs from 'fs';
import http from 'http';
import path from 'path';

const REPO = process.env.REPO || path.resolve('../..');
const DIST = path.join(REPO, 'apps/app/dist');
const I18N = path.join(REPO, 'apps/app/src/i18n');
const axeSrc = fs.readFileSync(path.join(process.env.AXE_DIR || 'node_modules/axe-core', 'axe.min.js'), 'utf8');

// UI strings are read from the source files. en.ts and ar.ts hold one language each; credits.ts and progress.ts hold both (English first).
const KV = /'([\w.]+)':\s*'((?:[^'\\]|\\.)*)'/g;
const S = { en: {}, ar: {} };
for (const l of ['en', 'ar']) for (const m of fs.readFileSync(path.join(I18N, l + '.ts'), 'utf8').matchAll(KV)) S[l][m[1]] = m[2].replace(/\\'/g, "'");
for (const f of ['credits', 'progress']) {
  const seen = new Set(); let cur = 'en';
  for (const m of fs.readFileSync(path.join(I18N, f + '.ts'), 'utf8').matchAll(KV)) { if (seen.has(m[1])) cur = 'ar'; if (cur === 'en') seen.add(m[1]); S[cur][m[1]] = m[2].replace(/\\'/g, "'"); }
}

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
const port = +(process.env.PORT || 8099);
const srv = http.createServer((q, r) => {
  let p = path.join(DIST, q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(b); });
}).listen(port);

const cfgs = JSON.parse(process.argv[2] || '[{"lang":"en","w":1100,"h":800,"scheme":"light","large":false}]');
const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
const results = [];
for (const c of cfgs) {
  const T = k => S[c.lang][k];
  // The browser locale decides the starting language (ar starts in Arabic); never click the language switch here.
  const ctx = await browser.newContext({ viewport: { width: c.w, height: c.h }, colorScheme: c.scheme, locale: c.lang === 'ar' ? 'ar' : 'en-US' });
  const page = await ctx.newPage(); const errs = [];
  page.on('pageerror', e => errs.push(String(e)));
  await page.goto(`http://localhost:${port}/`);
  const label = s => `${c.lang} ${c.w}px ${c.scheme}${c.large ? ' large' : ''} | ${s}`;
  const audit = async name => {
    await page.waitForTimeout(250); await page.evaluate(axeSrc);
    const v = await page.evaluate(async () => { const x = await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] } });
      return x.violations.map(a => ({ id: a.id, impact: a.impact, count: a.nodes.length, nodes: a.nodes.slice(0, 4).map(n => ({ t: n.target.join(' '), s: (n.failureSummary || '').split('\n').slice(1, 3).join(' ').slice(0, 200) })) })); });
    const o = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    results.push({ screen: label(name), violations: v, hscroll: o.sw > o.cw + 1 ? o : null });
  };
  const btn = (n, o = {}) => page.getByRole('button', { name: new RegExp('^' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), ...o });
  const step = async (n, f) => { try { await f(); } catch (e) { results.push({ screen: label(n), error: String(e).split('\n')[0] }); } };
  try {
    await page.waitForSelector('button.lang-switch'); await page.waitForFunction(l => document.documentElement.lang === l, c.lang);
    await audit('notice');
    await step('ok', async () => { await btn(T('notice.ok')).click(); });
    if (c.large) { await btn(T('nav.settings')).click(); await btn(T('settings.textSize.large')).click(); await btn(T('nav.back')).click(); }
    await page.waitForSelector('h1'); await audit('catalogue');
    await step('briefing', async () => { await btn(T('catalogue.viewBriefing')).first().click(); await page.waitForSelector('h1'); await audit('briefing'); });
    await step('clinical', async () => { await btn(T('briefing.begin')).click(); await page.waitForSelector('text=' + T('clinical.title')); await audit('clinical'); });
    await step('workspace', async () => {
      await btn(T('clinical.open')).click(); await page.waitForSelector('.controls'); await audit('workspace-empty');
      const sels = page.locator('.controls select'); await sels.nth(0).selectOption({ index: 1 }); await sels.nth(1).selectOption({ index: 1 }); await page.waitForTimeout(500); await audit('workspace-imaging');
    });
    await step('freeze', async () => {
      await btn(T('freeze.freeze')).click(); await btn(T('freeze.save')).click(); await page.waitForTimeout(300);
      const bb = await page.locator('[data-testid=caliper-layer]').boundingBox();
      await page.mouse.click(bb.x + bb.width * 0.3, bb.y + bb.height * 0.4); await page.mouse.click(bb.x + bb.width * 0.6, bb.y + bb.height * 0.5); await audit('workspace-frozen-calipers');
    });
    await step('help', async () => { await btn(T('help.title')).click(); await page.waitForTimeout(400); await audit('workspace-help'); });
    await step('submit', async () => {
      await btn(T('submit.open')).click(); await page.waitForTimeout(300); await audit('submit-panel');
      await page.locator('.submit input[type=radio]').first().check();
      await btn(T('submit.go')).click(); await page.waitForSelector('text=' + T('debrief.title'), { timeout: 8000 }); await page.waitForTimeout(400); await audit('debrief');
    });
    await step('history', async () => { await btn(T('nav.history')).click(); await page.waitForSelector('h1'); await audit('history'); });
    await step('settings', async () => { await btn(T('nav.settings')).click(); await page.waitForSelector('h1'); await audit('settings'); });
    await step('privacy', async () => { await btn(T('settings.privacyOpen')).click(); await page.waitForSelector('h1'); await audit('privacy'); await btn(T('nav.back')).click(); });
    await step('credits', async () => { await btn(T('settings.creditsOpen')).click(); await page.waitForSelector('h1'); await audit('credits'); });
  } catch (e) { results.push({ screen: label('fatal'), error: String(e).split('\n')[0] }); }
  if (errs.length) results.push({ screen: label('pageerrors'), error: errs.join(' | ') });
  try { await ctx.close(); } catch { /* ignore */ }
}
try { await browser.close(); } catch { /* ignore */ }
srv.close();
fs.writeFileSync(process.argv[3] || 'out.json', JSON.stringify(results, null, 1));
for (const r of results) {
  if (r.error) { console.log('ERR ', r.screen, r.error); continue; }
  console.log((r.violations.length || r.hscroll ? 'FAIL ' : 'ok   ') + r.screen + (r.hscroll ? ' HSCROLL ' + JSON.stringify(r.hscroll) : ''), r.violations.map(v => `${v.id}(${v.count})`).join(' '));
}
