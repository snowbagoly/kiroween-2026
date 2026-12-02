import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { buildDay, checkDay, MESSAGES, STORY, ORDER_ID, VANE_ID } from '../src/core/messages.js';
import { createRng } from '../src/core/rng.js';
import { createThoughts, MAX_PER_DAY, wordCount, MAX_THOUGHT_WORDS } from '../src/director/thoughts.js';
import { letterSchedule, VANE_HAND, DOT_S, DASH_S, SYMBOL_GAP_S } from '../src/audio/sequencer.js';

// WCAG contrast, as in a11y.test.js (not imported: that would run its tests twice).
const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
const contrast = (a, b) => { const x = lum(a) + 0.05; const y = lum(b) + 0.05; return Math.max(x, y) / Math.min(x, y); };

// The story's telegrams across the nights [T47, R20.3 to R20.5a, design 6 step 4a].
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SEEDS = 1000;

test('story: Night Shift Day 2 has a VN message, Mrs Vane\'s and the echo, for 1000 seeds [R20.4]', () => {
  const vn = new Set(STORY[2].vane.map((m) => m.id));
  const seen = new Set();
  for (let seed = 1; seed <= SEEDS; seed++) {
    const list = buildDay(2, 'night', createRng(seed));
    assert.deepEqual(checkDay(list, 2, 'night'), [], `seed ${seed}`);
    const v = list.filter((m) => vn.has(m.id));
    assert.equal(v.length, 1, `seed ${seed}: one VN message`);
    seen.add(v[0].id);
    assert.equal(v[0].from, 'VN');
    assert.equal(v[0].hand, 'vane');
    const wife = list.find((m) => m.id === 's2-wife');
    assert.equal(wife.text, 'IS HE WITH YOU');
    assert.equal(wife.from, 'Mrs M. Vane');
    const echo = list.find((m) => m.id === 's2-echo');
    assert.equal(echo.from, 'Station 7');
    assert.equal(echo.hand, 'operator');
    assert.ok(list.every((m) => m.role === 'receive'));
    assert.equal(list.filter((m) => m.strange).length, 3, `seed ${seed}: the story's three are the strange ones`);
  }
  assert.equal(seen.size, STORY[2].vane.length, 'every VN message comes up');
});

test('story: the echo is the telegram the player sent last on Day 1 [R20.4]', () => {
  const sent = buildDay(1, 'night', createRng(7)).at(-1);
  assert.equal(sent.id, VANE_ID);
  assert.equal(STORY[2].echo.text, sent.text);
});

test('story: Night Shift Day 3 is its five in a fixed order, for 1000 seeds [R20.5]', () => {
  for (let seed = 1; seed <= SEEDS; seed++) {
    const list = buildDay(3, 'night', createRng(seed));
    assert.deepEqual(checkDay(list, 3, 'night'), [], `seed ${seed}`);
    assert.deepEqual(list.map((m) => m.role), ['receive', 'receive', 'receive', 'send', 'send']);
    assert.equal(list[0].text, 'HIS GOODNIGHT CAME TONIGHT STOP IS HE THERE');
    assert.equal(list[0].from, 'Mrs M. Vane');
    assert.equal(list[1].text, 'WHO DO YOU WRITE TO');
    assert.equal(list[1].from, 'Station 7');
    assert.equal(list[1].hand, 'operator');
    assert.equal(list[2].id, ORDER_ID);
    assert.equal(list[2].text, 'ASK IT WHAT IT CANNOT ANSWER');
    assert.equal(list[2].hand, 'vane');
    assert.equal(list[2].order, true);
    assert.ok(!list[3].strange && !list[3].story && !list[3].thread, `seed ${seed}: the 4th is ordinary`);
    assert.equal(list[4].text, 'I AM STILL HERE');
    assert.equal(list[4].to, 'Mr E. Vane, Station 7');
    assert.equal(list[4].hand, 'operator');
    assert.equal(list.filter((m) => m.strange).length, 4);
  }
});

test('story: Day Shift tells none of it, for 1000 seeds [R20.1]', () => {
  for (let seed = 1; seed <= SEEDS; seed++) {
    for (const day of [1, 2, 3]) {
      const list = buildDay(day, 'day', createRng(seed));
      assert.ok(list.every((m) => !m.story && !m.strange && !m.hand), `seed ${seed} day ${day}`);
    }
  }
});

test('story: the story\'s telegrams carry no ADA, and every one has its To and From [R20.2a]', () => {
  const story = MESSAGES.filter((m) => m.story);
  assert.equal(story.length, 8); // two VN messages to choose from on Day 2, Mrs Vane's, the echo, Day 3's four
  for (const m of story) {
    assert.ok(m.to && m.from, m.id);
    assert.ok(![m.text, m.to, m.from].join(' ').toUpperCase().split(/[^A-Z]+/).includes('ADA'), m.id);
  }
});

test('story: the three thoughts are the spec\'s, within 20 words [R20.4, R20.5, R12.2]', () => {
  const thought = (id) => MESSAGES.find((m) => m.id === id).thought;
  assert.equal(thought('s2-echo'), 'That is the telegram I sent last night. In my hand. It sends just as I do.');
  assert.equal(thought('s3-who'), 'It knows every telegram on this line, and still it has to ask. Has it ever had anyone?');
  assert.equal(thought('s3-still'), 'That is my writing. I never wrote this.');
  for (const m of MESSAGES.filter((x) => x.thought)) assert.ok(wordCount(m.thought) <= MAX_THOUGHT_WORDS, m.id);
});

test('story: a story thought always shows and keeps its place in the day\'s two [R12.2, R20.5]', () => {
  for (let seed = 1; seed <= 200; seed++) {
    const list = buildDay(3, 'night', createRng(seed));
    const t = createThoughts({ rng: () => 0 }); // a fact whenever one is allowed
    t.newDay(list);
    let shown = 0;
    const stories = [];
    for (const m of list) {
      for (const th of [t.pick(m), t.story(m)]) {
        if (!th) continue;
        t.shown(th);
        shown += 1;
        if (th.kind === 'story') stories.push(th.id);
      }
    }
    assert.deepEqual(stories, ['s3-who', 's3-still']);
    assert.ok(shown <= MAX_PER_DAY, `seed ${seed}: ${shown}`);
  }
  // Day 2 keeps one place for the echo and leaves one for a reaction or a fact.
  const day2 = buildDay(2, 'night', createRng(3));
  const t = createThoughts({ rng: () => 0 });
  t.newDay(day2);
  const kinds = [];
  for (const m of day2) for (const th of [t.pick(m), t.story(m)]) if (th) { t.shown(th); kinds.push(th.kind); }
  assert.equal(kinds.filter((k) => k === 'story').length, 1);
  assert.equal(kinds.length, MAX_PER_DAY);
});

test('story: Vane\'s hand is slower and heavier than the stations\' [R20.5a]', () => {
  assert.ok(VANE_HAND.dot > DOT_S && VANE_HAND.dash > DASH_S && VANE_HAND.gap > SYMBOL_GAP_S);
  assert.ok(VANE_HAND.dash / VANE_HAND.dot > DASH_S / DOT_S, 'longer dashes');
  const his = letterSchedule('-.-', 0, 1, VANE_HAND);
  const theirs = letterSchedule('-.-', 0, 1);
  assert.ok(his.at(-1).end > theirs.at(-1).end * 1.3);
});

test('story: both inks are 4.5:1 or better on the form [R20.5a, R10.4]', () => {
  const css = readFileSync(resolve(root, 'src/css/office.css'), 'utf8');
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).concat(1);
  const paper = hex('#d6c79f'); // the darker end of the form's paper
  for (const name of ['--ink-vane', '--ink-letter']) {
    const ink = css.match(new RegExp(`${name}: (#[0-9a-f]{6})`))[1];
    assert.ok(contrast(hex(ink), paper) >= 4.5, `${name} ${ink}`);
    assert.match(css, new RegExp(`var\\(${name}\\)`), `${name} is used`);
  }
});
