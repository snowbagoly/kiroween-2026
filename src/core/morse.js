// Morse letter table, press and gap rules, decoder [design 5, R3.3, R3.4].
// The dot/dash line and the letter gap come from the player's hand (hand.js); without one, a new player's.
import { createHand } from './hand.js';

export const MORSE = {
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..',
  J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.',
  S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..',
};

const NEW_HAND = createHand();
export const DASH_MIN_MS = NEW_HAND.threshold; // a new player's dot/dash line: 240 ms
export const LETTER_GAP_MS = NEW_HAND.letterGap; // a new player's letter gap: 720 ms
export const MAX_SYMBOLS = 4; // no letter has more than 4 symbols

const LETTER_OF = Object.fromEntries(Object.entries(MORSE).map(([l, p]) => [p, l]));

export function classifyPress(ms, threshold = DASH_MIN_MS) {
  return ms < threshold ? '.' : '-';
}

// The line moves a little for the symbol the letter needs [R3.3c]: a press within NEAR_LINE (a share
// of the threshold) on the wrong side of it is read as the wanted symbol, at once.
export const NEAR_LINE = 0.1;

// The symbol the expected letter needs next, after `pattern` so far; null when there is none, or when
// the pattern has already left the letter's path.
export function wantedSymbol(pattern, expected) {
  const want = encode(expected);
  if (!want || typeof pattern !== 'string' || !want.startsWith(pattern)) return null;
  return want[pattern.length] ?? null;
}

// The dot/dash line for one press: 10% earlier when a dash is wanted, 10% later when a dot is.
export function pressLine(threshold, wanted) {
  if (wanted === '-') return threshold * (1 - NEAR_LINE);
  if (wanted === '.') return threshold * (1 + NEAR_LINE);
  return threshold;
}

// How full the hold meter is (0 to 1) after `ms`. The meter is full at twice the hand's threshold, with
// the mark in the middle. It is drawn against this press's `line`: up to the mark it fills a touch faster
// or slower, so it crosses the mark exactly when the press becomes a dash, and the mark never moves [R3.3c].
export function meterFill(ms, line, threshold) {
  if (!(ms > 0)) return 0;
  if (ms <= line) return (ms / line) * 0.5;
  return Math.min(1, 0.5 + ((ms - line) / Math.max(1, threshold * 2 - line)) * 0.5);
}

export function isLetterGap(ms, gap = LETTER_GAP_MS) {
  return ms >= gap;
}

export function encode(letter) {
  return typeof letter === 'string' ? MORSE[letter.toUpperCase()] ?? null : null;
}

// Returns the letter, or null when the pattern is wrong (unknown, empty, or too long).
export function decode(pattern) {
  if (typeof pattern !== 'string' || pattern.length === 0 || pattern.length > MAX_SYMBOLS) return null;
  return Object.hasOwn(LETTER_OF, pattern) ? LETTER_OF[pattern] : null;
}

// Turns a list of presses `{ ms, gapAfter }` into letters, the way the game reads them.
// A letter ends on a long gap or after the last press. A pattern longer than 4 symbols
// is wrong at once. Each result is `{ pattern, letter }`, with `letter: null` when wrong.
// With a hand, each press is read and learned the way the game does it.
export function decodePresses(presses, hand = null) {
  const out = [];
  let pattern = '';
  const finish = () => {
    if (pattern) out.push({ pattern, letter: decode(pattern) });
    pattern = '';
  };
  for (const p of presses ?? []) {
    pattern += hand ? hand.classify(p?.ms) : classifyPress(p?.ms);
    if (pattern.length > MAX_SYMBOLS) finish();
    else if (isLetterGap(p?.gapAfter, hand ? hand.letterGap : LETTER_GAP_MS)) finish();
  }
  finish();
  return out;
}

// A message as dots and dashes, the letters apart by a space and the words by " / " [design 21]:
// "WHO" -> ".-- .... ---". Letters with no code are left out.
export function encodeText(text) {
  return String(text).trim().toUpperCase().split(/\s+/)
    .map((word) => [...word].map((l) => MORSE[l]).filter(Boolean).join(' '))
    .filter(Boolean).join(' / ');
}

// Where the marks fall on a paper tape, in units, as an inker writes them [design 21, R20.10]: a dot is
// 1 long and a dash 3, with 1 between the marks of a letter, 3 between letters and 7 between words.
// Returns the marks ({ at, len }), each letter's place ({ at, len, pattern, word }) and the whole length.
export function tapeMarks(code) {
  const marks = [];
  const letters = [];
  let x = 0;
  String(code).trim().split(/\s*\/\s*/).forEach((word, w) => {
    if (w) x += 7 - 3;
    word.split(/\s+/).filter(Boolean).forEach((pattern, i) => {
      if (i || w) x += 3;
      const at = x;
      [...pattern].forEach((s, j) => {
        if (j) x += 1;
        const len = s === '-' ? 3 : 1;
        marks.push({ at: x, len });
        x += len;
      });
      letters.push({ at, len: x - at, pattern, word: w });
    });
  });
  return { marks, letters, length: x };
}
