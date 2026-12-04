import { test } from 'node:test';
import assert from 'node:assert/strict';
import fc from 'fast-check';
import { accuracyOf, wpmOf, createStats } from '../../src/core/stats.js';
import { RUNS } from './arbitraries.js';

const count = fc.integer({ min: 0, max: 10000 });
const ms = fc.integer({ min: 0, max: 60 * 60 * 1000 });

test('R8.1: accuracy is always 0 to 100 and nothing is ever NaN', () => {
  fc.assert(fc.property(count, count, ms, (ok, bad, t) => {
    const a = accuracyOf(ok, bad);
    const w = wpmOf(ok, t);
    assert.ok(a >= 0 && a <= 100);
    assert.ok(Number.isFinite(a) && Number.isFinite(w) && w >= 0);
  }), RUNS);
});

test('R8.1: a random day of play gives a clean summary', () => {
  const ev = fc.array(fc.record({ kind: fc.constantFrom('input', 'ok', 'bad', 'done'), gap: fc.integer({ min: 0, max: 5000 }) }), { maxLength: 100 });
  fc.assert(fc.property(ev, (list) => {
    const s = createStats();
    let t = 0;
    for (const e of list) {
      t += e.gap;
      if (e.kind === 'input') s.input(t);
      else if (e.kind === 'ok') s.letterOk(t);
      else if (e.kind === 'bad') s.mistake(t);
      else s.messageDone();
    }
    const r = s.summary(3);
    for (const v of Object.values(r)) if (typeof v === 'number') assert.ok(Number.isFinite(v));
    assert.ok(r.accuracy >= 0 && r.accuracy <= 100);
    assert.ok(r.longestStreak <= r.lettersCorrect);
    assert.ok(r.activeMs <= t);
  }), RUNS);
});
