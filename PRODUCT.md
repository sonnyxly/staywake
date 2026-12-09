# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Anyone: Staywake is a public product, and a stranger opening the link should understand it right away. The main users are people doing focused work: studying in timed blocks (Pomodoro-style) and deep-work sessions. Typically the phone is propped on a desk within sight and stays on for the length of the session.

## Product Purpose

A phone web app that keeps the screen awake while showing a flip clock, plus a countdown for timed work sessions. It exists so the phone can sit on the desk as a timer without dimming or locking mid-session. Success means the user sets a duration, starts it, and doesn't touch the phone again until the timer ends.

## Positioning

It keeps the screen awake without tricks: it uses the Screen Wake Lock API rather than silent video or audio loops, so it is honest about battery use. It installs as an offline app from a single URL, with no account, no app store and no dependencies.

## Operating Context

- Phone in portrait or landscape on a desk, often several feet away. The countdown has to be readable at a glance, and an edge border that drains as time runs out shows progress in peripheral vision.
- Sessions last anywhere from 5 to 50 minutes (presets), or a custom length of up to 999 minutes. When the timer ends it plays a soft chime, vibrates and flashes the border.
- Also used on desktop browsers. M switches between clock and countdown.
- Installed to the home screen as a PWA, and expected to work with no connection.

## Capabilities and Constraints

- Two modes, clock (24h/12h, date) and countdown (presets, custom minutes, Start/Pause/Reset), plus Dim and Fullscreen.
- The countdown is based on timestamps and survives a page reload, because its state is saved in localStorage.
- Wake-lock status is always shown: awake, tap to keep awake, or not supported.
- Implementation constraints carried over from the original build spec (current practice, not confirmed as non-negotiable): no framework, build step or dependencies; served from GitHub Pages under `/staywake/` with relative paths; one tick per second, aligned to the clock, that stops while the tab is hidden; pure black background for OLED screens.
- Undecided: which browsers are officially supported; whether the product will ever add features beyond clock and countdown.

## Brand Commitments

- Name: **Staywake**.
- Binding: **simplicity**. The time display is the product, and controls stay few and quiet.
- Binding: **works offline**. Once loaded or installed, the app must keep working with no network.

## Evidence on Hand

- Live app: https://sonnyxly.github.io/staywake/
- Icon: `icon.svg` (plus `apple-touch-icon.png` for iOS).
- No testimonials, user counts or reviews exist. Don't invent any.

## Product Principles

1. **Set it and forget it.** Every session should need one tap to start and nothing else until the chime.
2. **Readable from across the desk.** Time and progress have to be legible at a glance and from a distance.
3. **Simple over featureful.** Reject additions that compete with the time display.
4. **Trustworthy offline.** The app never depends on the network once installed.
5. **Honest wake lock.** Keep the screen on through the platform API, and tell the user plainly when that isn't possible.

## Accessibility & Inclusion

`prefers-reduced-motion` is respected (flips and pulses switch instantly). Controls have labels, visible focus rings and touch targets of at least 44 px. The countdown has a label for screen readers but doesn't announce every second.
