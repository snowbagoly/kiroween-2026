import { test } from 'node:test';
import assert from 'node:assert/strict';
import fc from 'fast-check';
import { mountBird, nextBirdGap, birdPath, BIRD_GAP_S, BIRD_RETRY_MS } from '../src/office/daylight.js';

// A window with a bird in it, and a timer the test moves by hand.
function setup({ busy = () => false, still = () => false } = {}) {
  const classes = new Set();
  const bird = { style: { setProperty() {} }, classList: { add: (c) => classes.add(c), remove: (c) => classes.delete(c) } };
  const svg = { querySelector: () => bird };
  let timers = [];
  const setTimer = (f, ms) => { const t = { f, ms }; timers.push(t); return t; };
  const clearTimer = (t) => { timers = timers.filter((x) => x !== t); };
  const fire = () => { const t = timers.shift(); t.f(); return t.ms; };
  let flights = 0;
  bird.classList.add = (c) => { classes.add(c); if (c === 'flying') flights++; };
  const b = mountBird(svg, { busy, still, rng: () => 0.5, setTimer, clearTimer });
  return { b, fire, flights: () => flights, timers: () => timers };
}

test('bird: flies now and then, 25 to 70 s apart [design 8]', () => {
  fc.assert(fc.property(fc.double({ min: 0, max: 1, noNaN: true }), (r) => {
    const g = nextBirdGap(r);
    return g >= BIRD_GAP_S[0] && g <= BIRD_GAP_S[1];
  }));
  const { fire, flights } = setup();
  assert.equal(fire(), nextBirdGap(0.5) * 1000);
  assert.equal(flights(), 1);
});

test('bird: never while a letter is keyed or sounding; it waits and tries again', () => {
  let busy = true;
  const { fire, flights } = setup({ busy: () => busy });
  fire();
  assert.equal(flights(), 0);
  busy = false;
  assert.equal(fire(), BIRD_RETRY_MS);
  assert.equal(flights(), 1);
});

test('bird: never with reduced motion, and stop() ends it', () => {
  const { b, fire, flights, timers } = setup({ still: () => true });
  for (let i = 0; i < 5; i++) fire();
  assert.equal(flights(), 0);
  b.stop();
  assert.equal(timers().length, 0);
});

test('bird: crosses the whole window above the marsh, either way', () => {
  fc.assert(fc.property(fc.double({ min: 0, max: 0.999, noNaN: true }), fc.double({ min: 0, max: 1, noNaN: true }), (r1, r2) => {
    const p = birdPath(r1, r2);
    const [a, z] = p.leftToRight ? [p.from, p.to] : [p.to, p.from];
    return a < 0 && z > 200 && p.y >= 40 && p.y + p.dip <= 150;
  }));
});

// The rainbow [R19].
import { mountRainbow, nextRainbowGap, RAINBOW_GAP_S, RAINBOW_MS, RAINBOW_IN_S, RAINBOW_STAY_S, RAINBOW_OUT_S } from '../src/office/daylight.js';
import { drawWindow } from '../src/office/drawings.js';
import { readFileSync } from 'node:fs';

function rainbowSetup({ still = () => false } = {}) {
  const classes = new Set();
  const bow = { classList: { add: (c) => classes.add(c), remove: (c) => classes.delete(c) } };
  let timers = [];
  const setTimer = (f, ms) => { const t = { f, ms }; timers.push(t); return t; };
  const clearTimer = (t) => { timers = timers.filter((x) => x !== t); };
  const fire = () => { const t = timers.shift(); t.f(); return t.ms; };
  const r = mountRainbow({ querySelector: () => bow }, { still, rng: () => 0.5, setTimer, clearTimer });
  return { r, fire, shining: () => classes.has('shining'), timers: () => timers };
}

test('rainbow: every 2 to 5 minutes, in 4 s, 20 s, out 6 s [R19]', () => {
  fc.assert(fc.property(fc.double({ min: 0, max: 1, noNaN: true }), (r) => {
    const g = nextRainbowGap(r);
    return g >= 120 && g <= 300;
  }));
  assert.deepEqual(RAINBOW_GAP_S, [120, 300]);
  assert.deepEqual([RAINBOW_IN_S, RAINBOW_STAY_S, RAINBOW_OUT_S], [4, 20, 6]);
  const { fire, shining, timers } = rainbowSetup();
  assert.equal(shining(), false);
  assert.equal(fire(), nextRainbowGap(0.5) * 1000);
  assert.equal(shining(), true);
  const off = timers().find((t) => t.ms === RAINBOW_MS);
  assert.ok(off, 'it fades after 24 s');
  off.f();
  assert.equal(shining(), false);
  const css = readFileSync(new URL('../src/css/office.css', import.meta.url), 'utf8');
  assert.match(css, /\.window-rainbow \{ opacity: 0; transition: opacity 6s/);
  assert.match(css, /\.window-rainbow\.shining \{[^}]*transition-duration: 4s/);
});

test('rainbow: never with less motion, and none after stop', () => {
  const { fire, shining, r, timers } = rainbowSetup({ still: () => true });
  fire();
  assert.equal(shining(), false);
  assert.equal(timers().length, 1, 'it looks again later');
  r.stop();
  assert.equal(timers().length, 0);
});

test('window: the rainbow sits behind the clouds, and flowers grow in the marsh, by day only', () => {
  const { body } = drawWindow({ id: 'w' });
  const at = (s) => body.indexOf(s);
  assert.ok(at('window-rainbow') > 0 && at('window-rainbow') < at('window-clouds'));
  assert.match(body, /class="day-only window-rainbow"/);
  assert.match(body, /class="day-only window-flowers"/);
  assert.ok((body.match(/<circle/g) ?? []).length > 60);
});
