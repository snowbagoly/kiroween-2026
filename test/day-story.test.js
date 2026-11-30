// The Day Shift story [T46, R19]: the same six slides by day, with its own letter and music.
import test from 'node:test';
import assert from 'node:assert/strict';
import { STORY_SLIDES, DAY_STORY_SLIDES, storyHtml, storyMs } from '../src/story/intro.js';
import { NOCTURNE, DAY_NOCTURNE, DAY_NOCTURNE_CHORDS, DAY_NOCTURNE_BEAT_SECONDS, NOCTURNE_BEAT_SECONDS } from '../src/audio/scores.js';
import { DAY_RECORD, WALTZ, beatFor } from '../src/audio/phonograph.js';
import { WALTZ_BEAT_SECONDS } from '../src/audio/scores.js';

const FLAT_KEY = new Set([6, 11, 1]); // Gb, Cb, Db: the night's minor key

test('day story: the same six scenes in the same order, one to four lines each', () => {
  assert.deepEqual(DAY_STORY_SLIDES.map((s) => s.scene), STORY_SLIDES.map((s) => s.scene));
  for (const s of DAY_STORY_SLIDES) assert.ok(s.lines.length >= 1 && s.lines.length <= 4, s.scene);
  assert.equal(DAY_STORY_SLIDES[0].lines[0], 'Dearest Ada,');
  const office = DAY_STORY_SLIDES.at(-1);
  assert.equal(office.lines[office.needleAt - 1], 'I set the needle down, Ada.');
  const s = storyMs(DAY_STORY_SLIDES) / 1000;
  assert.ok(s >= 50 && s <= 95, String(s));
});

test('day story: nothing sad in the letter', () => {
  const text = DAY_STORY_SLIDES.flatMap((s) => s.lines).join(' ').toLowerCase();
  for (const word of ['locket', 'hurry', 'rain', 'dark', 'coat']) assert.ok(!text.includes(word), word);
});

test('day story: drawn by day only in Day Shift', () => {
  const day = storyHtml(DAY_STORY_SLIDES, 'The story', { day: true });
  const night = storyHtml();
  assert.equal((day.match(/class="slide by-day"/g) ?? []).length, 6);
  assert.ok(!night.includes('by-day'));
  assert.match(day, /<section class="intro by-day /, 'the show is marked by day, so the projector does not flicker');
  assert.ok(!day.includes('<!--day:'), 'every day mark is filled');
});

test('day story: the nocturne in Eb major, the same length, a little quicker', () => {
  assert.equal(DAY_NOCTURNE.length, NOCTURNE.length);
  for (const [chord, melody] of DAY_NOCTURNE) {
    assert.ok(DAY_NOCTURNE_CHORDS[chord], chord);
    assert.equal(melody.reduce((n, [, beats]) => n + beats, 0), 4, `four beats in a ${chord} bar`);
    for (const [note] of melody) if (note !== null) assert.ok(!FLAT_KEY.has(note % 12), `no minor-key note: ${note}`);
  }
  for (const notes of Object.values(DAY_NOCTURNE_CHORDS)) for (const n of notes) assert.ok(!FLAT_KEY.has(n % 12), String(n));
  assert.ok(DAY_NOCTURNE_BEAT_SECONDS < NOCTURNE_BEAT_SECONDS && DAY_NOCTURNE_BEAT_SECONDS > 0.85);
});

test('day story: his record is the Day Shift waltz, three beats a bar; the night record is unchanged', () => {
  for (const { chord, melody } of DAY_RECORD.bars) {
    assert.ok(DAY_RECORD.harmony[chord], chord);
    assert.equal(melody.reduce((n, [, beats]) => n + beats, 0), 3);
    for (const [note] of melody) if (note !== null) assert.ok(!FLAT_KEY.has(note % 12), String(note));
  }
  assert.equal(beatFor(0), WALTZ_BEAT_SECONDS);
  assert.equal(beatFor(WALTZ.length - 1), WALTZ_BEAT_SECONDS * 1.35);
  assert.equal(beatFor(0, DAY_RECORD.bars.length, DAY_RECORD.beat), DAY_RECORD.beat);
});
