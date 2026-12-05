/**
 * Content-Security-Policy for the installed app. Everything is denied except the app's own files and, if configured,
 * connections to the one registration server. This is what makes "the app only ever talks to the registration server" enforceable.
 */
export function buildCsp(registrationUrl?: string, opts: { header?: boolean } = {}): string {
  let connect = "'self'";
  if (registrationUrl) {
    const u = new URL(registrationUrl);
    const localDev = u.protocol === 'http:' && (u.hostname === 'localhost' || u.hostname === '127.0.0.1');
    if (u.protocol !== 'https:' && !localDev) throw new Error('The registration URL must use https (http is allowed only for localhost development).');
    connect += ` ${u.origin}`;
  }
  const directives = ["default-src 'none'", "script-src 'self'", "style-src 'self'", "img-src 'self' data: blob:", "font-src 'self'", `connect-src ${connect}`,
    "base-uri 'none'", "form-action 'none'", "object-src 'none'"];
  if (opts.header) directives.push("frame-ancestors 'none'");   // only valid as an HTTP header, not in a <meta> tag
  return directives.join('; ');
}
