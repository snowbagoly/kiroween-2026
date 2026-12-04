import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createTutorial, SHEETS, RECEIVE_SHEETS, TUTORIAL_LETTER, HEARD_LETTER } from '../src/core/tutorial.js';
import { createGame } from '../src/core/game.js';
import { defaultData, cleanData, SAVE_VERSION } from '../src/core/settings.js';
import { cardHtml } from '../src/ui/screens.js';

test('tutorial: the sending sheets and the receiving sheets, in the order of R2.2', () => {
  assert.deepEqual(SHEETS.map((s) => s.id), ['dot', 'dash', 'letter', 'dial']);
  // Receiving builds up as sending does: a dot (E), a dash (T), then both (A), then Replay.
  assert.deepEqual(RECEIVE_SHEETS.map((s) => s.id), ['heard-e', 'heard-t', 'heard-a', 'replay']);
  assert.deepEqual(RECEIVE_SHEETS.filter((s) => s.kind === 'type').map((s) => s.letter), ['E', 'T', HEARD_LETTER]);
  assert.equal(HEARD_LETTER, 'A'); // a dot and a dash, as its sheet says
});

test('tutorial: each check passes on the right input and keeps the sheet on the wrong one [R2.4]', () => {
  const t = createTutorial();
  assert.equal(t.total, 4);
  assert.equal(t.symbol('-'), 'fail');
  assert.equal(t.index, 0);
  assert.equal(t.letter('E'), null); // letters do not count on the dot sheet
  assert.equal(t.symbol('.'), 'pass');
  assert.equal(t.symbol('.'), 'fail');
  assert.equal(t.symbol('-'), 'pass');
  assert.equal(t.symbol('.'), null); // single presses do not count on the letter sheet
  assert.equal(t.letter('N'), 'fail');
  assert.equal(t.letter(null), 'fail');
  assert.equal(t.letter(TUTORIAL_LETTER), 'pass');
  assert.equal(t.typed('x'), null);
  assert.equal(t.key(), 'pass');
  assert.equal(t.done, true);
  assert.equal(t.sheet, null);
  assert.equal(t.key(), null);
});

test('tutorial: the receiving one takes E, T and A by ear, then Replay [R2.2]', () => {
  const t = createTutorial('receive');
  assert.equal(t.total, 4);
  assert.equal(t.replay(), null); // Replay only plays the letter again on a listening sheet
  assert.equal(t.key(), null);
  assert.equal(t.typed('t'), 'fail'); // the dot is E
  assert.equal(t.index, 0);
  assert.equal(t.typed('e'), 'pass');
  assert.equal(t.typed('e'), 'fail'); // the dash is T
  assert.equal(t.typed('T'), 'pass');
  assert.equal(t.typed('e'), 'fail');
  assert.equal(t.typed(HEARD_LETTER.toLowerCase()), 'pass');
  assert.equal(t.typed(HEARD_LETTER), null); // typing does not count on the Replay sheet
  assert.equal(t.replay(), 'pass');
  assert.equal(t.done, true);
});

test('tutorial: the sheet card shows the text, a press meter on press sheets, and the skip button [R2.3, R2.5]', () => {
  const press = cardHtml('tutorial', { sheet: SHEETS[0], index: 0, total: 4 });
  assert.ok(press.includes('Note 1 of 4') && press.includes(SHEETS[0].text) && press.includes('press-meter'));
  assert.ok(press.includes('Put the sheets away'));
  // Both receiving sheets have the desk's own "Replay" button.
  for (const [i, sheet] of RECEIVE_SHEETS.entries()) {
    const recv = cardHtml('tutorial', { sheet, index: i, total: 2 });
    assert.ok(!recv.includes('press-meter') && recv.includes('>Replay<') && recv.includes('Put the sheets away'), sheet.id);
  }
});

test('tutorial: the receiving one is asked before Day 2, in both modes, and not after a restart [R2.1a]', () => {
  for (const mode of ['night', 'day']) {
    let saved = defaultData();
    saved.settings.tutorial = 'never';
    const g = createGame({ data: saved, save: (d) => { saved = d; } });
    g.dispatch({ type: 'PICK_MODE', mode });
    g.dispatch({ type: 'CONTINUE' });
    for (let m = 0; m < 5; m++) {
      for (const l of g.state.message.letters) g.dispatch({ type: 'LETTER', letter: l });
      g.dispatch({ type: 'NEXT_MESSAGE' });
    }
    g.dispatch({ type: 'NEXT_DAY' }); // no story: no morning
    assert.equal(g.state.screen, 'tutorialDialog', mode);
    assert.deepEqual(g.state.tutorial, { kind: 'receive', day: 2 });
    assert.ok(cardHtml('tutorialDialog', { tutorial: 'receive' }).includes('Learn to receive?'));
    g.dispatch({ type: 'TUTORIAL_CHOICE', choice: 'start' });
    assert.equal(g.state.screen, 'tutorial');
    g.dispatch({ type: 'TUTORIAL_DONE' });
    assert.equal(g.state.screen, 'dayIntro');
    assert.equal(g.state.day, 2);
    assert.equal(g.state.tutorial, null);
    // Only the receiving setting changes.
    assert.equal(saved.settings.tutorialReceive, 'never');
    assert.equal(saved.settings.tutorial, 'never');
    // Out of lives on Day 2, then "Restart this day": the day again, not its tutorial.
    g.dispatch({ type: 'CONTINUE' });
    for (let i = 0; i < 10; i++) g.dispatch({ type: 'LETTER', letter: '?', t: i * 10000 });
    assert.equal(g.state.screen, 'gameOver');
    g.dispatch({ type: 'RESTART_DAY' });
    assert.equal(g.state.screen, 'dayIntro');
  }
});

test('tutorial setting: Never on one tutorial leaves the other asking; an old save\'s Never covers both [R2.1]', () => {
  let saved = defaultData();
  const g = createGame({ data: saved, save: (d) => { saved = d; } });
  g.dispatch({ type: 'PICK_MODE', mode: 'night' });
  g.dispatch({ type: 'TUTORIAL_CHOICE', choice: 'never' });
  assert.equal(saved.settings.tutorial, 'never');
  assert.equal(saved.settings.tutorialReceive, 'ask');
  const old = cleanData({ version: SAVE_VERSION, settings: { tutorial: 'never' } });
  assert.equal(old.settings.tutorialReceive, 'never');
  assert.equal(cleanData({ version: SAVE_VERSION, settings: {} }).settings.tutorialReceive, 'ask');
});

const ask = () => defaultData();

test('tutorial setting: first start asks; Not now keeps asking next time [R2.1a, R2.1b]', () => {
  let saved = ask();
  const g = createGame({ data: saved, save: (d) => { saved = d; } });
  g.dispatch({ type: 'PICK_MODE', mode: 'night' });
  assert.equal(g.state.screen, 'tutorialDialog');
  g.dispatch({ type: 'TUTORIAL_CHOICE', choice: 'notnow' });
  assert.equal(saved.settings.tutorial, 'ask');
  const next = createGame({ data: saved });
  next.dispatch({ type: 'PICK_MODE', mode: 'day' });
  assert.equal(next.state.screen, 'tutorialDialog');
});

test('tutorial setting: finishing or skipping sets Never, and Never skips the dialog [R2.1c, R2.1d]', () => {
  let saved = ask();
  const g = createGame({ data: saved, save: (d) => { saved = d; } });
  g.dispatch({ type: 'PICK_MODE', mode: 'night' });
  g.dispatch({ type: 'TUTORIAL_CHOICE', choice: 'start' });
  assert.equal(g.state.screen, 'tutorial');
  assert.equal(g.state.lives, 10);
  g.dispatch({ type: 'TUTORIAL_DONE' });
  assert.equal(saved.settings.tutorial, 'never');
  assert.equal(g.state.screen, 'dayIntro');
  assert.equal(g.state.day, 1);
  const next = createGame({ data: saved });
  next.dispatch({ type: 'PICK_MODE', mode: 'night' });
  assert.equal(next.state.screen, 'dayIntro');
});

test('tutorial: letters on the tutorial screen never cost a life', () => {
  const g = createGame();
  g.dispatch({ type: 'PICK_MODE', mode: 'night' });
  g.dispatch({ type: 'TUTORIAL_CHOICE', choice: 'start' });
  for (let i = 0; i < 20; i++) g.dispatch({ type: 'LETTER', letter: 'Q' });
  assert.equal(g.state.lives, 10);
  assert.equal(g.state.screen, 'tutorial');
});

test('tutorial: on a phone the sheets talk about the key and taps, not Space [R15.1]', async () => {
  const { SHEETS, RECEIVE_SHEETS, touchText } = await import('../src/core/tutorial.js');
  for (const sh of [...SHEETS, ...RECEIVE_SHEETS]) {
    const t = touchText(sh.text);
    assert.doesNotMatch(t, /Space|any key|[Tt]ype|Press|on the wall/, sh.id);
  }
});
