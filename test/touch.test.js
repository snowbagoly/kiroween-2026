import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPressReader } from '../src/input/keyboard.js';
import { attachPointer } from '../src/input/pointer.js';

// A fake key area and a fake clock, so the tests drive touches and time [R15.1, R15.4].
function harness(opts) {
  let now = 0;
  const log = [];
  const reader = createPressReader({
    clock: { now: () => now },
    setTimer: () => 1,
    clearTimer: () => {},
    onPressStart: () => log.push('start'),
    onPressEnd: (e) => log.push(e.cancelled ? 'cancel' : 'end'),
    onSymbol: ({ symbol }) => log.push(symbol),
  });
  const listeners = {};
  const captured = [];
  const target = {
    addEventListener: (n, f) => { listeners[n] = f; },
    removeEventListener: (n) => { delete listeners[n]; },
    setPointerCapture: (id) => captured.push(id),
  };
  let prevented = 0;
  const fire = (name, e = {}) => listeners[name]?.({ pointerId: 1, button: 0, preventDefault: () => prevented++, ...e });
  const off = attachPointer(target, reader, opts);
  return { reader, log, fire, listeners, captured, off, wait: (ms) => { now += ms; }, prevented: () => prevented };
}

test('touch: a short touch is a dot, a long one a dash', () => {
  const h = harness();
  h.fire('pointerdown'); h.wait(80); h.fire('pointerup');
  h.fire('pointerdown'); h.wait(400); h.fire('pointerup');
  assert.deepEqual(h.log, ['start', 'end', '.', 'start', 'end', '-']);
});

test('touch: the key holds the finger and blocks scroll, zoom and the context menu', () => {
  const h = harness();
  h.fire('pointerdown', { pointerId: 7 });
  assert.deepEqual(h.captured, [7]);
  h.fire('contextmenu');
  h.fire('pointerup', { pointerId: 7 });
  assert.equal(h.prevented(), 3);
});

test('touch: a second finger is ignored', () => {
  const h = harness();
  h.fire('pointerdown', { pointerId: 1 });
  h.fire('pointerdown', { pointerId: 2 });
  h.fire('pointerup', { pointerId: 2 });
  assert.equal(h.reader.pressing, true);
  h.wait(80);
  h.fire('pointerup', { pointerId: 1 });
  assert.deepEqual(h.log, ['start', 'end', '.']);
});

test('touch: a cancelled touch never leaves the key stuck', () => {
  const h = harness();
  h.fire('pointerdown'); h.fire('pointercancel');
  assert.equal(h.reader.pressing, false);
  h.fire('pointerdown'); h.fire('lostpointercapture');
  assert.equal(h.reader.pressing, false);
  assert.deepEqual(h.log, ['start', 'cancel', 'start', 'cancel']);
});

test('touch: the key does nothing when switched off, or for a right click', () => {
  let on = false;
  const h = harness({ enabled: () => on });
  h.fire('pointerdown');
  on = true;
  h.fire('pointerdown', { button: 2 });
  assert.equal(h.reader.pressing, false);
  assert.deepEqual(h.log, []);
});

test('touch: the listeners can be removed', () => {
  const h = harness();
  h.off();
  assert.deepEqual(Object.keys(h.listeners), []);
});

test('touch: a press is timed by the events, so a busy page does not turn a dot into a dash', () => {
  const h = harness();
  h.fire('pointerdown', { timeStamp: 0 });
  h.wait(400); // the first touch starts the sound and the page is busy
  h.fire('pointerup', { timeStamp: 80 });
  assert.deepEqual(h.log, ['start', 'end', '.']);
});
