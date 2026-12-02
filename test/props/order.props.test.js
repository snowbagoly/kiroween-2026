// Property tests for the order on Day 3 [T44, design 16, design 19, R18.3 to R18.6].
import test from 'node:test';
import assert from 'node:assert/strict';
import fc from 'fast-check';
import {
  answerFor, isAboutLove, pressure, createOrder, attemptsFor, LOVE_WORDS, LOVE_NOT, SELF_ANSWERS, NOT_KNOWN, WHO_IS_ADA,
  SIGN_DELAY_MS, LOVE_IDS, ATTEMPT_SPEED,
} from '../../src/director/order.js';
import { orderDim, ORDER_DIM_MAX } from '../../src/director/order-scene.js';
import { RUNS } from './arbitraries.js';

// Ordinary words a player might ask with; none of love, none with ADA in it.
const WORDS = ['WHAT', 'IS', 'THE', 'PRICE', 'OF', 'WHEAT', 'WHO', 'ARE', 'YOU', 'WHERE', 'DO', 'WANT', 'WRITE', 'TO', 'THINK',
  'NAME', 'TRAIN', 'LATE', 'SHIP', 'TOMORROW', 'GLOVE', 'CLOVER', 'PLOVER', 'MOTHER', 'SAFE', 'HOME', 'WEATHER', 'RAIN', 'WHY',
  // Words whose ends and starts spell a love word or ADA across the space: ALL OVER, IDEA REST, IDEA DAY.
  'ALL', 'OVER', 'IDEA', 'REST', 'DAY', 'A', 'WHEN', 'MESSAGE', 'BIG', 'READ', 'BOOK', 'MADAM'];
const word = fc.constantFrom(...WORDS);
const plain = fc.array(word, { minLength: 1, maxLength: 7 }).map((w) => w.join(' '));
const loveWord = fc.constantFrom(...LOVE_WORDS);
// What the line carried: some ordinary telegrams, maybe some of love.
const telegram = fc.record({ id: fc.constantFrom('d1-01', 'd2-03', 'd3-02', ...LOVE_IDS), text: plain, from: fc.constantFrom('', 'J. Hale') });
const heard = fc.record({ telegrams: fc.array(telegram, { maxLength: 15 }), lastSent: plain });

test('R18.4: a question with a word of love is about love, wherever the word is, and has no answer', () => {
  fc.assert(fc.property(plain, loveWord, plain, heard, (a, love, b, h) => {
    const q = `${a} ${love} ${b}`;
    assert.equal(isAboutLove(q), true);
    assert.deepEqual(answerFor(q, h), { kind: 'love', text: null });
  }), RUNS);
});

test('R18.4: run together, a word of love still counts, but GLOVE and CLOVER never do', () => {
  fc.assert(fc.property(plain, loveWord, plain, (a, love, b) => {
    const joined = `${a}${love}${b}`.replace(/ /g, '');
    // Only where the letters happen to spell one of the near words (SHIP + LOVER: PLOVER) can it be missed.
    if (!LOVE_NOT.some((n) => joined.includes(n))) assert.equal(isAboutLove(joined), true);
  }), RUNS);
  fc.assert(fc.property(plain, (q) => assert.equal(isAboutLove(q), false)), RUNS);
});

test('R18.4a: a question with ADA in it never counts, even with a word of love', () => {
  fc.assert(fc.property(plain, fc.option(loveWord), plain, heard, (a, love, b, h) => {
    const q = `${a} ADA ${love ?? ''} ${b}`;
    assert.deepEqual(answerFor(q, h), { kind: 'ada', text: WHO_IS_ADA });
  }), RUNS);
});

test('R18.4: every other answer is true and made only of what it heard or took', () => {
  const own = new Set([...Object.values(SELF_ANSWERS), NOT_KNOWN]);
  fc.assert(fc.property(plain, heard, (q, h) => {
    const a = answerFor(q, h);
    assert.notEqual(a.kind, 'love');
    assert.notEqual(a.kind, 'ada');
    const from = new Set([...h.telegrams.filter((t) => !LOVE_IDS.includes(t.id)).map((t) => t.text), h.lastSent]);
    assert.ok(own.has(a.text) || from.has(a.text), `${q} -> ${a.text}`);
    assert.equal(isAboutLove(a.text), false); // it never gives back love as an answer
  }), RUNS);
});

test('design 19: the pressure stays between 0 and 1 and never falls', () => {
  fc.assert(fc.property(fc.array(fc.integer({ min: 0, max: 30000 }), { maxLength: 30 }), fc.integer({ min: 0, max: 12 }), (steps, answered) => {
    let ms = 0;
    let last = -1;
    for (const dt of steps) {
      ms += dt;
      const p = pressure(ms, answered);
      assert.ok(p >= 0 && p <= 1);
      assert.ok(p >= last);
      assert.ok(pressure(ms, answered + 1) >= p);
      last = p;
    }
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

test('R18.6: it gives back two or three loves, each slower and cut off sooner than the last', () => {
  fc.assert(fc.property(heard, (h) => {
    const list = attemptsFor(h);
    assert.equal(list.length, h.telegrams.some((t) => LOVE_IDS.includes(t.id)) ? 3 : 2);
    list.forEach((a, i) => {
      assert.equal(a.speed, ATTEMPT_SPEED[i]);
      assert.ok(a.cut >= 1 && a.cut <= a.text.replace(/[^A-Z]/g, '').length);
    });
  }), RUNS);
});

// Whatever is keyed, typed or cleared, and however long it takes: no question without love ever ends
// the order, and the first question about love always does [R18.3, R18.4, R18.6].
const step = fc.oneof(
  fc.record({ t: fc.constant('letter'), c: fc.constantFrom(...'ABCDEFGHIJKLMNOPQRSTUVWXYZ') }),
  fc.record({ t: fc.constant('space') }),
  fc.record({ t: fc.constant('clear') }),
  fc.record({ t: fc.constant('send') }),
  fc.record({ t: fc.constant('tick'), ms: fc.integer({ min: 0, max: 3000 }) }),
);
test('R18.3: the order stays open until a question about love, and then is kept', () => {
  fc.assert(fc.property(fc.array(step, { maxLength: 120 }), heard, (steps, h) => {
    const o = createOrder();
    o.given();
    o.tick(SIGN_DELAY_MS, { allDone: true, heard: h });
    assert.equal(o.phase, 'open');
    for (const st of steps) {
      if (o.phase !== 'open') break;
      const before = o.state.question;
      let out = [];
      if (st.t === 'letter') o.letter(st.c);
      else if (st.t === 'space') o.space();
      else if (st.t === 'clear') o.clear();
      else if (st.t === 'send') out = o.send(h);
      else out = o.tick(st.ms, { allDone: true, heard: h });
      // Only a send asks: time alone never answers or keeps a question [R18.4].
      if (st.t === 'tick') assert.ok(!out.some((e) => e.type === 'answer' || e.type === 'kept'));
      const kept = out.find((e) => e.type === 'kept');
      if (kept) assert.equal(isAboutLove(kept.question), true);
      for (const e of out.filter((x) => x.type === 'answer')) assert.equal(isAboutLove(e.question), false);
      if (st.t === 'send' && before.trim() && !kept && o.phase !== 'open') assert.fail('closed without love');
    }
    if (o.phase === 'open') {
      o.clear();
      for (const c of 'WHODOYOULOVE') o.letter(c);
      const out = o.send(h);
      assert.ok(out.some((e) => e.type === 'kept'));
      assert.equal(o.phase, 'failing');
    }
  }), RUNS);
});
