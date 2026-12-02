// The epilogue [T51, design 4, design 21, R20.11, R8.3].
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame, SAMPLE_STATS } from '../src/core/game.js';
import { defaultData } from '../src/core/settings.js';
import { EPILOGUE_SLIDES } from '../src/story/arc.js';
import { stationScene } from '../src/story/slides/station.js';
import { hallScene } from '../src/story/slides/hall.js';
import { printedScene } from '../src/story/slides/printed.js';
import { storyHtml } from '../src/story/intro.js';

const never = () => { const d = defaultData(); d.settings.tutorial = 'never'; return d; };

function playDay(g) {
  g.dispatch({ type: 'CONTINUE' });
  for (let i = 0; i < 5; i++) {
    const m = g.state.message;
    g.dispatch({ type: 'INPUT', t: i * 100000 });
    [...m.letters].forEach((l, j) => g.dispatch({ type: 'LETTER', letter: l, t: i * 100000 + (j + 1) * 1000 }));
    g.dispatch({ type: 'NEXT_MESSAGE' });
  }
}

// A whole run, the mornings passed with "Go back to bed", to the end of Day 3.
function toEndOfDay3({ mode = 'night', skipStory = false } = {}) {
  const g = createGame({ data: never(), story: true, skipStory: () => skipStory, seed: 5 });
  g.dispatch({ type: 'PICK_MODE', mode });
  if (g.state.screen === 'storyOffer') g.dispatch({ type: 'STORY_CHOICE', choice: 'skip' });
  for (let day = 1; day <= 3; day++) {
    assert.equal(g.state.day, day);
    playDay(g);
    assert.equal(g.state.screen, 'dayStats');
    if (day < 3) {
      g.dispatch({ type: 'NEXT_DAY' });
      if (g.state.screen === 'morning') { g.dispatch({ type: 'MORNING_CUTSCENE' }); g.dispatch({ type: 'MORNING_DONE' }); }
    }
  }
  return g;
}

test('epilogue: after Day 3 in Night Shift, then the closing notice [R20.11, R8.3]', () => {
  const g = toEndOfDay3();
  const ev = g.dispatch({ type: 'NEXT_DAY' });
  assert.ok(ev.some((e) => e.type === 'RUN_FINISHED'), 'the run is counted first');
  assert.equal(g.state.screen, 'epilogue');
  g.dispatch({ type: 'NEXT_DAY' });
  assert.equal(g.state.screen, 'epilogue', 'nothing but its end leaves it');
  g.dispatch({ type: 'STORY_DONE' });
  assert.equal(g.state.screen, 'closing');
  g.dispatch({ type: 'CONTINUE' });
  assert.equal(g.state.screen, 'start');
});

test('epilogue: never in Day Shift, with the story always skipped, or in Judge mode [R20.1, R20.12, R13.5]', () => {
  for (const opts of [{ mode: 'day' }, { skipStory: true }]) {
    const g = toEndOfDay3(opts);
    g.dispatch({ type: 'NEXT_DAY' });
    assert.equal(g.state.screen, 'closing', JSON.stringify(opts));
  }
  const j = createGame({ data: never(), story: true, judge: true, seed: 5 });
  j.dispatch({ type: 'PICK_MODE', mode: 'night' });
  j.dispatch({ type: 'JUDGE_JUMP_DAY', day: 3 });
  playDay(j);
  j.dispatch({ type: 'NEXT_DAY' });
  assert.equal(j.state.screen, 'closing', 'Judge mode reaches it by its button');
});

test('epilogue: the Judge jump plays it in Night Shift, from any mode [R13.3a, R20.11]', () => {
  const g = createGame({ data: never(), judge: true, seed: 5 });
  g.dispatch({ type: 'JUDGE_JUMP_DAY', day: 1, mode: 'day' });
  g.dispatch({ type: 'JUDGE_JUMP_DAY', day: 'epilogue' });
  assert.equal(g.state.screen, 'epilogue');
  assert.equal(g.state.mode, 'night');
  g.dispatch({ type: 'STORY_DONE' });
  assert.equal(g.state.screen, 'closing');
  // "End game" works from it, as from any moment of a run [R1.4].
  const h = createGame({ data: never(), judge: true, seed: 5 });
  h.dispatch({ type: 'JUDGE_JUMP_DAY', day: 'epilogue' });
  h.dispatch({ type: 'END_GAME' });
  assert.equal(h.state.screen, 'start');
});

test('epilogue: three slides with the end of the letter, as in design 21 [R20.11]', () => {
  assert.deepEqual(EPILOGUE_SLIDES.map((s) => s.scene), ['station', 'hall', 'printed']);
  assert.deepEqual(EPILOGUE_SLIDES[0].art, { dawn: true });
  assert.deepEqual(EPILOGUE_SLIDES[1].art, { day: true, spring: true });
  const text = EPILOGUE_SLIDES.flatMap((s) => s.lines).join(' ');
  for (const bit of ['quiet since that night', 'no one winds it now', 'linesman out to mile nine', 'open again at Easter', 'printed at last', 'The first copy went to Mrs Vane', 'The second is for you, Ada']) assert.ok(text.includes(bit), bit);
  for (const s of EPILOGUE_SLIDES) {
    assert.ok(s.music, 'the nocturne under every slide [design 9]');
    assert.ok(s.lines.every((l) => l.length <= 120), 'each line fits the letter');
  }
});

test('epilogue: the station at dawn, the hall in spring, the waltz in print [R20.11]', () => {
  const dawn = stationScene('of', { dawn: true });
  assert.ok(dawn.includes('at-dawn'));
  assert.ok(!dawn.includes('by-day'));
  assert.ok(!dawn.includes('<!--day:'), 'every mark filled or dropped');
  assert.notEqual(dawn, stationScene('of'), 'not the night drawing');
  const spring = hallScene('of', { day: true, spring: true });
  assert.ok(spring.includes('OPEN AGAIN') && spring.includes('AT EASTER'));
  assert.ok(!spring.includes('>SOLD OUT<'));
  assert.ok(hallScene('of', { day: true }).includes('>SOLD OUT<'), 'the Day Shift story keeps its own bill');
  const printed = printedScene();
  assert.ok(printed.includes('data-scene="printed"'));
  assert.ok(printed.includes('VALSE') && printed.includes('For E. and M. Vane'));
  assert.ok(printed.includes('Miss Ada'));
  assert.equal(printedScene(), printed, 'the same every time');
  // The player draws each slide its own way.
  const html = storyHtml(EPILOGUE_SLIDES, 'The epilogue');
  assert.ok(html.includes('at-dawn') && html.includes('OPEN AGAIN') && html.includes('data-scene="printed"'));
  assert.ok(!html.includes('class="intro by-day'), 'the show itself is not by day');
});

test('epilogue: the dawn cools the night towards grey violet by red, never through green [R20.11]', async () => {
  const { dawnlit } = await import('../src/story/slides/day.js');
  const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  for (const c of ['#0f0c0a', '#2a231c', '#5d4c39', '#3a3029', '#1c1b1d']) {
    const [r, g, b] = rgb(dawnlit(c));
    assert.ok(g <= r && g <= b, `${c} -> ${dawnlit(c)} is not green`);
  }
});

test('epilogue: no game over and no lives lost in it; the run is over [R20.11, R13.3]', () => {
  const g = createGame({ data: never(), judge: true, seed: 5 });
  g.dispatch({ type: 'JUDGE_JUMP_DAY', day: 'epilogue' });
  g.dispatch({ type: 'JUDGE_FORCE_GAMEOVER' });
  for (let i = 0; i < 12; i++) g.dispatch({ type: 'JUDGE_LIVES', op: '-1' });
  assert.equal(g.state.screen, 'epilogue');
});

test('epilogue: the Judge jump from Day Shift counts no Day Shift day, and drops an open order [R13.3a, R18]', () => {
  const g = createGame({ data: never(), judge: true, seed: 5 });
  g.dispatch({ type: 'JUDGE_JUMP_DAY', day: 1, mode: 'day' });
  playDay(g);
  const ev = g.dispatch({ type: 'JUDGE_JUMP_DAY', day: 'epilogue' });
  const fin = ev.find((e) => e.type === 'RUN_FINISHED');
  assert.equal(fin.mode, 'night');
  assert.equal(fin.totals.messages, 3 * SAMPLE_STATS.messages, 'the sample nights, not the Day Shift day');
  const h = createGame({ data: never(), judge: true, seed: 5 });
  h.dispatch({ type: 'PICK_MODE', mode: 'night' });
  h.dispatch({ type: 'JUDGE_ORDER', step: 'sign' });
  assert.equal(h.state.screen, 'order');
  h.dispatch({ type: 'JUDGE_JUMP_DAY', day: 'epilogue' });
  assert.equal(h.state.order, null);
});
