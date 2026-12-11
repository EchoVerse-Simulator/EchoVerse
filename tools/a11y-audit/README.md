# Accessibility audit tool (manual)

Drives the real built app in headless Chromium and runs axe-core on every screen, in English or Arabic, at any width, light or dark, normal or large text. It also reports any screen that scrolls sideways. It is a developer tool: it is **not** part of CI and **not** a dependency of the app (the app has no network code; this tool only runs on a developer's computer, and its two packages are installed outside the repository).

## Run it

1. Build the app **with demo content** (the normal build refuses to ship without a reviewed case): `VITE_ALLOW_DEMO_CONTENT=true npm run build -w apps/app`
2. In a scratch folder outside the repository: `npm init -y && npm i axe-core playwright-core`
3. Copy `audit.mjs` there and run it (set `CHROME` to a Chromium or Chrome executable; `REPO` to the repository folder; `AXE_DIR` is only needed if axe-core is not in `./node_modules`):

```
REPO=/path/to/EchoVerse CHROME=/path/to/chrome node audit.mjs '[{"lang":"ar","w":320,"h":740,"scheme":"dark","large":true}]' out.json
```

Each configuration is `{lang: "en"|"ar", w, h, scheme: "light"|"dark", large: true|false}`. Run one or two configurations at a time on a small computer (about 90 seconds each on one CPU); two browsers at once overload it and cause timeouts.

## Know its limits

- Axe finds only some problems (roughly a third of the WCAG rules can be decided by a program). It does not judge reading order, whether a label makes sense, or colours drawn on a canvas or in SVG.
- It is not a screen reader. TalkBack and NVDA have not been run against this app (see `docs/ACCESSIBILITY.md`).
- The Arabic layout has been measured, not read by a person.
