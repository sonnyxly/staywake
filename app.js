import { formatClock, remaining, formatCountdown, progress, phase } from './time.js';

const $ = (id) => document.getElementById(id);
const STORAGE_KEY = 'staywake:v1';
const MAX_MINUTES = 999;
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ------------------------------------------------------------------ state */
const defaults = () => ({
  mode: 'clock',
  use12h: false,
  dim: false,
  totalMs: 25 * 60_000,
  endMs: null,      // set while the countdown is running
  pausedMs: 25 * 60_000, // remaining time while not running
});
let state = loadState();

function loadState() {
  const base = defaults();
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (!raw || typeof raw !== 'object') return base;
    const num = (v) => typeof v === 'number' && Number.isFinite(v);
    if (raw.mode === 'clock' || raw.mode === 'countdown') base.mode = raw.mode;
    base.use12h = raw.use12h === true;
    base.dim = raw.dim === true;
    if (num(raw.totalMs) && raw.totalMs >= 1000 && raw.totalMs <= MAX_MINUTES * 60_000) {
      base.totalMs = raw.totalMs;
      base.pausedMs = base.totalMs;
    }
    if (num(raw.pausedMs) && raw.pausedMs >= 0 && raw.pausedMs <= base.totalMs) base.pausedMs = raw.pausedMs;
    if (num(raw.endMs)) {
      if (raw.endMs > Date.now()) {
        base.endMs = raw.endMs;
      } else {
        base.endMs = null; // finished while the page was closed
        base.pausedMs = 0;
      }
    }
  } catch {
    /* storage unavailable or corrupt: use defaults */
  }
  return base;
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* ignore */
  }
}

/* -------------------------------------------------------------- flip cards */
function createCard() {
  const card = document.createElement('span');
  card.className = 'flip-card';
  card.innerHTML =
    '<span class="half top"><span></span></span>' +
    '<span class="half bottom"><span></span></span>' +
    '<span class="flap"><span class="flap-front"><span></span></span>' +
    '<span class="flap-back"><span></span></span></span>';
  card._top = card.querySelector('.half.top > span');
  card._bottom = card.querySelector('.half.bottom > span');
  card._front = card.querySelector('.flap-front > span');
  card._back = card.querySelector('.flap-back > span');
  card._flap = card.querySelector('.flap');
  card._cur = '';
  card._onEnd = null;
  return card;
}

function paintCard(card, ch) {
  card._top.textContent = ch;
  card._bottom.textContent = ch;
  card._front.textContent = ch;
  card._back.textContent = ch;
}

function finishFlip(card) {
  if (card._onEnd) {
    card._flap.removeEventListener('animationend', card._onEnd);
    card._onEnd = null;
  }
  card.classList.remove('flipping');
  paintCard(card, card._cur);
}

function updateCard(card, next, animate) {
  if (card._cur === next && !card.classList.contains('flipping')) return;
  if (card.classList.contains('flipping')) finishFlip(card);
  const prev = card._cur;
  if (prev === next) return;
  card._cur = next;
  if (!animate || prev === '' || reducedMotion()) {
    paintCard(card, next);
    return;
  }
  card._top.textContent = next;
  card._back.textContent = next;
  card._front.textContent = prev;
  card._bottom.textContent = prev;
  void card.offsetWidth; // restart the animation cleanly
  card._onEnd = () => finishFlip(card);
  card._flap.addEventListener('animationend', card._onEnd, { once: true });
  card.classList.add('flipping');
}

function ensureCards(group, count) {
  while (group.children.length > count) group.lastElementChild.remove();
  while (group.children.length < count) group.appendChild(createCard());
}

function setDigits(group, text, animate) {
  ensureCards(group, text.length);
  for (let i = 0; i < text.length; i++) updateCard(group.children[i], text[i], animate);
}

/* ---------------------------------------------------------------- elements */
const el = {
  body: document.body,
  clockView: $('clock-view'),
  cdView: $('countdown-view'),
  modeBtn: $('mode-btn'),
  dimBtn: $('dim-btn'),
  fsBtn: $('fullscreen-btn'),
  fsHelp: $('fs-help'),
  formatBtn: $('format-btn'),
  ampm: $('ampm-badge'),
  date: $('date-text'),
  clkH: $('clk-h'), clkM: $('clk-m'), clkS: $('clk-s'),
  cdDisplay: $('cd-display'),
  cdHoursGroup: $('cd-hours-group'),
  cdH: $('cd-h'), cdM: $('cd-m'), cdS: $('cd-s'),
  srLabel: $('countdown-sr-label'),
  chips: Array.from(document.querySelectorAll('.chip')),
  custom: $('custom-min'),
  startBtn: $('start-btn'),
  pauseBtn: $('pause-btn'),
  resetBtn: $('reset-btn'),
  edge: $('edge'),
  rect: $('edge-rect'),
  wake: $('wake-status'),
  wakeLabel: $('wake-label'),
};

/* -------------------------------------------------------------------- tick */
let timer = null;
let layoutKey = '';   // forces non-animated render after a layout/mode change
let lastDate = '';

function schedule() {
  clearTimeout(timer);
  timer = null;
  if (document.hidden) return;
  timer = setTimeout(tick, 1000 - (Date.now() % 1000));
}

function tick() {
  render(Date.now(), true);
  schedule();
}

function render(now, animate) {
  if (state.mode === 'clock') renderClock(now, animate);
  else renderCountdown(now, animate);
}

function renderClock(now, animate) {
  const d = new Date(now);
  const c = formatClock(d, state.use12h);
  const key = `clock${state.use12h}`;
  const anim = animate && layoutKey === key;
  layoutKey = key;
  setDigits(el.clkH, c.h, anim);
  setDigits(el.clkM, c.m, anim);
  setDigits(el.clkS, c.s, anim);
  el.ampm.textContent = c.ampm;
  const dateText = d.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
  if (dateText !== lastDate) {
    lastDate = dateText;
    el.date.textContent = dateText;
  }
}

/* --------------------------------------------------------------- countdown */
const running = () => state.endMs !== null;
let lastSr = '';

function renderCountdown(now, animate) {
  let rem = running() ? remaining(state.endMs, now) : state.pausedMs;
  let justDone = false;
  if (running() && rem === 0) {
    state.endMs = null;
    state.pausedMs = 0;
    saveState();
    justDone = true;
    updateButtons();
  }

  const text = formatCountdown(rem);
  const parts = text.split(':');
  const hasHours = parts.length === 3;
  const key = `cd${parts.map((p) => p.length).join('-')}`;
  const anim = animate && layoutKey === key;
  layoutKey = key;

  el.cdDisplay.classList.toggle('has-hours', hasHours);
  el.cdHoursGroup.hidden = !hasHours;
  if (hasHours) setDigits(el.cdH, parts[0], anim);
  setDigits(el.cdM, parts[hasHours ? 1 : 0], anim);
  setDigits(el.cdS, parts[hasHours ? 2 : 1], anim);

  const sr = `Countdown timer, ${text} remaining`;
  if (sr !== lastSr) {
    lastSr = sr;
    el.srLabel.textContent = sr;
  }

  // Aim the border at where the time will be one second from now so the 1s linear transition tracks real time.
  const target = running() ? Math.max(0, rem - 1000) : rem;
  setEdge(progress(target, state.totalMs), phase(rem, state.totalMs), !anim);

  if (justDone) onComplete();
}

function setEdge(p, ph, instant) {
  const rect = el.rect;
  if (instant) rect.classList.remove('smooth');
  rect.style.strokeDashoffset = String(Math.round(1000 * (1 - p) * 10) / 10);
  rect.dataset.phase = ph;
  if (instant) {
    void rect.getBoundingClientRect();
    rect.classList.add('smooth');
  }
}

function sizeEdge() {
  const w = Math.max(0, window.innerWidth - 8);
  const h = Math.max(0, window.innerHeight - 8);
  el.rect.setAttribute('width', String(w));
  el.rect.setAttribute('height', String(h));
}

let flashTimer = null;
function flashEdge() {
  clearTimeout(flashTimer);
  el.rect.classList.remove('flash-done');
  void el.rect.getBoundingClientRect();
  el.rect.classList.add('flash-done');
  flashTimer = setTimeout(() => el.rect.classList.remove('flash-done'), 1450);
}

function onComplete() {
  flashEdge();
  try {
    if (typeof navigator.vibrate === 'function') navigator.vibrate([200, 100, 200]);
  } catch {
    /* ignore */
  }
  chime();
}

function chime() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const t0 = ctx.currentTime + 0.02;
    [[880, 0], [1318.51, 0.32]].forEach(([freq, offset]) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const t = t0 + offset;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.18, t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.65);
    });
    setTimeout(() => ctx.close().catch(() => {}), 1300);
  } catch {
    /* audio unavailable */
  }
}

function updateButtons() {
  const isRunning = running();
  el.startBtn.disabled = isRunning;
  el.pauseBtn.disabled = !isRunning;
  el.resetBtn.disabled = !isRunning && state.pausedMs === state.totalMs;
  const mins = state.totalMs / 60_000;
  el.chips.forEach((chip) => {
    chip.setAttribute('aria-pressed', String(Number(chip.dataset.minutes) === mins));
  });
}

function setDuration(minutes) {
  state.totalMs = minutes * 60_000;
  state.pausedMs = state.totalMs;
  state.endMs = null;
  saveState();
  updateButtons();
  renderNow(false);
}

function parseCustom() {
  const v = Number(el.custom.value);
  if (!el.custom.value || !Number.isFinite(v)) return null;
  const m = Math.floor(v);
  return m >= 1 && m <= MAX_MINUTES ? m : null;
}

function start() {
  if (running()) return;
  const custom = parseCustom();
  if (custom !== null && (state.pausedMs === state.totalMs || state.pausedMs === 0) && custom * 60_000 !== state.totalMs) {
    state.totalMs = custom * 60_000;
    state.pausedMs = state.totalMs;
  }
  if (state.pausedMs <= 0) state.pausedMs = state.totalMs;
  state.endMs = Date.now() + state.pausedMs;
  saveState();
  updateButtons();
  renderNow(true);
}

function pause() {
  if (!running()) return;
  state.pausedMs = remaining(state.endMs, Date.now());
  state.endMs = null;
  saveState();
  updateButtons();
  renderNow(true);
}

function reset() {
  state.endMs = null;
  state.pausedMs = state.totalMs;
  saveState();
  updateButtons();
  renderNow(false);
}

function renderNow(animate) {
  render(Date.now(), animate);
}

/* ------------------------------------------------------------------- modes */
function applyMode(animate) {
  const isClock = state.mode === 'clock';
  el.body.dataset.mode = state.mode;
  el.clockView.hidden = !isClock;
  el.cdView.hidden = isClock;
  el.edge.toggleAttribute('hidden', isClock); // SVG has no .hidden property
  el.modeBtn.textContent = isClock ? 'Countdown' : 'Clock';
  el.modeBtn.setAttribute('aria-label', isClock ? 'Switch to countdown mode (M)' : 'Switch to clock mode (M)');
  layoutKey = '';
  renderNow(animate);
}

function toggleMode() {
  state.mode = state.mode === 'clock' ? 'countdown' : 'clock';
  saveState();
  applyMode(false);
}

function applyFormat() {
  el.formatBtn.textContent = state.use12h ? '24h' : '12h';
  el.formatBtn.setAttribute('aria-label', state.use12h ? 'Switch to 24-hour time' : 'Switch to 12-hour time');
}

function applyDim() {
  el.body.classList.toggle('is-dimmed', state.dim);
  el.dimBtn.setAttribute('aria-pressed', String(state.dim));
}

/* --------------------------------------------------------------- wake lock */
let sentinel = null;
let wakePending = false;
const wakeSupported = 'wakeLock' in navigator;

function setWakeUI(kind) {
  const labels = {
    awake: 'Awake',
    idle: 'Tap to keep awake',
    unsupported: 'Not supported on this browser',
  };
  el.wake.dataset.state = kind;
  el.wakeLabel.textContent = labels[kind];
}

async function requestWake() {
  if (!wakeSupported || sentinel || wakePending || document.hidden) return;
  wakePending = true;
  try {
    const s = await navigator.wakeLock.request('screen');
    sentinel = s;
    s.addEventListener('release', () => {
      if (sentinel === s) sentinel = null;
      setWakeUI('idle');
    });
    setWakeUI('awake');
  } catch {
    setWakeUI('idle'); // not allowed yet (needs a gesture), low battery, etc.
  } finally {
    wakePending = false;
  }
}

/* ---------------------------------------------------------------- fullscreen */
const fsEnabled = () => document.fullscreenEnabled || document.webkitFullscreenEnabled;
const fsElement = () => document.fullscreenElement || document.webkitFullscreenElement;

// Installed to the Home Screen: already running without browser bars.
const isInstalled = () =>
  navigator.standalone === true ||
  matchMedia('(display-mode: standalone)').matches ||
  matchMedia('(display-mode: fullscreen)').matches;

// iPhone browsers have no Fullscreen API for pages (Apple allows it for video only),
// so the button explains how to install instead.
function showFullscreenHelp() {
  const d = el.fsHelp;
  const isApple = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (!isApple) {
    $('fs-help-steps').innerHTML =
      '<li>Open the browser menu (<strong>⋮</strong>).</li>' +
      '<li>Choose <strong>Add to Home screen</strong> or <strong>Install app</strong>.</li>' +
      '<li>Open Staywake from the new icon.</li>';
  }
  if (typeof d.showModal === 'function') d.showModal();
  else d.setAttribute('open', '');
}

function toggleFullscreen() {
  if (!fsEnabled()) {
    showFullscreenHelp();
    return;
  }
  try {
    if (fsElement()) {
      (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    } else {
      const root = document.documentElement;
      const p = (root.requestFullscreen || root.webkitRequestFullscreen).call(root);
      if (p && p.catch) p.catch(() => {});
    }
  } catch {
    /* ignore */
  }
}

function syncFullscreen() {
  el.fsBtn.setAttribute('aria-pressed', String(!!fsElement()));
}

/* ------------------------------------------------------------------- wiring */
el.modeBtn.addEventListener('click', toggleMode);
el.formatBtn.addEventListener('click', () => {
  state.use12h = !state.use12h;
  saveState();
  applyFormat();
  renderNow(false);
});
el.dimBtn.addEventListener('click', () => {
  state.dim = !state.dim;
  saveState();
  applyDim();
});
el.fsBtn.addEventListener('click', toggleFullscreen);
el.startBtn.addEventListener('click', start);
el.pauseBtn.addEventListener('click', pause);
el.resetBtn.addEventListener('click', reset);
el.wake.addEventListener('click', requestWake);

el.chips.forEach((chip) =>
  chip.addEventListener('click', () => {
    el.custom.value = '';
    setDuration(Number(chip.dataset.minutes));
  })
);
el.custom.addEventListener('change', () => {
  const m = parseCustom();
  if (m !== null) setDuration(m);
});
el.custom.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    const m = parseCustom();
    if (m !== null) {
      setDuration(m);
      el.custom.blur();
    }
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key !== 'm' && e.key !== 'M') return;
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const t = e.target;
  if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
  toggleMode();
});

// Browsers may require a gesture before granting a wake lock.
['pointerdown', 'keydown', 'click'].forEach((type) =>
  document.addEventListener(type, () => { if (!sentinel) requestWake(); }, { passive: true })
);

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    clearTimeout(timer);
    timer = null;
  } else {
    renderNow(false);
    schedule();
    requestWake();
  }
});

window.addEventListener('resize', sizeEdge);
document.addEventListener('fullscreenchange', syncFullscreen);
document.addEventListener('webkitfullscreenchange', syncFullscreen);

/* --------------------------------------------------------------------- init */
if (!wakeSupported) {
  setWakeUI('unsupported');
  el.wake.disabled = true;
} else {
  setWakeUI('idle');
}
// Hide the button only when installed and the API can't do more (e.g. iPhone Home Screen app).
if (isInstalled() && !fsEnabled()) el.fsBtn.hidden = true;

sizeEdge();
applyFormat();
applyDim();
updateButtons();
applyMode(false);
schedule();
requestWake();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
