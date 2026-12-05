/// <reference types="vitest" />
import { readFileSync } from 'node:fs';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { buildCsp } from './src/csp';
import { releaseConfigErrors } from './src/releaseConfig';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));

/** Writes the Content-Security-Policy into index.html for builds. The dev server runs without it so hot reload works. */
function csp(registrationUrl: string | undefined): Plugin {
  return { name: 'usim-csp', transformIndexHtml(html, ctx) {
    const meta = /<meta http-equiv="Content-Security-Policy"[^>]*>\s*/;
    return ctx.server ? html.replace(meta, '') : html.replace('__CSP__', buildCsp(registrationUrl));
  } };
}

export default defineConfig(({ mode, command }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const problems = command === 'build' ? releaseConfigErrors(env, mode) : [];
  if (problems.length) throw new Error(`Release build refused:\n - ${problems.join('\n - ')}\nSee apps/app/.env.example and docs/BUILD_AND_RELEASE.md.`);
  return {
    base: './',                                          // relative URLs: the app is served from local files, not a web server
    plugins: [react(), csp(env.VITE_REGISTRATION_URL)],
    define: { __APP_VERSION__: JSON.stringify(pkg.version) },
    build: { sourcemap: false, target: 'es2022' },
    server: { port: 5173 },
    test: { environment: 'jsdom', setupFiles: ['./src/test/setup.ts'], globals: false },
  };
});
