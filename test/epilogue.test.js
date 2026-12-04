// The epilogue [T51, design 4, design 21, R20.11, R8.3].
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame, SAMPLE_STATS } from '../src/core/game.js';
import { defaultData } from '../src/core/settings.js';
import { EPILOGUE_SLIDES } from '../src/story/arc.js';
import { stationScene } from '../src/story/slides/station.js';
import { marshScene } from '../src/story/slides/marsh.js';
import { printedScene } from '../src/story/slides/printed.js';
import { storyHtml } from '../src/story/intro.js';

const never = () => { const d = defaultData(); d.settings.tutorial = 'never'; return d; };

function playDay(g) {
  g.dispatch({ type: 'CONTINUE' });
  for (let i = 0, n = g.state.messages.length; i < n; i++) {
    const m = g.state.message;
    g.dispatch({ type: 'INPUT', t: i * 100000 });
    [...m.letters].forEach((l, j) => g.dispatch({ type: 'LETTER', letter: l, t: i * 100000 + (j + 1) * 1000 }));
    g.dispatch({ type: 'NEXT_MESSAGE' });
  }
}

// A whole run, the mornings passed straight to their cutscenes, to the end of Day 3.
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

test('epilogue: never in Day Shift or with the story always skipped, but Judge mode keeps it [R20.1, R20.12, R13.5]', () => {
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
  assert.equal(j.state.screen, 'epilogue', 'Judge mode plays it after Day 3');
  j.dispatch({ type: 'STORY_DONE' });
  assert.equal(j.state.screen, 'closing');
  // Judge mode with the story switched off (tests, `story: false`) still goes straight to the notice.
  const q = createGame({ data: never(), judge: true, seed: 5 });
  q.dispatch({ type: 'PICK_MODE', mode: 'night' });
  q.dispatch({ type: 'JUDGE_JUMP_DAY', day: 3 });
  playDay(q);
  q.dispatch({ type: 'NEXT_DAY' });
  assert.equal(q.state.screen, 'closing');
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
  assert.deepEqual(EPILOGUE_SLIDES.map((s) => s.scene), ['station', 'marsh', 'printed']);
  assert.deepEqual(EPILOGUE_SLIDES[0].art, { dawn: true });
  assert.deepEqual(EPILOGUE_SLIDES[1].art, { mended: true });
  const text = EPILOGUE_SLIDES.flatMap((s) => s.lines).join(' ');
  for (const bit of ['quiet since that night', 'no one winds it now', 'linesman out to mile nine', 'On the fourteenth, Mrs Vane’s birthday', 'the whole line', 'a cross from the old crossarm', 'his photograph', 'printed at last', 'The first copy went to Mrs Vane', 'The second is for you, Ada']) assert.ok(text.includes(bit), bit);
  for (const s of EPILOGUE_SLIDES) {
    assert.ok(s.music, 'the nocturne under every slide [design 9]');
    assert.ok(s.lines.every((l) => l.length <= 120), 'each line fits the letter');
  }
});

test('epilogue: the station at dawn, mile nine mended, the waltz in print [R20.11]', () => {
  const dawn = stationScene('of', { dawn: true });
  assert.ok(dawn.includes('at-dawn'));
  assert.ok(!dawn.includes('by-day'));
  assert.ok(!dawn.includes('<!--day:'), 'every mark filled or dropped');
  assert.notEqual(dawn, stationScene('of'), 'not the night drawing');
  // Mile nine mended: the tenth pole stands, birds on the last span, the marker; none of Vane's things.
  const grey = marshScene('em');
  const mended = marshScene('em', { mended: true });
  assert.ok(!mended.includes('NaN'), 'every number drawn');
  for (const cls of ['mended-poles', 'marsh-marker']) {
    assert.ok(mended.includes(`class="${cls}"`), cls);
    assert.ok(!grey.includes(`class="${cls}"`), `not in Morning 2: ${cls}`);
  }
  for (const cls of ['broken-pole', 'marsh-watch', 'marsh-testset', 'marsh-boots', 'marsh-lantern', 'footprints', 'scrap']) {
    assert.ok(grey.includes(`class="${cls}`), `Morning 2 keeps ${cls}`);
    assert.ok(!mended.includes(`class="${cls}`), `gone at mile nine: ${cls}`);
  }
  const starlings = (svg) => svg.split('class="starlings"').length - 1;
  assert.equal(starlings(mended), starlings(grey) + 2, 'the birds back on the last span and the next');
  assert.equal(marshScene('em', { mended: true }), mended, 'the same every time');
  const printed = printedScene();
  assert.ok(printed.includes('data-scene="printed"'));
  assert.ok(printed.includes('VALSE') && printed.includes('For E. and M. Vane'));
  assert.ok(printed.includes('Miss Ada'));
  assert.equal(printedScene(), printed, 'the same every time');
  // The player draws each slide its own way.
  const html = storyHtml(EPILOGUE_SLIDES, 'The epilogue');
  assert.ok(html.includes('at-dawn') && html.includes('marsh-marker') && html.includes('data-scene="printed"'));
  // Its own prefix, so its ids never clash with the station's on the same page.
  assert.ok(html.includes('id="em-sky"'));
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

// The nocturne plays to its close at the end of the epilogue [R20.11, design 9].
function fakePianoCtx() {
  const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {}, cancelScheduledValues() {} });
  const notes = [];
  const node = () => ({ connect: (x) => x, disconnect() {} });
  return {
    notes, currentTime: 0, sampleRate: 4000,
    createGain() { return { ...node(), gain: param() }; },
    createConvolver() { return node(); },
    createStereoPanner() { return { ...node(), pan: param() }; },
    createBiquadFilter() { return { ...node(), frequency: param(), Q: param() }; },
    createOscillator() { const o = { ...node(), frequency: param(), detune: param(), start: (t) => notes.push(t), stop() {} }; return o; },
    createBuffer(ch, len) { const d = new Float32Array(len); return { getChannelData: () => d }; },
    createBufferSource() { return { ...node(), start() {}, stop() {} }; },
  };
}

test('epilogue: the nocturne goes on to its own last bars and rolls its last chord, never cut off [R20.11]', async () => {
  const { Piano, CADENCE_BARS, pianoUntilLast, pianoBarBeat } = await import('../src/audio/piano.js');
  const { NOCTURNE, NOCTURNE_BEAT_SECONDS: beat } = await import('../src/audio/scores.js');
  const n = NOCTURNE.length;
  // The close starts on the dominant and ends on the tonic.
  assert.deepEqual(NOCTURNE.slice(n - CADENCE_BARS).map(([c]) => c), ['Bb', 'Ebm', 'EbmLow']);
  assert.ok(pianoBarBeat(n - 1, n, beat) > pianoBarBeat(n - 2, n, beat), 'it slows into the last chord');
  assert.equal(pianoUntilLast(n - 1, n, beat), 0);

  const ctx = fakePianoCtx();
  const piano = new Piano(ctx, { connect() {} }, { on: true });
  assert.equal(piano.cadence(), null, 'nothing to close before it plays');
  piano.play();
  // Some way in (the epilogue's last slide comes about 35 s into the music): book a few bars.
  for (let s = 0; s < 36; s += 0.5) { ctx.currentTime = s; piano.schedule(); }
  const booked = piano.bar;
  assert.ok(booked < n - CADENCE_BARS);
  const tail = piano.cadence();
  assert.equal(piano.bar, n - CADENCE_BARS, 'on to the close after the bars already booked');
  assert.ok(Math.abs(tail - (piano.nextBarAt - ctx.currentTime + pianoUntilLast(n - CADENCE_BARS, n, beat))) < 1e-9);
  assert.ok(tail > 10 && tail < 20, `${tail.toFixed(1)} s to the last chord`);
  // Played on, the last chord comes when it said, and nothing after it.
  for (let s = 36; s < 36 + tail + 4; s += 0.5) { ctx.currentTime = s; piano.schedule(); }
  assert.equal(piano.bar, n);
  assert.ok(Math.abs(piano.lastAt - (36 + tail)) < 0.6);
  assert.ok(Math.max(...ctx.notes) < piano.lastAt + 1, 'the last chord is the last thing played');
  assert.ok(Math.abs(piano.cadence() - Math.max(0, piano.lastAt - ctx.currentTime)) < 1e-9, 'asked again, the same last chord');
  piano.stop(0.1);
  // Already in its close, it is left alone.
  const p2 = new Piano(fakePianoCtx(), { connect() {} }, { on: true });
  p2.play();
  p2.bar = n - 2;
  p2.cadence();
  assert.equal(p2.bar, n - 2);
  p2.stop(0.1);
});
