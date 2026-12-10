import { useRef, useState } from 'react';
import { detectPlatform } from '../appInfo';
import { useI18n } from '../i18n';
import type { ProgressKey } from '../i18n/progress';
import { MAX_PROGRESS_CHARS, ProgressError, buildProgress, importProgress, progressFileName, serializeProgress } from '../progress';
import type { LocalStore } from '../store/types';

type Note = { kind: 'ok' | 'error'; lines: string[] } | null;

/**
 * Save and load the learner's progress (Settings). Windows: the system Save and Open dialogs (a download link and a file input).
 * Android: the app's web view has no way to save a file without native code, so there the text is shown to copy and can be pasted back;
 * loading from a file works on both. Nothing is sent anywhere.
 */
export function ProgressBackup({ store, textMode = detectPlatform() === 'android' }: { store: LocalStore; textMode?: boolean }) {
  const { t } = useI18n();
  const [note, setNote] = useState<Note>(null); const [text, setText] = useState<string | null>(null); const [pasted, setPasted] = useState(''); const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const errorKey = (e: unknown): ProgressKey => `progress.error.${e instanceof ProgressError ? e.code : 'readFailed'}` as ProgressKey;

  async function save() {
    setBusy(true); setNote(null); setText(null);
    try {
      const file = await buildProgress(store), count = file.attempts.length;
      if (count === 0) { setNote({ kind: 'error', lines: [t('progress.exportEmpty')] }); return; }
      const out = serializeProgress(file);
      if (textMode) { setText(out); setNote({ kind: 'ok', lines: [t('progress.shownText', { count })] }); return; }
      const url = URL.createObjectURL(new Blob([out], { type: 'application/json' }));
      const a = document.createElement('a'); a.href = url; a.download = progressFileName(); a.hidden = true; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
      setNote({ kind: 'ok', lines: [t('progress.savedFile', { count })] });
    } catch (e) { setNote({ kind: 'error', lines: [t(e instanceof ProgressError && e.code === 'tooBig' ? 'progress.exportTooBig' : 'progress.exportFailed')] }); }
    finally { setBusy(false); }
  }
  async function copy() {
    try { await navigator.clipboard.writeText(text ?? ''); setNote({ kind: 'ok', lines: [t('progress.copied')] }); }
    catch { setNote({ kind: 'error', lines: [t('progress.copyFailed')] }); }
  }
  async function load(read: () => Promise<string>): Promise<boolean> {
    setBusy(true); setNote(null);
    try {
      const outcome = await importProgress(store, await read());
      const lines = [outcome.added > 0 && t('progress.imported', { count: outcome.added }), outcome.skipped > 0 && t('progress.importedSkipped', { count: outcome.skipped }),
        outcome.added === 0 && outcome.skipped === 0 && t('progress.importedNone')].filter((x): x is string => !!x);
      setNote({ kind: 'ok', lines }); return true;
    } catch (e) { setNote({ kind: 'error', lines: [t(errorKey(e))] }); return false; }
    finally { setBusy(false); }
  }
  async function pickFile(file: File | undefined) {
    if (!file) return;
    await load(async () => { if (file.size > MAX_PROGRESS_CHARS) throw new ProgressError('tooBig'); return file.text(); });
    if (input.current) input.current.value = '';        // choosing the same file again must work
  }
  return (
    <section aria-labelledby="progress-title">
      <h2 id="progress-title">{t('progress.title')}</h2>
      <p>{t('progress.intro')}</p>
      <p>
        <button disabled={busy} onClick={() => void save()}>{t(textMode ? 'progress.showText' : 'progress.save')}</button>{' '}
        <button disabled={busy} onClick={() => input.current?.click()}>{t('progress.load')}</button>
        <input ref={input} type="file" hidden tabIndex={-1} aria-hidden="true" data-testid="progress-file" {...(textMode ? {} : { accept: '.json,application/json' })} onChange={e => void pickFile(e.target.files?.[0])} />
      </p>
      {text !== null && <div>
        <p><small>{t('progress.textHint')}</small></p>
        <textarea readOnly dir="ltr" rows={6} value={text} aria-label={t('progress.textLabel')} style={{ width: '100%' }} onFocus={e => e.currentTarget.select()} />
        <p><button onClick={() => void copy()}>{t('progress.copy')}</button></p>
      </div>}
      {textMode && <div>
        <textarea dir="ltr" rows={4} value={pasted} aria-label={t('progress.pasteLabel')} placeholder={t('progress.pasteLabel')} style={{ width: '100%' }} onChange={e => setPasted(e.target.value)} />
        <p><button disabled={busy || pasted.trim() === ''} onClick={() => void load(async () => pasted).then(ok => { if (ok) setPasted(''); })}>{t('progress.loadPasted')}</button></p>
      </div>}
      <div role={note?.kind === 'error' ? 'alert' : 'status'} className={note?.kind === 'error' ? 'error' : undefined}>{note?.lines.map((l, i) => <p key={i}>{l}</p>)}</div>
    </section>
  );
}
