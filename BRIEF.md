# Staywake — build brief

A phone web app: a flip clock that keeps the phone screen awake, plus a countdown mode. Plain HTML/CSS/JS, no framework, no build step, no dependencies. Static files at repo root.

## Files
- `index.html`, `style.css`, `app.js` (ES module), `time.js` (pure logic, no DOM), `sw.js` (offline cache), `manifest.webmanifest`, `icon.svg`
- `test/time.test.js` — `node --test` unit tests for time.js
- `package.json` with `"type": "module"` and `"scripts": {"test": "node --test test/"}`
- `.github/workflows/deploy.yml` — on push/PR: checkout, setup-node 20, `npm test`. On push to `main` only: deploy repo root to GitHub Pages (actions/configure-pages@v5, actions/upload-pages-artifact@v3 with path `.`, actions/deploy-pages@v4; permissions pages: write, id-token: write).
- `README.md` — short: what it is, live URL https://sonnyxly.github.io/staywake/, how to run tests.
- All asset paths RELATIVE (site is served under /staywake/).

## Modes (tap the mode switch, or press M)
1. **Clock**: flip-card HH:MM, large, centred; seconds as a smaller flip pair beside. 24h by default; a small toggle for 12h. Date in small text below.
2. **Countdown**: big flip-style MM:SS (H:MM:SS if ≥ 1 h) centred. Preset chips 5 / 15 / 25 / 50 min + a custom minutes input. Start / Pause / Reset buttons. Countdown keeps correct time from a stored end timestamp (Date.now based), not by counting ticks. State (mode, end time, paused remaining) saved in localStorage in try/catch so a reload resumes.
   - **Edge border**: an SVG `<rect>` inset around the full viewport edge (rounded corners matching phone), stroke ~4px. It drains proportionally to time remaining via stroke-dashoffset, updated once per second with a 1s linear CSS transition. Colour: accent (calm cyan-ish, e.g. #7dd3c0) normally, amber #f5b041 at ≤ 20% remaining, red #ef4444 with slow pulse (opacity animation, 2s) in last 60 s. Hidden in clock mode.
   - At 0: short chime via Web Audio (two soft sine notes), `navigator.vibrate([200,100,200])` if available, display shows 00:00 and border flashes red 3 times.

## Flip animation
Classic split-flap: each digit is a card with top/bottom halves; on change, top half flips down (rotateX, ~400ms, ease-in) revealing the new digit; a thin dark gap line across the middle. Only animate digits that change. Respect `prefers-reduced-motion` (swap instantly).

## Keep awake — battery rules (critical)
- Use Screen Wake Lock API: `navigator.wakeLock.request('screen')`. Request after first user tap (some browsers require a gesture) AND on load if allowed. Re-acquire on `visibilitychange` when visible. Listen for `release`.
- NO video, NO audio loop, NO NoSleep-style hacks.
- Small status dot + label top corner: green "Awake" when lock held, grey "Tap to keep awake" otherwise, "Not supported on this browser" if API missing.
- One `setTimeout` aligned to the next whole second (`1000 - Date.now()%1000`). NO requestAnimationFrame loops, no setInterval at high rate. Stop ticking when `document.hidden`; resume on visible.
- Pure black #000 background (OLED). Optional "Dim" toggle that lowers content opacity to 0.5.

## Look
Professional, minimal, premium. Pure black page; cards charcoal #161616 with subtle top-to-bottom gradient and 1px #222 border, rounded 10px; digits off-white #ededed in a tabular font (Google Font "Inter" weight 600 with `font-variant-numeric: tabular-nums`, or system-ui fallback). Controls are quiet: small text buttons, 44px min touch targets, low-contrast until hovered/focused. Digits scale with viewport (`clamp()` / vmin) — must fit at 375px portrait and look great landscape and at 1440px desktop. No horizontal scroll. Fullscreen button (Fullscreen API) where supported. Accessible: buttons have labels, visible focus rings, countdown has aria-live="off" but a hidden label.

## time.js (pure, tested)
Export: `formatClock(date, use12h)` → {h, m, s, ampm}; `remaining(endMs, nowMs)` → ms ≥ 0; `formatCountdown(ms)` → "MM:SS" or "H:MM:SS"; `progress(remainingMs, totalMs)` → 0..1; `phase(remainingMs, totalMs)` → "normal" | "warn" (≤20%) | "danger" (≤60 s) | "done". Tests cover edge cases (0, exact boundaries, >1h, 12h midnight/noon).

## Service worker
Cache-first for the app files (versioned cache name), relative paths. Register from app.js.

Do not create files outside this folder. When done, run `npm test` and make sure it passes.
