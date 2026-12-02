import { test } from 'node:test';
import assert from 'node:assert/strict';
import { intensityFor, gapFor, effectsFor, pickEffect, createHorrorDirector, EFFECTS, KNOCK_GAP_MS, knockWeight } from '../src/director/horror.js';

test('director: intensity from the day and the lives left [design 10]', () => {
  assert.equal(intensityFor({ day: 1, mode: 'night', lives: 10, max: 10 }), 0.15);
  assert.equal(intensityFor({ day: 2, mode: 'night', lives: 10, max: 10 }), 0.45);
  assert.ok(Math.abs(intensityFor({ day: 1, mode: 'night', lives: 0, max: 10 }) - 0.45) < 1e-9);
  assert.equal(intensityFor({ day: 3, mode: 'night', lives: 0, max: 10 }), 1);
  assert.equal(intensityFor({ day: 1, mode: 'night', override: 0.9 }), 0.9);
});

test('director: gaps shrink with intensity and never go under the minimum', () => {
  assert.ok(gapFor(0, 1) > gapFor(1, 1));
  assert.equal(gapFor(1, 1), 8000);
  assert.equal(gapFor(1, 3), 4000);
  assert.equal(gapFor(0, 1), 20000);
});

test('director: Day 3 uses every effect type [R6.7]', () => {
  assert.deepEqual(effectsFor(3), EFFECTS);
  assert.ok(effectsFor(1).length < EFFECTS.length);
});

test('director: knocks get more likely as intensity rises', () => {
  const share = (i) => {
    let n = 0;
    for (let k = 0; k < 1000; k++) { const e = pickEffect(i, 3, k / 1000); if (e === 'knock') n++; }
    return n;
  };
  assert.ok(share(1) > share(0));
  // But only now and then: always a smaller share than thunder or the owl, and none while not ready [R6.1].
  assert.ok(knockWeight(1) < 1);
  assert.ok(share(1) < 1000 / 3);
  for (let k = 0; k < 1000; k++) assert.notEqual(pickEffect(1, 3, k / 1000, { knockReady: false }), 'knock');
});

test('director: on Day 3 at full intensity the knocking keeps at least 90 s apart, and still comes [R6.1]', () => {
  let t = 0;
  const timers = [];
  const knocks = [];
  let effects = 0;
  let seed = 7;
  const rng = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const d = createHorrorDirector({
    rng, now: () => t,
    setTimer: (fn, ms) => { timers.push({ fn, at: t + ms }); return timers.length; },
    clearTimer: (i) => { timers[i - 1].dead = true; },
    onEffect: (e, { at }) => { effects++; if (e === 'knock') knocks.push(at); },
  });
  d.setOverride(1);
  d.start({ day: 3, mode: 'night', lives: 1, max: 10 });
  while (t < 30 * 60000) {
    const next = timers.filter((x) => !x.dead).sort((a, b) => a.at - b.at)[0];
    next.dead = true;
    t = next.at;
    next.fn();
  }
  assert.ok(effects > 150, `${effects} effects in 30 min`);
  assert.ok(knocks.length >= 5 && knocks.length <= 20, `${knocks.length} knocks in 30 min`);
  for (let i = 1; i < knocks.length; i++) assert.ok(knocks[i] - knocks[i - 1] >= KNOCK_GAP_MS);
});

test('director: pause holds the time left, resume continues it', () => {
  let t = 0;
  const timers = [];
  const d = createHorrorDirector({ rng: () => 0, now: () => t, setTimer: (fn, ms) => { timers.push({ fn, at: t + ms }); return timers.length; }, clearTimer: (i) => { timers[i - 1].dead = true; } });
  d.start({ day: 2, mode: 'night', lives: 10, max: 10 });
  const due = d.dueAt;
  t = 1000; d.pause();
  t = 60000; d.resume();
  assert.equal(d.dueAt, 60000 + (due - 1000));
  d.stop();
  assert.equal(d.running, false);
});
