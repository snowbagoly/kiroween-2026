import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import fc from 'fast-check';
import { PILE_MAX, pileKeyWords, isPileKeyWord, pileHtml, pileSheetHtml } from '../src/office/pile.js';

// The pile, the laid-out forms and their words [T60, R18.1a, R18.4].
const TEXTS = [
  'HIS GOODNIGHT CAME TONIGHT STOP IS HE THERE',
  'MOTHER WILL FEEL BETTER AT HOME',
  'WHO DO YOU WRITE TO',
  'ASK IT WHAT IT CANNOT ANSWER',
  'ARRIVE TOMORROW STOP ALL MY LOVE',
  'I AM STILL HERE',
];
const forms = TEXTS.map((text, id) => ({ id, text, role: id % 2 ? 'receive' : 'send', to: 'NIGHT OPERATOR', from: 'HEAD OFFICE' }));
const buttons = (html) => [...html.matchAll(/<button class="pw[^"]*" type="button" data-word="([^"]*)"( data-key="1")?/g)];

test('the key words are TOMORROW, HOME, FEEL, LOVE', () => {
  assert.deepEqual(pileKeyWords, ['TOMORROW', 'HOME', 'FEEL', 'LOVE']);
});

test('exactly the four key words carry data-key in the forms of Day 3', () => {
  const keys = buttons(pileSheetHtml(forms)).filter((m) => m[2]).map((m) => m[1]);
  assert.deepEqual([...new Set(keys)].sort(), ['FEEL', 'HOME', 'LOVE', 'TOMORROW']);
  assert.equal(keys.length, 4);
});

test('no key word inside a longer word; case and punctuation are ignored', () => {
  for (const w of ['HOMER', 'FEELING', 'GLOVE', 'LOVELY', 'TOMORROWS', 'HOMES']) assert.equal(isPileKeyWord(w), false, w);
  for (const w of ['home', 'Love.', 'FEEL,', 'tomorrow', 'HOME-']) assert.ok(isPileKeyWord(w), w);
  const longer = [{ text: 'HOMER FEELING GLOVE LOVELY TOMORROWS', to: 'A', from: 'B' }];
  assert.equal(buttons(pileSheetHtml(longer)).filter((m) => m[2]).length, 0);
});

test('every word is a button, and only key words have the wave letters', () => {
  const html = pileSheetHtml(forms);
  const n = TEXTS.join(' ').split(' ').length;
  assert.equal(buttons(html).length, n);
  assert.equal((html.match(/<button class="pw/g) ?? []).length, n);
  const keyButtons = html.match(/<button class="pw[^>]*data-key="1"[^>]*>.*?<\/button>/g);
  assert.equal(keyButtons.length, 4);
  for (const b of keyButtons) assert.ok(b.includes('class="pw-l"'));
  assert.equal((html.match(/class="pw-l"/g) ?? []).length, 'TOMORROWHOMEFEELLOVE'.length);
  assert.match(html, /style="--i:0"/);
});

test('the four look alike: the same markup apart from the letters', () => {
  const shape = (w) => pileSheetHtml([{ text: w, to: '', from: '' }])
    .replace(/data-word="[A-Z]+"/, '')
    .replace(/<span class="pw-l" style="--i:\d+">[A-Z]<\/span>/g, 'L');
  const shapes = pileKeyWords.map((w) => shape(w).replace(/L+/, 'L'));
  assert.equal(new Set(shapes).size, 1);
});

test('found words are marked and pressed, the others are not', () => {
  const html = pileSheetHtml(forms, { found: ['HOME'] });
  assert.match(html, /class="pw found" type="button" data-word="HOME" data-key="1" aria-pressed="true"/);
  assert.match(html, /data-word="LOVE" data-key="1" aria-pressed="false"/);
});

test('the sheet has the dialog label, the close button and every form', () => {
  const html = pileSheetHtml(forms);
  assert.match(html, /role="dialog" aria-modal="true" aria-label="Today's forms"/);
  assert.ok(html.includes('Put them back'));
  assert.equal((html.match(/<article class="pile-form/g) ?? []).length, 6);
  assert.ok(html.includes('pile-recv'));
});

test('on an upright phone the forms cannot be put back: the way on is to find the words [R18.4]', () => {
  const html = pileSheetHtml(forms, { closable: false });
  assert.ok(!html.includes('Put them back'));
  assert.equal((html.match(/<article class="pile-form/g) ?? []).length, 6);
});

test('the forms hang on a nail, there before the first form [R18.1a]', () => {
  assert.match(pileHtml(0), /class="pile-nail"/);
  assert.match(pileHtml(4), /class="pile-nail"/);
});

test('html escape: a word or a name never breaks out', () => {
  const html = pileSheetHtml([{ text: '<b>X</b> & "Q"', to: '<i>', from: 'a&b' }]);
  assert.ok(!html.includes('<b>') && !html.includes('<i>'));
  assert.ok(html.includes('&lt;b&gt;X&lt;/b&gt;') && html.includes('a&amp;b'));
});

test('property: every token is one button, and the only other button is the close one', () => {
  fc.assert(fc.property(fc.array(fc.stringMatching(/^[A-Za-z<>&"']{1,9}$/), { minLength: 1, maxLength: 12 }), (ws) => {
    const html = pileSheetHtml([{ text: ws.join(' '), to: 't', from: 'f' }]);
    assert.equal((html.match(/<button /g) ?? []).length, ws.length + 1);
    assert.equal(buttons(html).length, ws.length);
  }));
});

test('the pile: at most PILE_MAX sheets, the same for the same count, inert before the sign', () => {
  assert.equal(PILE_MAX, 6);
  fc.assert(fc.property(fc.integer({ min: -3, max: 40 }), (n) => {
    const html = pileHtml(n);
    assert.equal((html.match(/pile-sheet-svg/g) ?? []).length, Math.max(0, Math.min(PILE_MAX, n)));
    assert.equal(html, pileHtml(n));
    assert.ok(!html.includes('<button') && !html.includes('tabindex'));
    assert.ok(!html.includes('class="pile live"'));
  }));
});

test('the pile: a sheet keeps its pose as more are added; live is a labelled button', () => {
  const sheets = (h) => h.match(/<g class="pile-sheet-svg"[^>]*>/g);
  assert.deepEqual(sheets(pileHtml(4)).slice(0, 2), sheets(pileHtml(2)));
  assert.match(pileHtml(3, { live: true }), /<button type="button" class="pile-btn" aria-label="Today's forms">/);
});

test('css: no wave under reduce-flashing or reduced motion; phone rules; no gradient calc', () => {
  const css = readFileSync(new URL('../src/css/pile.css', import.meta.url), 'utf8');
  assert.match(css, /html\.reduce-flashing \.pw\[data-key\] \.pw-l \{ animation: none/);
  assert.match(css, /prefers-reduced-motion: reduce/);
  assert.match(css, /max-width: 600px/);
  assert.match(css, /animation-delay: calc\(var\(--i\) \* 90ms\)/);
  assert.match(css, /3\.2s/);
  assert.ok(!/gradient\([^)]*calc\(/.test(css));
  assert.ok(!/https?:\/\//.test(css));
});
