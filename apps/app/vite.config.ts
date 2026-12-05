/// <reference types="vitest" />
import { readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { buildCsp } from './src/csp';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));

/** Writes the Content-Security-Policy into index.html for builds. The dev server runs without it so hot reload works. */
function csp(): Plugin {
  return { name: 'usim-csp', transformIndexHtml(html, ctx) {
    const meta = /<meta http-equiv="Content-Security-Policy"[^>]*>\s*/;
    return ctx.server ? html.replace(meta, '') : html.replace('__CSP__', buildCsp());
  } };
}

export default defineConfig(() => {
  return {
    base: './',                                          // relative URLs: the app is served from local files, not a web server
    plugins: [react(), csp()],
    define: { __APP_VERSION__: JSON.stringify(pkg.version) },
    build: { sourcemap: false, target: 'es2022', modulePreload: { polyfill: false } },   // the preload polyfill contains a fetch() call; the packaged browsers do not need it
    server: { port: 5173 },
    test: { environment: 'jsdom', setupFiles: ['./src/test/setup.ts'], globals: false },
  };
});
