# ADR 0002: One React + TypeScript single-page app, packaged twice

**Status:** accepted. The learner interface is a Vite-built single-page app with state-based navigation (no router, no server rendering, relative asset URLs), so the identical bundle runs from the Windows shell and the Android shell.

**Why not separate native apps:** one simulator engine, one content model and one scoring implementation must be shared; two codebases would drift. **Why not Next.js/SSR:** there are no web pages to render and no server.

**Consequence:** three.js loads as its own code-split chunk (~127 kB gzip) only when the scanning workspace opens.
