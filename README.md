# Staywake

A flip clock for your phone that keeps the screen awake, plus a countdown timer whose edge border drains as time runs out. Prop the phone on your desk, start a session, and don't touch it again until the chime.

**Live:** https://sonnyxly.github.io/staywake/

## Features

- **Clock mode:** split-flap HH:MM with seconds, 24h/12h, date.
- **Countdown mode:** big flip digits, presets (5/15/25/50 min) or custom minutes, Start/Pause/Reset. A border around the screen edge drains with the time left, turning amber at 20% and pulsing red in the last minute. At 00:00 there is a soft chime, a vibration and a border flash.
- **Keeps the screen on honestly:** uses the [Screen Wake Lock API](https://developer.mozilla.org/docs/Web/API/Screen_Wake_Lock_API), not a hidden looping video or audio. A status dot always shows whether the lock is held.
- **Light on battery:** one tick per second aligned to the clock, no animation loops, ticking stops while the tab is hidden, pure black background for OLED.
- **Installable and offline:** add it to your home screen and it works with no connection.
- Survives reloads (the countdown is timestamp-based), respects `prefers-reduced-motion`, Dim and Fullscreen toggles. Press **M** to switch modes.

## Browser support

Wake Lock works in current Chrome, Edge, Samsung Internet and Safari (iOS 16.4+). **Full screen on iPhone:** iPhone browsers don't let websites go full screen, so tap **Full screen** and follow the steps: Share → Add to Home Screen, then open Staywake from its icon. It runs with no browser bars. Android and desktop browsers go full screen straight from the button.

Where Wake Lock isn't available, the clock still runs and the status says "Not supported", so you can raise your phone's auto-lock time instead.

## Privacy

No accounts, no analytics, no network calls beyond loading the page. Settings and the running countdown live only in your browser's `localStorage`.

## Run locally

Plain HTML/CSS/JS: no framework, no build step, no dependencies. Serve the folder over http (ES modules and the service worker don't work from `file://`):

```
npx serve .
# or
python -m http.server
```

## Tests

```
npm test
```

Time and countdown logic lives in `time.js` (pure, no DOM) and is tested with Node's built-in test runner. DOM and browser-API code is in `app.js`.

## Contributing

Issues and pull requests are welcome. Keep it simple: the time display is the product, so features that compete with it are likely to be declined.

- Put new time/countdown maths in `time.js` with tests in `test/time.test.js`.
- Keep asset paths relative (`./…`); the site is served under `/staywake/`.
- If you add a file the app needs, add it to `FILES` in `sw.js` and bump `CACHE`.
- No `requestAnimationFrame` loops or fast intervals: battery use is a core requirement.

CI runs `npm test` on every push and pull request, and deploys `main` to GitHub Pages.

## License

[MIT](LICENSE)
