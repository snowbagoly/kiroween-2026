// Property tests for the mornings [design 16, R20.1, R20.6 to R20.8, R20.12, R20.13, R13.5].
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fc from 'fast-check';
import { createGame, SCREENS, FAULT_GRACE_MS } from '../../src/core/game.js';
import { createMorning, cleanAnswer } from '../../src/core/morning.js';
import { MORNINGS } from '../../src/story/arc.js';
import { defaultData } from '../../src/core/settings.js';
import { RUNS, seed, mode } from './arbitraries.js';

const never = () => { const d = defaultData(); d.settings.tutorial = d.settings.tutorialReceive = 'never'; return d; };

function playDay(g) {
  g.dispatch({ type: 'CONTINUE' });
  for (let i = 0, n = g.state.messages.length; i < n; i++) {
    const m = g.state.message;
    [...m.letters].forEach((l, j) => g.dispatch({ type: 'LETTER', letter: l, t: i * 100000 + j * 1000 }));
    g.dispatch({ type: 'NEXT_MESSAGE' });
  }
}

function afterNightOne({ s, m, judge }) {
  const g = createGame({ data: never(), seed: s, story: true, judge });
  g.dispatch({ type: 'PICK_MODE', mode: m });
  if (g.state.screen === 'storyOffer') g.dispatch({ type: 'STORY_CHOICE', choice: 'skip' });
  if (g.state.screen === 'tutorial') g.dispatch({ type: 'TUTORIAL_DONE' }); // Judge mode's tutorials [R13.5]
  playDay(g);
  g.dispatch({ type: 'NEXT_DAY' });
  if (g.state.screen === 'tutorial') g.dispatch({ type: 'TUTORIAL_DONE' });
  return g;
}

test('R20.1, R20.12, R13.5: the morning comes only in Night Shift, in Judge mode too', () => {
  fc.assert(fc.property(seed, mode, fc.boolean(), (s, m, judge) => {
    const g = afterNightOne({ s, m, judge });
    const want = m === 'night';
    assert.equal(g.state.screen, want ? 'morning' : 'dayIntro');
    if (!want) assert.equal(g.state.day, 2);
  }), RUNS);
});

test('R20.8: the lock opens with 1411 and with nothing else', () => {
  fc.assert(fc.property(fc.string({ maxLength: 8 }), (value) => {
    const m = createMorning(MORNINGS[1]);
    assert.equal(m.answer(value), cleanAnswer(value) === '1411' ? 'solved' : 'wrong');
  }), RUNS);
});

test('R20.10: the tape\'s word riddle opens with ROOMS PIANIST, in any case and spacing, and with nothing else', () => {
  const near = fc.constantFrom('ROOMS PIANIST', 'rooms pianist', 'Rooms Pianist', 'ROOMSPIANIST', 'ROOMS', 'PIANIST', 'WALTZ', 'ROOM SPIANIST');
  fc.assert(fc.property(fc.oneof(near, fc.string({ maxLength: 14 })), (value) => {
    const m = createMorning(MORNINGS[2]);
    for (const [id, item] of [['lantern', 'tape1'], ['broken', 'tape2'], ['bootspage', 'tape3']]) { m.look(id); m.take(item); }
    assert.equal(m.answer(value), cleanAnswer(value) === 'ROOMSPIANIST' ? 'solved' : 'wrong');
  }), RUNS);
});

const MORNING_EVENTS = fc.oneof(
  fc.record({ type: fc.constant('MORNING_LOOK'), id: fc.constantFrom('logbook', 'coat', 'record', 'calendar', 'clock', 'drawer', 'nope') }),
  fc.record({ type: fc.constant('MORNING_TAKE'), item: fc.constantFrom('clockKey', 'nope') }),
  fc.record({ type: fc.constant('MORNING_UNLOCK'), id: fc.constantFrom('clock', 'drawer', 'nope') }),
  fc.record({ type: fc.constant('MORNING_ANSWER'), value: fc.oneof(fc.constant('1411'), fc.string({ maxLength: 5 })) }),
  fc.constantFrom({ type: 'MORNING_CUTSCENE' }, { type: 'MORNING_DONE' }, { type: 'TICK', ms: 60000 }, { type: 'NEXT_DAY' }, { type: 'CONTINUE' }),
);

test('R20.6 to R20.8, R20.13: any morning ends only after its cutscene, on Night 2, and a restart never brings it back', () => {
  fc.assert(fc.property(seed, fc.array(MORNING_EVENTS, { maxLength: 40 }), (s, list) => {
    const g = afterNightOne({ s, m: 'night', skip: false, judge: false });
    let sawCutscene = false;
    for (const e of list) {
      const out = g.dispatch(e);
      if (out.some((x) => x.type === 'MORNING_CUTSCENE')) sawCutscene = true;
      assert.ok(SCREENS.includes(g.state.screen));
      // Nothing of the night runs in the morning: no clock, no lives lost [R20.6].
      assert.ok(!out.some((x) => ['CLOCK', 'LIFE_LOST', 'GAME_OVER'].includes(x.type)));
      if (g.state.screen !== 'morning') break;
    }
    if (g.state.screen !== 'morning') {
      assert.ok(sawCutscene, 'left only through the cutscene');
      assert.equal(g.state.screen, 'dayIntro');
      assert.equal(g.state.day, 2);
      // Out of lives, then "Restart this day": the same night again, never the morning [R20.13].
      g.dispatch({ type: 'CONTINUE' });
      for (let i = 0; i < 10; i++) g.dispatch({ type: 'LETTER', letter: '?', t: i * FAULT_GRACE_MS }); // apart, so each costs [R5.4a]
      g.dispatch({ type: 'RESTART_DAY' });
      assert.equal(g.state.screen, 'dayIntro');
      assert.equal(g.state.day, 2);
    }
  }), RUNS);
});

test('R20.9: the clock stays locked until its key is turned in it, and the key comes only from an opened logbook', () => {
  const ids = MORNINGS[1].things.map((t) => t.id);
  const step = fc.oneof(
    fc.record({ look: fc.constantFrom(...ids, 'nope') }),
    fc.record({ take: fc.constantFrom('clockKey', 'nope') }),
    fc.record({ unlock: fc.constantFrom(...ids, 'nope') }),
  );
  fc.assert(fc.property(fc.array(step, { maxLength: 20 }), (steps) => {
    const m = createMorning(MORNINGS[1]);
    let seenLog = false;
    let taken = false;
    let open = false;
    for (const st of steps) {
      if (st.look) { m.look(st.look); if (st.look === 'logbook') seenLog = true; } else if (st.take) {
        const got = m.take(st.take);
        assert.equal(got, st.take === 'clockKey' && seenLog && !taken);
        if (got) taken = true;
      } else {
        const got = m.unlock(st.unlock);
        assert.equal(got, st.unlock === 'clock' && taken && !open);
        if (got) open = true;
      }
      assert.equal(m.locked('clock'), !open);
    }
  }), RUNS);
});
