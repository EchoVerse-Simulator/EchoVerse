# Accessibility (C4 pass, 11 December 2026)

What was checked, what was changed, what is still unchecked. Standard used as the yardstick: WCAG 2.2 level AA, applied to a single-page offline app. This is an engineering check, not a certification and not a claim of conformance.

## How it was measured

1. **Automated, in a real browser.** `tools/a11y-audit` drives the built app in Chromium and runs axe-core (WCAG 2.0 to 2.2 A and AA rules plus best practice) on 13 screens and states: first-launch notice, catalogue, briefing, clinical briefing, workspace (empty, imaging, frozen with calipers, help open), submit panel, debrief, history, settings, privacy, credits. Configurations: English and Arabic, 1100 / 390 / 320 px wide, light and dark, normal and large text. It also reports any page that scrolls sideways.
2. **Computed contrast** from the real stylesheet (a unit test, `apps/app/src/test/a11y.test.tsx`).
3. **Reading the code** for what a program cannot judge (focus handling, names, keyboard paths).
4. **Unit tests** for each fix; each fix was broken on purpose once to prove its test fails (11 of 11 caught).

## Findings before the pass

| Finding | Where |
|---|---|
| No main landmark (the notice replaced it with `role="region"`) | first-launch notice, all 24 configurations |
| Page scrolled sideways at 320 px | workspace (fieldset and select wider than the screen); debrief (measurement and domain tables), worst 463 px wide |
| Large-text setting did not scale small text (only the body size changed, but the stylesheet sizes in rem) | all screens |
| Disabled buttons looked the same as enabled ones | all screens with a disabled button |
| `aria-keyshortcuts` held arrow symbols instead of key names | probe controls |
| Focus not moved when the screen changed; no skip link; no navigation landmark | whole app |
| Confirmation boxes (delete all data, use help) did not take or return focus | settings, help |
| Focus ring colour (amber) about 2:1 against the light page | all |

Axe found nothing else on any screen in any configuration, colour contrast of text included. Axe cannot see text drawn on canvas or SVG, so those were not judged.

## Changes

- One plain `main` landmark on the notice; `nav` with a name around the header links; skip button (a button, not a link, because the app has no links at all and a test enforces that).
- After each screen change focus moves to the new heading (it waits for screens that load data first, and never takes focus from a text field or list); the window title follows the heading.
- Confirmation boxes move focus to Cancel and give it back to the control that opened them (or the next available one).
- Key names in `aria-keyshortcuts`.
- One focus ring colour per colour scheme, at least 3:1 against page and card (a test checks it); disabled buttons have a dashed border and muted text; muted text colour at least 4.5:1.
- The large-text setting now scales the root size, so every rem-based size grows.
- 320 px: fieldsets and selects may shrink; the measurement and domain tables stack on narrow screens (kept as real tables for browsers that keep table meaning when the display is changed: Chromium does, which covers the Windows shell and the Android web view; Safari does not and is not a target).

## Re-measured after the pass

Axe: 0 violations and no sideways scrolling in every configuration re-run. On the final code: 320 px light with large text (English and Arabic), English 1100 dark, English 390 light large, Arabic 390 dark large, Arabic 1100 light. One CSS rule (the stacked domain table) was added after the two 320 px normal-text runs (English and Arabic, light), and those two were not repeated. The other 16 of the 24 configurations were measured before the fixes only (findings above) and not re-run.

## Not verified, and not possible here

- **No screen reader has been used** (TalkBack on Android, NVDA on Windows). Names and landmarks are correct by rule, but whether the experience makes sense has not been heard.
- **Arabic layout has been measured, not read by a person.**
- **The image itself is not accessible to a blind learner**: an ultrasound simulator is a visual task. The image, the 3D view and the caliper layer have text names and keyboard control, but there is no text description of what is on the image. This is a limit of the subject, not solved.
- Colours drawn on the canvas or in SVG (calipers, readouts on the image) have not been checked for contrast.
- Windows high-contrast mode (forced colours) has no dedicated styling and has not been checked.
- No motion is used apart from the 3D view being redrawn; `prefers-reduced-motion` needed no change.
- Real devices: not done (delayed to the final device round by decision).
