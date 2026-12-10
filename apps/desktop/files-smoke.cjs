'use strict';
// Real-shell test of progress save and load. Starts the REAL shell (main.cjs), seeds two attempts in the app's own database, then uses the
// app's own Settings screen: Save progress (the shell's download event is captured and the file is checked), delete the attempts, Load
// progress from that file (the file input is filled through the devtools protocol), and load it again (nothing may be added twice).
// Needs a display. Linux CI: `xvfb-run -a npx electron files-smoke.cjs --no-sandbox` (after `npm run prepare-app`).
const { app, BrowserWindow, dialog, session } = require('electron');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

let done = false;
const finish = (code, msg) => { if (done) return; done = true; (code ? console.error : console.log)(msg); app.exit(code); };
dialog.showErrorBox = (title, body) => finish(1, `FILES FAIL: the shell showed an error box: ${title}: ${body}`);
require('./main.cjs');

const out = fs.mkdtempSync(path.join(os.tmpdir(), 'echoverse-files-'));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const T = { stamp: '2026-12-02T10:00:00.000Z' };
const attempts = [
  { id: 'smoke-submitted', caseId: 'demo-001-phantom-renal-long-axis', caseVersion: 1, scoringRulesVersion: '1.0.0', simVersion: '0.5.0', startedAt: '2026-12-02T10:00:00.000Z', status: 'submitted', submittedAt: '2026-12-02T10:10:00.000Z', score: 80,
    result: { answers: { findings: ['f-a'], diagnosisId: 'dx-a' }, keyCaptureId: null, total: 80, possible: 100, domains: [{ domain: 'acquisition', earned: 80, possible: 100 }], rulesVersion: '1.0.0',
      snapshot: { rulesVersion: '1.0.0', total: 80, possible: 100, domains: [{ domain: 'acquisition', earned: 80, possible: 100, detail: {} }], feedback: [{ code: 'view.none' }] } } },
  { id: 'smoke-unfinished', caseId: 'demo-001-phantom-renal-long-axis', caseVersion: 1, scoringRulesVersion: '1.0.0', simVersion: '0.5.0', startedAt: '2026-12-03T10:00:00.000Z', status: 'in_progress',
    draft: { answers: { findings: ['f-a'], diagnosisId: null } } },
];
const event = (seq) => ({ seq, tMs: seq, type: 'workspace_opened', payload: {} });

app.whenReady().then(async () => {
  let saved = null;
  session.defaultSession.on('will-download', (_e, item) => {
    const target = path.join(out, item.getFilename()); item.setSavePath(target);
    item.once('done', (_e2, state) => { saved = { state, target, name: item.getFilename() }; });
  });
  const started = Date.now();
  const win = await new Promise((res, rej) => { const iv = setInterval(() => { const w = BrowserWindow.getAllWindows()[0]; if (w && !w.webContents.isLoading() && w.webContents.getURL()) { clearInterval(iv); res(w); } else if (Date.now() - started > 25000) { clearInterval(iv); rej(new Error('the app did not load')); } }, 250); });
  const wc = win.webContents;
  const js = code => wc.executeJavaScript(code, true);
  const waitText = async (re, what, ms = 15000) => { const t0 = Date.now(); for (;;) { const txt = await js('document.body.innerText'); if (re.test(txt)) return txt; if (Date.now() - t0 > ms) throw new Error(`${what}: text not found (${re}); page says: ${txt.slice(0, 300).replace(/\s+/g, ' ')}`); await sleep(200); } };
  const clickButton = name => js(`(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === ${JSON.stringify(name)}); if (!b) return false; b.click(); return true; })()`);
  const idb = body => js(`new Promise((res, rej) => { const r = indexedDB.open('usim-local'); r.onerror = () => rej(String(r.error)); r.onsuccess = async () => { const db = r.result; try { res(await (${body})(db)); } catch (e) { rej(String(e)); } finally { db.close(); } }; })`);

  try {
    await sleep(1500);
    // Seed: the notice is marked as seen, and two attempts with their sessions are written straight into the app's database.
    await idb(`async db => { const tx = db.transaction(['meta', 'attempts', 'events'], 'readwrite'); tx.objectStore('meta').put({ key: 'setting:firstLaunchNoticeVersion', value: '1' });
      for (const a of ${JSON.stringify(attempts)}) { tx.objectStore('attempts').put(a); for (let s = 1; s <= 3; s++) tx.objectStore('events').put({ attemptId: a.id, ...(${event.toString()})(s) }); }
      await new Promise((res, rej) => { tx.oncomplete = res; tx.onerror = () => rej(tx.error); }); }`);
    wc.reload(); await sleep(1500);
    await waitText(/Settings/, 'catalogue'); if (!(await clickButton('Settings'))) throw new Error('no Settings button');
    await waitText(/Progress backup/, 'settings');

    // 1. Save
    if (!(await clickButton('Save progress to a file'))) throw new Error('no Save button');
    await waitText(/Attempts: 2\./, 'save message');
    for (let i = 0; i < 40 && !saved; i++) await sleep(100);
    if (!saved || saved.state !== 'completed') throw new Error(`the shell did not complete a download (${JSON.stringify(saved)})`);
    if (!/^echoverse-progress-\d{4}-\d\d-\d\d\.json$/.test(saved.name)) throw new Error(`unexpected file name ${saved.name}`);
    const text = fs.readFileSync(saved.target, 'utf8'), data = JSON.parse(text);
    if (data.format !== 'echoverse-progress' || data.formatVersion !== 1 || data.attempts.length !== 2) throw new Error('the saved file has the wrong content');
    if (data.attempts.some(i => i.events.length !== 3)) throw new Error('the saved file is missing recorded events');
    if (!data.attempts.find(i => i.attempt.id === 'smoke-unfinished').attempt.draft) throw new Error('the draft was not saved');
    if (/https?:|userAgent|installId/i.test(text)) throw new Error('the saved file holds something it should not');

    // 2. Delete the attempts, then Load from the saved file
    await idb(`async db => { const tx = db.transaction(['attempts', 'events'], 'readwrite'); tx.objectStore('attempts').clear(); tx.objectStore('events').clear(); await new Promise((res, rej) => { tx.oncomplete = res; tx.onerror = () => rej(tx.error); }); }`);
    wc.debugger.attach('1.3');
    const pick = async () => {
      const { root } = await wc.debugger.sendCommand('DOM.getDocument');
      const { nodeId } = await wc.debugger.sendCommand('DOM.querySelector', { nodeId: root.nodeId, selector: 'input[type=file]' });
      if (!nodeId) throw new Error('no file input on the Settings screen');
      await wc.debugger.sendCommand('DOM.setFileInputFiles', { nodeId, files: [saved.target] });
    };
    await pick(); await waitText(/Attempts added: 2\./, 'load message');
    const back = await idb(`async db => { const n = store => new Promise(res => { const q = db.transaction(store).objectStore(store).count(); q.onsuccess = () => res(q.result); }); return { attempts: await n('attempts'), events: await n('events') }; }`);
    if (back.attempts !== 2 || back.events !== 6) throw new Error(`after loading, the database holds ${JSON.stringify(back)}`);

    // 3. Load the same file again: nothing is added twice
    await pick(); await waitText(/Already on this device and left unchanged: 2\./, 'second load message');
    const again = await idb(`async db => new Promise(res => { const q = db.transaction('attempts').objectStore('attempts').count(); q.onsuccess = () => res(q.result); })`);
    if (again !== 2) throw new Error(`loading twice left ${again} attempts`);

    // 4. A file that is not a progress file is refused
    const junk = path.join(out, 'junk.json'); fs.writeFileSync(junk, 'hello');
    saved.target = junk; await pick(); await waitText(/not an EchoVerse progress file/, 'refusal');
    finish(0, 'FILES OK: saved a progress file through the shell, loaded it back into an empty database (2 attempts, 6 events), skipped it the second time, refused a foreign file.');
  } catch (e) { finish(1, `FILES FAIL: ${e && e.message}`); }
});
setTimeout(() => finish(1, 'FILES FAIL: timed out after 90 s'), 90000);
