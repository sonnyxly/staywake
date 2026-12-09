// Pure time logic for Staywake. No DOM access.

const pad2 = (n) => String(n).padStart(2, '0');

/**
 * Split a Date into zero-padded clock parts.
 * @param {Date} date
 * @param {boolean} [use12h]
 * @returns {{h: string, m: string, s: string, ampm: string}}
 */
export function formatClock(date, use12h = false) {
  const hours = date.getHours();
  const m = pad2(date.getMinutes());
  const s = pad2(date.getSeconds());
  if (use12h) {
    return { h: pad2(hours % 12 || 12), m, s, ampm: hours < 12 ? 'AM' : 'PM' };
  }
  return { h: pad2(hours), m, s, ampm: '' };
}

/** Milliseconds left until endMs (never negative). */
export function remaining(endMs, nowMs) {
  const diff = endMs - nowMs;
  return Number.isFinite(diff) ? Math.max(0, diff) : 0;
}

/** "MM:SS", or "H:MM:SS" when at least one hour. Partial seconds round up. */
export function formatCountdown(ms) {
  const clamped = Number.isFinite(ms) ? Math.max(0, ms) : 0;
  const total = Math.ceil(clamped / 1000);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  if (total >= 3600) return `${hours}:${pad2(minutes)}:${pad2(seconds)}`;
  return `${pad2(minutes)}:${pad2(seconds)}`;
}

/** Fraction of time remaining, 0..1. */
export function progress(remainingMs, totalMs) {
  if (!(totalMs > 0) || !(remainingMs > 0)) return 0;
  if (remainingMs >= totalMs) return 1;
  return remainingMs / totalMs;
}

/** "normal" | "warn" (<= 20%) | "danger" (<= 60 s) | "done" */
export function phase(remainingMs, totalMs) {
  if (!(remainingMs > 0) || !(totalMs > 0)) return 'done';
  if (remainingMs <= 60_000) return 'danger';
  if (remainingMs * 5 <= totalMs) return 'warn';
  return 'normal';
}
