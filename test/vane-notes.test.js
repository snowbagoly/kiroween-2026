import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { VANE_NOTES, MORNINGS } from '../src/story/arc.js';
import { notesShown, vaneNotesHtml, bootsPageShown, bootsPageHtml, BOOTS_PAGE } from '../src/office/vane-notes.js';
import { letterShown, letterHtml, LETTER_HEAD } from '../src/office/letter.js';

// What the story leaves in the office, and the tests behind Vane's rules [T52, R20.9, R20.12, R20.15].
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const css = readFileSync(resolve(root, 'src/css/office.css'), 'utf8');

// WCAG contrast, as in a11y.test.js (not imported: that would run its tests twice).
const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
const contrast = (a, b) => { const x = lum(a) + 0.05; const y = lum(b) + 0.05; return Math.max(x, y) / Math.min(x, y); };
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const cssVar = (name) => css.match(new RegExp(`${name}: (#[0-9a-f]{6})`))[1];

test('notes: on the wall only from Day 2 in Night Shift, played or skipped, and never by day [R20.9, R20.12]', () => {
  assert.equal(notesShown('night', 1), false);
  assert.equal(notesShown('night', 2), true);
  assert.equal(notesShown('night', 3), true);
  for (const day of [1, 2, 3]) assert.equal(notesShown('day', day), false, `Day Shift day ${day}`);
});

test('the page from mile nine: pinned up on Night 3 only, its own two lines, the clue for HOME [R20.10, R20.12]', () => {
  assert.equal(bootsPageShown('night', 2), false);
  assert.equal(bootsPageShown('night', 3), true);
  for (const day of [1, 2, 3]) assert.equal(bootsPageShown('day', day), false, `Day Shift day ${day}`);
  // The same page as on the marsh, read there before the riddle could be solved.
  assert.deepEqual(BOOTS_PAGE, MORNINGS[2].things.find((t) => t.id === 'bootspage').closeUp.lines);
  const html = bootsPageHtml();
  assert.match(html, /I think this is its home\./);
  assert.match(html, / hidden>/, 'hidden until its day');
});

test('notes: his rules, the hedged line about feeling, "It cannot lie." in the terms, and the shakier last line [R20.9, R20.2]', () => {
  assert.equal(VANE_NOTES.length, 6);
  assert.match(VANE_NOTES[3], /^It feels something, I think\. Ignored, the tapping sounds angry\. Answered, it sounds curious\. Perhaps that is only my nerves\.$/);
  assert.match(VANE_NOTES[4], /to the letter\. It cannot lie\. Ask it a question it cannot answer/);
  const html = vaneNotesHtml();
  for (const line of VANE_NOTES) assert.ok(html.includes(line), line);
  assert.equal((html.match(/<li>/g) ?? []).length, 5, 'five lines above the last');
  assert.match(html, /class="vn-last">It has heard every answer ever sent down this wire\. I have no questions left\.</);
  assert.match(html, /aria-label="Vane's notes/);
  assert.match(html, /\shidden>/, 'hidden until the day says it hangs');
  assert.ok(!/\bADA\b/i.test(html), 'no Ada in his notes');
});

test('notes: written in his dark ink, 4.5:1 or better on the page [R20.5a, R10.4]', () => {
  assert.match(css, /\.vane-notes \{[^}]*color: var\(--ink-vane\)/);
  for (const paper of ['--vn-paper', '--vn-paper-dark']) {
    const c = contrast(hex(cssVar('--ink-vane')), hex(cssVar(paper)));
    assert.ok(c >= 4.5, `${paper}: ${c.toFixed(2)}`);
  }
});

test('letter: on the desk in Night Shift from Day 1, never by day [R20.15, R20.1]', () => {
  assert.equal(letterShown('night'), true);
  assert.equal(letterShown('day'), false);
});

test('letter: "Dearest Ada," at its top in the operator\'s ink, the rest too small to read [R20.15, R10.4]', () => {
  assert.equal(LETTER_HEAD, 'Dearest Ada,');
  const html = letterHtml();
  assert.match(html, /<p class="al-head">Dearest Ada,<\/p>/);
  // Only the greeting is words: the lines under it are strokes of ink.
  const words = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  assert.equal(words, 'Dearest Ada,');
  assert.match(html, /aria-label="Your letter to Ada, on the desk\. It begins: Dearest Ada,"/);
  assert.match(css, /\.al-head \{[^}]*color: var\(--ink-letter\)/);
  const c = contrast(hex(cssVar('--ink-letter')), hex('#d6c79f')); // the sheet's darker end
  assert.ok(c >= 4.5, c.toFixed(2));
});

test('log: eight entries, each rule with the test that found it [R20.9, R20.2a, design 21 "The rules"]', () => {
  const log = MORNINGS[1].things.find((t) => t.id === 'logbook').closeUp.lines;
  assert.deepEqual(log.map((l) => l.match(/^\d+ Oct(, later)?\./)[0]),
    ['14 Oct.', '20 Oct.', '22 Oct.', '24 Oct.', '25 Oct.', '26 Oct.', '26 Oct, later.', '27 Oct.']);
  const entry = (date) => log.find((l) => l.startsWith(date));
  // It must answer every call.
  assert.match(entry('14 Oct.'), /I called ten times more, to be sure\. Every call was answered\.$/);
  // It knows only the wire: the blotter.
  assert.equal(entry('25 Oct.'), '25 Oct. Wrote a word on my blotter and asked the line what I had written. Back came the last word I wired. The thing knows only the wire.');
  // It cannot lie: where no one knows, NOT KNOWN is the truth. Vane sees it, he does not rule on it.
  const later = entry('26 Oct, later.');
  assert.match(later, /It knew\. Asked what tomorrow brings\. NOT KNOWN, came the answer\. That is the truth\. No one knows\.$/);
  assert.ok(!/so it counts/.test(later), 'Vane does not rule on its answers');
  assert.ok(!/the time/.test(later), 'no longer asks the time');
});
