/**
 * Content-Security-Policy for the installed app. Everything is denied except the app's own files.
 * `connect-src 'none'` means the page may not open ANY connection: no fetch, XHR, WebSocket or EventSource, not even to its own origin.
 * (Loading the app's own scripts and styles is governed by script-src / style-src, not connect-src.)
 */
export function buildCsp(opts: { header?: boolean } = {}): string {
  const directives = ["default-src 'none'", "script-src 'self'", "style-src 'self'", "img-src 'self' data: blob:", "font-src 'self'", "connect-src 'none'",
    "base-uri 'none'", "form-action 'none'", "object-src 'none'"];
  if (opts.header) directives.push("frame-ancestors 'none'");   // only valid as an HTTP header, not in a <meta> tag
  return directives.join('; ');
}
