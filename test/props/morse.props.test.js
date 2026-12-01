import { test } from 'node:test';
import assert from 'node:assert/strict';
import fc from 'fast-check';
import { encode, decode, classifyPress, decodePresses, wantedSymbol, pressLine, meterFill, NEAR_LINE, MAX_SYMBOLS } from '../../src/core/morse.js';
import { createPressReader } from '../../src/input/keyboard.js';
import { RUNS, letter, pressMs, pressList, junk } from './arbitraries.js';

test('R3.4: encode then decode gives the same letter', () => {
  fc.assert(fc.property(letter, (l) => decode(encode(l)) === l), RUNS);
});

test('R3: random presses never throw, and patterns over 4 symbols are always wrong', () => {
  fc.assert(fc.property(pressList, (list) => {
    const out = decodePresses(list);
    for (const r of out) {
      assert.ok(r.pattern.length >= 1 && r.pattern.length <= MAX_SYMBOLS + 1);
      if (r.pattern.length > MAX_SYMBOLS) assert.equal(r.letter, null);
      if (r.letter !== null) assert.equal(encode(r.letter), r.pattern);
    }
    assert.equal(out.reduce((n, r) => n + r.pattern.length, 0), list.length);
  }), RUNS);
  fc.assert(fc.property(junk, (x) => { decode(x); decodePresses(Array.isArray(x) ? x : []); }), RUNS);
});

test('R3.3: with no hand, under 240 ms is a dot and 240 ms or more is a dash, whatever came before', () => {
  fc.assert(fc.property(pressList, pressMs, (before, ms) => {
    const all = decodePresses([...before.map((p) => ({ ...p, gapAfter: 2000 })), { ms, gapAfter: 2000 }]);
    const last = all.at(-1).pattern;
    assert.equal(last, ms < 240 ? '.' : '-');
    assert.equal(classifyPress(ms), last);
  }), RUNS);
});

// The line moves for the wanted symbol [R3.3c].
test('R3.3c: a press is read as typed, unless it is within 10% of the line and the wanted symbol is on the other side', () => {
  fc.assert(fc.property(fc.array(fc.integer({ min: 30, max: 900 }), { minLength: 1, maxLength: 3 }), letter, (presses, expected) => {
    let now = 0;
    const got = [];
    const reader = createPressReader({
      expected: () => expected, clock: { now: () => now }, setTimer: () => 1, clearTimer: () => {},
      onSymbol: ({ symbol }) => got.push(symbol),
    });
    let pattern = '';
    for (const ms of presses) {
      const wanted = wantedSymbol(pattern, expected);
      reader.pressStart(); now += ms; reader.pressEnd(); now += 50;
      const typed = ms < 240 ? '.' : '-'; // a new player's line; the hand learns only from the 4th press
      const read = got.at(-1);
      if (read !== typed) {
        assert.equal(read, wanted);
        assert.ok(Math.abs(ms - 240) <= 240 * NEAR_LINE);
      }
      pattern += read;
    }
  }), RUNS);
});

test('R3.3c: the wanted symbol follows the letter, the line moves at most 10%, and the meter crosses its mark at the line', () => {
  fc.assert(fc.property(letter, fc.integer({ min: 0, max: 4 }), fc.integer({ min: 100, max: 800 }), fc.integer({ min: 0, max: 3000 }), (l, n, th, ms) => {
    const code = encode(l);
    const w = wantedSymbol(code.slice(0, n), l);
    assert.equal(w, code[n] ?? null);
    const line = pressLine(th, w);
    assert.ok(Math.abs(line - th) <= th * NEAR_LINE + 1e-9);
    const f = meterFill(ms, line, th);
    assert.ok(f >= 0 && f <= 1);
    assert.equal(f >= 0.5, ms >= line); // over the mark exactly when it reads as a dash
    assert.ok(meterFill(ms + 1, line, th) >= f); // the bar never shrinks while held
  }), RUNS);
});

// The test set's tape at mile nine [R20.10, design 21]: any message, written out as an inker writes it,
// reads back as the same words, and keeps the code's timing.
test('R20.10: a message on the tape reads back as the same words, timed as the code is', async () => {
  const { encodeText, tapeMarks } = await import('../../src/core/morse.js');
  const word = fc.array(letter, { minLength: 1, maxLength: 8 }).map((l) => l.join(''));
  fc.assert(fc.property(fc.array(word, { minLength: 1, maxLength: 6 }), (words) => {
    const code = encodeText(words.join(' '));
    const { marks, letters, length } = tapeMarks(code);
    // Read back, letter by letter, word by word.
    const read = [];
    for (const l of letters) read[l.word] = (read[l.word] ?? '') + decode(l.pattern);
    assert.deepEqual(read, words);
    // A dot is 1 long, a dash 3; 1 between marks of a letter, 3 between letters, 7 between words.
    let m = 0;
    letters.forEach((l, i) => {
      if (i) assert.equal(l.at - (letters[i - 1].at + letters[i - 1].len), l.word === letters[i - 1].word ? 3 : 7);
      let x = l.at;
      for (const s of l.pattern) {
        assert.deepEqual(marks[m], { at: x, len: s === '-' ? 3 : 1 });
        x += marks[m].len + 1;
        m += 1;
      }
    });
    assert.equal(m, marks.length);
    assert.equal(length, letters.at(-1).at + letters.at(-1).len);
  }), RUNS);
});
