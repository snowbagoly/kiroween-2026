import { test } from 'node:test';
import assert from 'node:assert/strict';
import fc from 'fast-check';
import { createGame, FAULT_GRACE_MS } from '../../src/core/game.js';
import { defaultData } from '../../src/core/settings.js';
import { RUNS, seed } from './arbitraries.js';

const never = () => { const d = defaultData(); d.settings.tutorial = d.settings.tutorialReceive = 'never'; return d; };

// Plays Day 1 right, so the run is on Day 2 (receiving only).
function toDay2(g) {
  g.dispatch({ type: 'PICK_MODE', mode: 'day' });
  g.dispatch({ type: 'CONTINUE' });
  for (let m = 0; m < 5; m++) {
    for (const l of g.state.message.letters) g.dispatch({ type: 'LETTER', letter: l });
    g.dispatch({ type: 'NEXT_MESSAGE' });
  }
  g.dispatch({ type: 'NEXT_DAY' });
  g.dispatch({ type: 'CONTINUE' });
}

const wrongFor = (l) => (l === 'Q' ? 'Z' : 'Q');

test('R4.3, R4.4, R5.4a: a right letter advances by one; a wrong letter removes one life, unless it follows a costly one within the grace', () => {
  const step = fc.record({ right: fc.boolean(), gap: fc.integer({ min: 0, max: 2 * FAULT_GRACE_MS }) });
  fc.assert(fc.property(seed, fc.array(step, { maxLength: 120 }), fc.boolean(), (s, picks, lower) => {
    const g = createGame({ data: never(), seed: s });
    toDay2(g);
    assert.equal(g.state.day, 2);
    let t = 0;
    let graceUntil = -Infinity; // the model of the rule
    for (const { right, gap } of picks) {
      t += gap;
      if (g.state.screen === 'messageDone') { g.dispatch({ type: 'NEXT_MESSAGE' }); graceUntil = -Infinity; }
      if (g.state.screen !== 'playing') break;
      const before = g.state;
      assert.equal(before.message.role, 'receive');
      const expected = before.message.letters[before.pos];
      const typed = right ? expected : wrongFor(expected);
      const ev = g.dispatch({ type: 'LETTER', letter: lower ? typed.toLowerCase() : typed, t });
      const after = g.state;
      if (right) {
        graceUntil = -Infinity;
        const finished = before.pos + 1 === before.message.letters.length;
        if (finished) assert.equal(after.screen, 'messageDone');
        else assert.equal(after.pos, before.pos + 1);
        assert.equal(after.lives, ev.some((e) => e.type === 'LIFE_REFILLED') ? before.lives + 1 : before.lives);
      } else {
        assert.equal(after.pos, before.pos);
        assert.ok(ev.some((e) => e.type === 'LETTER_WRONG'), 'a fault always shows');
        const costs = t >= graceUntil;
        if (costs) graceUntil = t + FAULT_GRACE_MS;
        assert.equal(after.lives, before.lives - (costs ? 1 : 0));
        assert.equal(ev.filter((e) => e.type === 'LIFE_LOST').length, costs ? 1 : 0);
        assert.equal(after.dayStats.mistakes, before.dayStats.mistakes + (costs ? 1 : 0), 'a free fault is not counted');
      }
      if (after.screen === 'gameOver') break;
    }
  }), RUNS);
});
