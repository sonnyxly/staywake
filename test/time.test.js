import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { formatClock, remaining, formatCountdown, progress, phase } from '../time.js';

const at = (h, m, s) => new Date(2026, 0, 15, h, m, s);

describe('formatClock', () => {
  it('24h: midnight, noon, afternoon, end of day', () => {
    assert.deepEqual(formatClock(at(0, 0, 0)), { h: '00', m: '00', s: '00', ampm: '' });
    assert.deepEqual(formatClock(at(12, 0, 0)), { h: '12', m: '00', s: '00', ampm: '' });
    assert.deepEqual(formatClock(at(15, 7, 9)), { h: '15', m: '07', s: '09', ampm: '' });
    assert.deepEqual(formatClock(at(23, 59, 59)), { h: '23', m: '59', s: '59', ampm: '' });
  });

  it('12h: midnight is 12 AM', () => {
    assert.deepEqual(formatClock(at(0, 0, 0), true), { h: '12', m: '00', s: '00', ampm: 'AM' });
  });

  it('12h: morning', () => {
    assert.deepEqual(formatClock(at(1, 5, 9), true), { h: '01', m: '05', s: '09', ampm: 'AM' });
    assert.deepEqual(formatClock(at(11, 59, 59), true), { h: '11', m: '59', s: '59', ampm: 'AM' });
  });

  it('12h: noon is 12 PM', () => {
    assert.deepEqual(formatClock(at(12, 0, 0), true), { h: '12', m: '00', s: '00', ampm: 'PM' });
  });

  it('12h: afternoon and 11:59 PM', () => {
    assert.deepEqual(formatClock(at(13, 30, 0), true), { h: '01', m: '30', s: '00', ampm: 'PM' });
    assert.deepEqual(formatClock(at(23, 59, 59), true), { h: '11', m: '59', s: '59', ampm: 'PM' });
  });
});

describe('remaining', () => {
  it('returns positive difference', () => {
    assert.equal(remaining(10_000, 4_000), 6_000);
  });
  it('is 0 at the exact boundary', () => {
    assert.equal(remaining(5_000, 5_000), 0);
  });
  it('never goes negative', () => {
    assert.equal(remaining(1_000, 9_000), 0);
  });
  it('is 0 for non-finite input', () => {
    assert.equal(remaining(NaN, 1), 0);
    assert.equal(remaining(undefined, 1), 0);
  });
});

describe('formatCountdown', () => {
  it('formats zero', () => {
    assert.equal(formatCountdown(0), '00:00');
  });
  it('rounds partial seconds up', () => {
    assert.equal(formatCountdown(1), '00:01');
    assert.equal(formatCountdown(500), '00:01');
    assert.equal(formatCountdown(1_000), '00:01');
    assert.equal(formatCountdown(1_001), '00:02');
  });
  it('formats seconds and minutes', () => {
    assert.equal(formatCountdown(59_000), '00:59');
    assert.equal(formatCountdown(60_000), '01:00');
    assert.equal(formatCountdown(3_599_000), '59:59');
  });
  it('switches to H:MM:SS at exactly one hour', () => {
    assert.equal(formatCountdown(3_599_001), '1:00:00');
    assert.equal(formatCountdown(3_600_000), '1:00:00');
  });
  it('formats more than one hour', () => {
    assert.equal(formatCountdown(3_661_000), '1:01:01');
    assert.equal(formatCountdown(36_000_000), '10:00:00');
  });
  it('clamps negative and invalid input', () => {
    assert.equal(formatCountdown(-5_000), '00:00');
    assert.equal(formatCountdown(NaN), '00:00');
  });
});

describe('progress', () => {
  it('is 0 when nothing remains', () => {
    assert.equal(progress(0, 1000), 0);
    assert.equal(progress(-50, 1000), 0);
  });
  it('is 1 when full or overflowing', () => {
    assert.equal(progress(1000, 1000), 1);
    assert.equal(progress(2000, 1000), 1);
  });
  it('is proportional in between', () => {
    assert.equal(progress(500, 1000), 0.5);
    assert.equal(progress(200, 1000), 0.2);
  });
  it('is 0 when total is 0 or negative', () => {
    assert.equal(progress(500, 0), 0);
    assert.equal(progress(500, -1), 0);
  });
});

describe('phase', () => {
  const total = 600_000; // 10 min
  it('is done at zero or below', () => {
    assert.equal(phase(0, total), 'done');
    assert.equal(phase(-1, total), 'done');
  });
  it('is danger within the last 60 s (inclusive)', () => {
    assert.equal(phase(1, total), 'danger');
    assert.equal(phase(60_000, total), 'danger');
  });
  it('is warn just above 60 s up to 20% (inclusive)', () => {
    assert.equal(phase(60_001, total), 'warn');
    assert.equal(phase(120_000, total), 'warn');
  });
  it('is normal above 20%', () => {
    assert.equal(phase(120_001, total), 'normal');
    assert.equal(phase(total, total), 'normal');
  });
  it('danger takes precedence for short timers', () => {
    assert.equal(phase(60_000, 60_000), 'danger');
    assert.equal(phase(30_000, 60_000), 'danger');
  });
  it('is done when total is invalid', () => {
    assert.equal(phase(1000, 0), 'done');
  });
});
