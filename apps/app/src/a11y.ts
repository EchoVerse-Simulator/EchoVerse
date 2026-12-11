import { useEffect, useRef, type RefObject } from 'react';

/**
 * Focus handling for an inline confirmation box. When it opens, focus moves to the element marked data-autofocus (the safe
 * choice: Cancel) or else the first button; when it closes, focus goes back to the control that opened it, or to the
 * fallback selector when that control is gone or disabled, so a keyboard user never loses their place.
 */
export function useDialogFocus(open: boolean, box: RefObject<HTMLElement | null>, fallbackSelector?: string, openerRef?: RefObject<Element | null>) {
  const opener = useRef<Element | null>(null); const wasOpen = useRef(false);
  useEffect(() => {
    if (open && !wasOpen.current) {
      opener.current = openerRef?.current ?? document.activeElement;   // a caller whose opening control is disabled while the box is open names it itself
      const el = box.current?.querySelector<HTMLElement>('[data-autofocus]') ?? box.current?.querySelector<HTMLElement>('button');
      el?.focus();
    } else if (!open && wasOpen.current) {
      const o = opener.current as HTMLElement | null;
      const usable = o && o !== document.body && o.isConnected && !(o as HTMLButtonElement).disabled;   // body means the opener had already been removed when the box opened
      if (usable) o.focus(); else if (fallbackSelector) document.querySelector<HTMLElement>(fallbackSelector)?.focus();
    }
    wasOpen.current = open;
  }, [open, box, fallbackSelector]);
}

/**
 * After the screen changes, put focus on the new screen's heading (so a keyboard or screen-reader user starts at the top of the new page)
 * and name the window after it. Some screens load their content a moment later, so this waits for the heading (up to 5 s).
 * It never takes focus from a text field, list or other input someone is using. Returns a cancel function.
 */
export function focusNewScreen(appName: string, root: Element = document.body): () => void {
  let done = false; let timer = 0;
  const stop = () => { done = true; observer.disconnect(); clearTimeout(timer); };
  const attempt = (): boolean => {
    const h = document.querySelector<HTMLElement>('main h1');
    if (!h) return false;
    const a = document.activeElement as HTMLElement | null;
    const typing = !!a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.tagName === 'SELECT' || a.isContentEditable);   // a button that was just pressed may keep focus; a field someone is using may not be taken
    if (!typing) { h.setAttribute('tabindex', '-1'); h.focus(); }
    if (h.textContent) document.title = `${h.textContent} · ${appName}`;
    return true;
  };
  const observer = new MutationObserver(() => { if (!done && attempt()) stop(); });
  if (attempt()) { done = true; return () => {}; }
  observer.observe(root, { childList: true, subtree: true }); timer = window.setTimeout(stop, 5000);
  return stop;
}

/** The skip link: moves focus to the page's main area (which is made focusable only if it is not already). */
export function skipToMain(): void {
  const m = document.querySelector<HTMLElement>('main'); if (!m) return;
  if (!m.hasAttribute('tabindex')) m.setAttribute('tabindex', '-1');
  m.focus();
}
