// Property tests for the order on Day 3 [T44, T61, design 16, design 19, R18.3 to R18.7].
import test from 'node:test';
import assert from 'node:assert/strict';
import fc from 'fast-check';
import { pressure, createOrder, attemptsFor, listRows, LOVE_IDS, ATTEMPT_SPEED, SIGN_DELAY_MS } from '../../src/director/order.js';
import { ORDER_WORDS } from '../../src/core/message-pool.js';
import { orderDim, ORDER_DIM_MAX } from '../../src/director/order-scene.js';
import { RUNS } from './arbitraries.js';

const WORDS = ORDER_WORDS.map((w) => w.word);
const word = fc.constantFrom(...WORDS);
const telegram = fc.record({ id: fc.constantFrom('d1-01', 'd2-03', 'd3-02', ...LOVE_IDS), text: fc.constantFrom('ALL MY LOVE', 'SAFE HOME', 'YES'), from: fc.constantFrom('', 'J. Finch') });
const heard = fc.record({ telegrams: fc.array(telegram, { maxLength: 15 }), lastSent: fc.constant('YES') });

test('design 19: the pressure stays between 0 and 1 and never falls, and holds [R18.3]', () => {
  fc.assert(fc.property(fc.array(fc.integer({ min: 0, max: 30000 }), { maxLength: 30 }), (steps) => {
    let ms = 0;
    let last = -1;
    for (const dt of steps) {
      ms += dt;
      const p = pressure(ms);
      assert.ok(p >= 0 && p <= 1);
      assert.ok(p >= last);
      last = p;
    }
    assert.equal(pressure(60000), pressure(10 * 60000));
  }), RUNS);
});

test('R18.3: the room darkens in steps, never quite to black', () => {
  fc.assert(fc.property(fc.double({ min: -1, max: 2, noNaN: true }), fc.double({ min: -1, max: 2, noNaN: true }), (a, b) => {
    const [lo, hi] = a <= b ? [a, b] : [b, a];
    assert.ok(orderDim(lo) <= orderDim(hi));
    assert.ok(orderDim(hi) <= ORDER_DIM_MAX && ORDER_DIM_MAX < 1);
    assert.ok(orderDim(hi) >= 0);
  }), RUNS);
});

test('R18.6: it gives back two loves, or three when the sweetheart\'s telegram passed the player\'s hands, each slower and cut sooner', () => {
  fc.assert(fc.property(heard, (h) => {
    const list = attemptsFor(h);
    assert.equal(list.length, h.telegrams.some((t) => LOVE_IDS.includes(t.id)) ? 3 : 2);
    list.forEach((a, i) => {
      assert.equal(a.speed, ATTEMPT_SPEED[i]);
      assert.ok(a.cut >= 1 && a.cut <= a.text.replace(/[^A-Z]/g, '').length);
    });
  }), RUNS);
});

test('R18.4b: the list holds each of the four words once, the same for the same seed, whatever the seed', () => {
  fc.assert(fc.property(fc.integer({ min: 1, max: 1e9 }), (seed) => {
    const rows = listRows(seed);
    assert.deepEqual(rows.map((r) => r.word).sort(), [...WORDS].sort());
    assert.deepEqual(rows, listRows(seed));
    for (const r of rows) assert.equal(r.question, ORDER_WORDS.find((w) => w.word === r.word).question);
  }), RUNS);
});

// Whatever the player clicks, in any order and however long it takes: the list shows exactly when all four
// key words are found; and any pick, once typed, ends the order by its word [R18.4, R18.5, R18.7].
const click = fc.oneof(
  word.map((w) => ({ t: 'word', w })),
  fc.constantFrom('THE', 'STOP', 'IS', 'MOTHER', 'HOMER').map((w) => ({ t: 'word', w })),
  fc.record({ t: fc.constant('open') }), fc.record({ t: fc.constant('close') }),
  fc.record({ t: fc.constant('tick'), ms: fc.integer({ min: 0, max: 5000 }) }),
  word.map((w) => ({ t: 'pick', w })), fc.record({ t: fc.constant('back') }),
);
test('R18.4: the list shows exactly when the four key words are all found, and never otherwise', () => {
  fc.assert(fc.property(fc.array(click, { maxLength: 80 }), fc.integer({ min: 1, max: 1e6 }), (steps, seed) => {
    const o = createOrder({ seed });
    o.given();
    o.tick(SIGN_DELAY_MS, { allDone: true });
    assert.equal(o.phase, 'open');
    const found = new Set();
    for (const st of steps) {
      const before = o.step;
      if (st.t === 'word') { if (before === 'pile' && WORDS.includes(st.w)) found.add(st.w); o.word(st.w); }
      else if (st.t === 'open') o.openPile();
      else if (st.t === 'close') o.closePile();
      else if (st.t === 'pick') o.choose(st.w);
      else if (st.t === 'back') o.back();
      else o.tick(st.ms, { allDone: true });
      assert.equal(o.phase, 'open', 'nothing but a typed question ends it');
      assert.deepEqual(new Set(o.state.found), found);
      if (o.step === 'list' || o.step === 'confirm') assert.equal(found.size, 4);
      if (found.size < 4) assert.ok(!['list', 'confirm'].includes(o.step));
    }
  }), RUNS);
});

test('R18.5, R18.7: any word but LOVE ends in the loss, LOVE in the failed answers; a try is never marked', () => {
  fc.assert(fc.property(word, heard, fc.integer({ min: 1, max: 1e6 }), (w, h, seed) => {
    const o = createOrder({ seed });
    o.given();
    o.tick(SIGN_DELAY_MS, { allDone: true });
    o.findAll();
    assert.deepEqual(o.choose(w).map((e) => e.type), ['pick']);
    o.back();
    assert.equal(o.step, 'list');
    assert.deepEqual(o.state.rows.map((r) => r.word), listRows(seed).map((r) => r.word), 'the same list after No');
    o.choose(w);
    assert.equal(o.confirm()[0].question, ORDER_WORDS.find((x) => x.word === w).question);
    const out = o.asked(h);
    if (w === 'LOVE') { assert.equal(o.phase, 'failing'); assert.ok(out.some((e) => e.type === 'kept')); }
    else {
      assert.equal(o.phase, 'lost');
      assert.equal(out.find((e) => e.type === 'lost').answer, ORDER_WORDS.find((x) => x.word === w).answer);
      o.retry();
      assert.deepEqual([o.phase, o.step], ['open', 'list']);
      assert.deepEqual(o.state.found, WORDS, 'the four words stay found');
      assert.deepEqual(o.state.rows.map((r) => r.word), listRows(seed).map((r) => r.word), 'the same list again');
    }
  }), RUNS);
});
