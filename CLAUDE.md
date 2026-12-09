# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Staywake: a phone web app, a flip clock that keeps the screen awake (Screen Wake Lock API), plus a countdown mode with a draining edge border. Plain HTML/CSS/JS: no framework, no build step, no dependencies. Live at https://sonnyxly.github.io/staywake/. `PRODUCT.md` holds the product intent and principles; read it before changing features. (The original build spec, `BRIEF.md`, was removed from the repo on 2026-12-09.)

## Commands

- Run all tests: `npm test` (runs `node --test test/*.test.js`)
- Run one test by name: `node --test --test-name-pattern="formatCountdown" test/time.test.js`
- Run locally: serve the repo root with any static server (e.g. `npx serve .` or `python -m http.server`). Don't open `index.html` as `file://`: ES modules and the service worker need http.

There is no lint or build. CI (`.github/workflows/deploy.yml`) runs `npm test` on every push/PR and deploys the repo root as-is to GitHub Pages on push to `main`. Every file at the root ships.

## Architecture

- `time.js`: pure, DOM-free logic (`formatClock`, `remaining`, `formatCountdown`, `progress`, `phase`). It is the only tested module; put any new time or countdown maths here with tests in `test/time.test.js`, not in `app.js`.
- `app.js`: one ES module holding all DOM, state and browser API code, in sections: state (localStorage), flip cards, rendering/ticking, edge border, countdown controls, modes, wake lock, fullscreen, event wiring, init.
  - **State** is a single object persisted under `localStorage` key `staywake:v1`, always inside try/catch. The countdown is timestamp-based: `endMs` is set while running, `pausedMs` holds remaining time otherwise. `loadState()` validates every field and resolves a countdown that finished while the page was closed.
  - **Ticking**: one `setTimeout` aligned to the next whole second (`schedule()` → `tick()` → `render()`). It stops when `document.hidden` and resumes on `visibilitychange`. Don't add `requestAnimationFrame` loops or fast intervals: battery use is a core requirement.
  - **Flip cards**: each digit is a `.flip-card` with top/bottom halves and a `.flap` (front/back). `updateCard()` animates only changed digits, finishes any in-flight flip first, and paints instantly when not animating or under `prefers-reduced-motion`. `layoutKey` forces a non-animated repaint after layout or mode changes.
  - **Edge border**: an SVG `<rect>` with `pathLength="1000"`; drain is `stroke-dashoffset`, colour comes from `data-phase` (normal/warn/danger/done) styled in `style.css`. `sizeEdge()` resizes it on window resize.
- `sw.js`: **network-first** with the cache as offline fallback, so updates reach installed phones (it was cache-first originally; changed on purpose). When adding a shipped file, add it to `FILES` and bump the `CACHE` version.
- All asset paths must stay **relative** (`./...`): the site is served under `/staywake/`.

## Gotchas already hit

- The SVG edge element has no `.hidden` property. Toggle it with `toggleAttribute('hidden', ...)`; `style.css` has `[hidden] { display: none !important; }`.
- iPhone browsers have no page Fullscreen API. The "Full screen" button uses the API where it exists and otherwise opens the `#fs-help` dialog (Add to Home Screen steps); it hides only when already installed and the API is missing. iOS needs the PNG `apple-touch-icon.png` (SVG icons are ignored).
- The flip `.flap` must be sized to half the card and hidden when not flipping, or digits render doubled.
