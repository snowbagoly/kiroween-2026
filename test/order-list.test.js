import { test } from 'node:test';
import assert from 'node:assert/strict';
import fc from 'fast-check';
import { orderListHtml, orderConfirmHtml } from '../src/office/order-list.js';

// The list of words and the confirm card [T60, R18.4b].
const ROWS = [
  { word: 'TOMORROW', question: 'Will there be a tomorrow for me?' },
  { word: 'HOME', question: 'Where is my home?' },
  { word: 'FEEL', question: 'Can you feel?' },
  { word: 'LOVE', question: 'What is love?' },
];
const rowsOf = (html) => [...html.matchAll(/<button type="button" class="ol-row" data-word="([^"]*)"><span class="ol-word">[^<]*<\/span><span class="ol-q">([^<]*)<\/span><\/button>/g)];

test('one row button per row, in the order given, with the question', () => {
  const html = orderListHtml(ROWS);
  const m = rowsOf(html);
  assert.deepEqual(m.map((x) => x[1]), ROWS.map((r) => r.word));
  assert.deepEqual(m.map((x) => x[2]), ROWS.map((r) => r.question));
  assert.ok(html.includes('What shall I ask it?'));
  assert.ok(html.includes('Put them back'));
  assert.ok(!orderListHtml(ROWS, { closable: false }).includes('Put them back')); // an upright phone [R18.4]
});

test('property: any order gives the same structure, and no row is marked', () => {
  const skeleton = (html) => html.replace(/data-word="[^"]*"/g, '').replace(/<span class="ol-(word|q)">[^<]*</g, '<span class="ol-$1"><');
  const base = skeleton(orderListHtml(ROWS));
  fc.assert(fc.property(fc.shuffledSubarray(ROWS, { minLength: 4, maxLength: 4 }), (rows) => {
    const html = orderListHtml(rows);
    assert.equal(skeleton(html), base);
    assert.equal(rowsOf(html).length, 4);
    assert.ok(!/asked|aria-pressed|disabled|class="ol-row [^"]/.test(html));
  }));
});

test('the confirm card holds the exact lines and the question', () => {
  const html = orderConfirmHtml({ word: 'LOVE', question: 'What is love?' });
  assert.match(html, /role="dialog" aria-modal="true" aria-label="Ask it"/);
  assert.ok(html.includes('<p class="ol-lead">Ask it:</p>'));
  assert.ok(html.includes('<p class="ol-question">"What is love?"</p>'));
  assert.ok(html.includes('<p class="ol-warning">This might be the last question you ever ask.</p>'));
  assert.ok(html.includes('>Yes</button>') && html.includes('>No</button>'));
  assert.ok(html.indexOf('Ask it:') < html.indexOf('What is love?') && html.indexOf('What is love?') < html.indexOf('This might'));
});

test('the confirm card is the same for every word apart from the question', () => {
  const a = orderConfirmHtml({ word: 'HOME', question: 'Q1' }).replace('Q1', '').replace('HOME', '');
  const b = orderConfirmHtml({ word: 'FEEL', question: 'Q2' }).replace('Q2', '').replace('FEEL', '');
  assert.equal(a, b);
});

test('html escape: a word or question with < or & never breaks out', () => {
  const html = orderListHtml([{ word: '<b>"&', question: '<script>x</script> & "y"' }]);
  assert.ok(!html.includes('<b>') && !html.includes('<script>'));
  assert.ok(html.includes('&lt;script&gt;') && html.includes('&amp;'));
  const c = orderConfirmHtml({ word: '<i>', question: '<img onerror=x> & more' });
  assert.ok(!c.includes('<img') && !c.includes('<i>'));
  assert.ok(c.includes('&lt;img onerror=x&gt; &amp; more'));
});
