import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame, FAULT_GRACE_MS } from '../src/core/game.js';
import { panelHtml, welcomeHtml, deskTools, chapterOf, CHAPTERS } from '../src/judge/judge.js';
import { FINISH_WPM } from '../src/core/stats.js';

const J = () => createGame({ judge: true, seed: 5 });
const T = () => createGame({ judge: true, seed: 5, timed: true, story: true });

test('judge: every day is one event away, straight to the first message [R13.3a, R13.6]', () => {
  for (const day of [1, 2, 3]) {
    const g = J();
    g.dispatch({ type: 'JUDGE_JUMP_DAY', day });
    assert.equal(g.state.screen, 'playing');
    assert.equal(g.state.day, day);
    assert.ok(g.state.message);
  }
  const g = J();
  g.dispatch({ type: 'JUDGE_JUMP_DAY', day: 'closing' });
  assert.equal(g.state.screen, 'closing');
});

test('judge: normal play ignores every judge event [R13.8]', () => {
  const g = createGame({ seed: 5 });
  for (const type of ['JUDGE_JUMP_DAY', 'JUDGE_SET_MODE', 'JUDGE_SET_MESSAGE', 'JUDGE_SKIP', 'JUDGE_FINISH', 'JUDGE_LIVES', 'JUDGE_INFINITE', 'JUDGE_FORCE_GAMEOVER', 'JUDGE_SHOW_STATS', 'JUDGE_DAWN', 'JUDGE_STORY']) {
    assert.deepEqual(g.dispatch({ type, day: 3, mode: 'day', text: 'HELLO', op: '-1', on: true }), []);
  }
  assert.equal(g.state.screen, 'start');
});

test('judge: lives cheats, and infinite lives never show game over [R13.3d]', () => {
  const g = J();
  g.dispatch({ type: 'JUDGE_JUMP_DAY', day: 1 });
  g.dispatch({ type: 'JUDGE_LIVES', op: '-1' });
  assert.equal(g.state.lives, 9);
  g.dispatch({ type: 'JUDGE_LIVES', op: '+1' });
  g.dispatch({ type: 'JUDGE_LIVES', op: '+1' });
  assert.equal(g.state.lives, 10);
  g.dispatch({ type: 'JUDGE_INFINITE', on: true });
  for (let i = 0; i < 30; i++) g.dispatch({ type: 'LETTER', letter: '?', t: i * FAULT_GRACE_MS }); // apart, so each costs [R5.4a]
  assert.equal(g.state.screen, 'playing');
  assert.equal(g.state.lives, 1);
  g.dispatch({ type: 'JUDGE_LIVES', op: 'full' });
  assert.equal(g.state.lives, 10);
  g.dispatch({ type: 'JUDGE_INFINITE', on: false });
  for (let i = 0; i < 10; i++) g.dispatch({ type: 'LETTER', letter: '?', t: (40 + i) * FAULT_GRACE_MS });
  assert.equal(g.state.screen, 'gameOver');
});

test('judge: skip, force game over, sample stats [R13.3c, R13.3f]', () => {
  const g = J();
  g.dispatch({ type: 'JUDGE_JUMP_DAY', day: 2 });
  g.dispatch({ type: 'JUDGE_SKIP' });
  assert.equal(g.state.msgIndex, 1);
  g.dispatch({ type: 'JUDGE_FORCE_GAMEOVER' });
  assert.equal(g.state.screen, 'gameOver');
  g.dispatch({ type: 'JUDGE_SHOW_STATS' });
  assert.equal(g.state.screen, 'dayStats');
  assert.equal(g.state.days.at(-1).messages, 5); // the sample numbers
});

test('judge: switch Night and Day Shift keeps the day; Day Shift never keeps a strange message [design 13]', () => {
  const g = J();
  g.dispatch({ type: 'JUDGE_JUMP_DAY', day: 3, mode: 'night' });
  g.dispatch({ type: 'JUDGE_SET_MODE', mode: 'day' });
  assert.equal(g.state.mode, 'day');
  assert.equal(g.state.day, 3);
  assert.ok(g.state.messages.every((m) => !m.strange));
  g.dispatch({ type: 'JUDGE_SET_MESSAGE', text: 'IT IS IN THE WIRES', strange: true });
  assert.equal(g.state.message.strange, false); // not in Day Shift
  g.dispatch({ type: 'JUDGE_SET_MODE', mode: 'night' });
  g.dispatch({ type: 'JUDGE_SET_MESSAGE', text: 'IT IS IN THE WIRES', strange: true });
  assert.equal(g.state.message.strange, true);
  assert.equal(g.state.message.letters, 'ITISINTHEWIRES');
});

test('judge: the panel is small: the chapters in story order, eight desk tools, and an exit [R13.2, R13.3]', () => {
  const html = panelHtml();
  assert.deepEqual(CHAPTERS.map((c) => `${c.name}${c.note ? `: ${c.note}` : ''}`), ['The story', 'Night 1: sending', 'Morning 1', 'Night 2: receiving', 'Morning 2',
    'Night 3: the last puzzle', 'Epilogue', 'Game over']);
  for (const label of [...CHAPTERS.flatMap((c) => [c.name, c.note, c.date].filter(Boolean)), 'Send it for me', 'Mark as done', 'Make a mistake', 'Open the forms', 'Skip to the last puzzle', 'Ask the right question', 'Skip to the last telegram', 'Ask again', 'Exit Kiroween Judge', 'Click anywhere to enable sound']) {
    assert.ok(html.includes(label), label);
  }
  assert.ok(!html.includes('Deep night'));
  assert.equal(html.match(/<button/g).length, CHAPTERS.length + 8 + 1); // + Exit
  const w = welcomeHtml();
  for (const label of ['Start from the beginning', 'or jump to a chapter', 'Accessibility settings are in Options', 'Game over']) assert.ok(w.includes(label), label);
  // Every chapter but the story (that is "Start from the beginning") is one click away on the card itself.
  for (const c of CHAPTERS.filter((x) => x.id !== 'story')) assert.ok(w.includes(`data-judge="w-${c.id}"`), c.id);
  assert.ok(!html.includes('aria-expanded'), 'the running order is always open');
});

test('judge: the desk tools show only where they work, named for what they do [R13.3]', () => {
  const none = { solve: null, skip: null, mistake: null, forms: null, last: null, right: null, ending: null, again: null };
  assert.deepEqual(deskTools({ screen: 'playing', role: 'send', letterLeft: true }), { ...none, solve: 'Send it for me', skip: 'Mark as done', mistake: 'Make a mistake' });
  // While it answers a wrong question, up to the lamp going out: the notice at once, or the list again [R18.7].
  assert.deepEqual(deskTools({ screen: 'order', losing: true, choosing: true }), { ...none, ending: 'Skip to the notice', again: 'Ask again' });
  assert.deepEqual(deskTools({ screen: 'playing', role: 'receive', letterLeft: true }), { ...none, solve: 'Receive it for me', skip: 'Mark as done', mistake: 'Make a mistake' });
  assert.deepEqual(deskTools({ screen: 'playing', role: 'send', letterLeft: true, solving: true }), { ...none, solve: 'Sending…', skip: 'Mark as done' });
  assert.equal(deskTools({ screen: 'playing', role: 'receive', letterLeft: true, solving: true }).solve, 'Receiving…');
  assert.deepEqual(deskTools({ screen: 'order', pileReady: true, choosing: true }), { ...none, forms: 'Open the forms', right: 'Ask the right question' }); // the sign is up [R18.9]
  assert.deepEqual(deskTools({ screen: 'order', choosing: true }), { ...none, right: 'Ask the right question' }); // the forms or the list open
  assert.deepEqual(deskTools({ screen: 'order', keeping: true }), { ...none, ending: 'Skip to the last telegram' }); // it fails with its loves [R18.6]
  // Night 3 before the sign: the last puzzle is one click away, on the desk and between telegrams.
  for (const screen of ['playing', 'messageDone', 'waiting']) assert.equal(deskTools({ screen, beforeSign: true }).last, 'Skip to the last puzzle', screen);
  assert.equal(deskTools({ screen: 'order', beforeSign: true }).last, null);
  assert.deepEqual(deskTools({ screen: 'order' }), none); // the forms or the list already open, or the answers
  assert.deepEqual(deskTools({ screen: 'messageDone' }), none); // the stamp is coming down
  assert.equal(deskTools({ screen: 'playing', role: 'send', letterLeft: true, forgiving: true }).mistake, null); // Vane's goodbye [R18.6]
  assert.deepEqual(deskTools({ screen: 'waiting', moreToCome: true }), { ...none, skip: 'Bring the next telegram' });
  assert.deepEqual(deskTools({ screen: 'waiting' }), none);
  assert.deepEqual(deskTools({ screen: 'morning', riddleOpen: true }), { ...none, solve: 'Solve the riddle' });
  assert.deepEqual(deskTools({ screen: 'morning' }), none);
  assert.deepEqual(deskTools({ screen: 'morning', show: 'cutscene' }), { ...none, skip: 'Skip the scene' });
  assert.deepEqual(deskTools({ screen: 'story', show: 'story' }), { ...none, skip: 'Skip the story' });
  assert.deepEqual(deskTools({ screen: 'epilogue', show: 'epilogue' }), { ...none, skip: 'Skip the epilogue' });
  for (const screen of ['start', 'dayIntro', 'orderLost', 'dayStats', 'gameOver', 'closing']) assert.deepEqual(deskTools({ screen }), none, screen);
});

test('judge: Mark as done writes the telegram out and leaves it on the desk for its stamp [R13.3c]', () => {
  const g = J();
  g.dispatch({ type: 'JUDGE_JUMP_DAY', day: 2 });
  const { msgIndex, message } = g.state;
  const out = g.dispatch({ type: 'JUDGE_FINISH' });
  assert.equal(g.state.screen, 'messageDone');
  assert.equal(g.state.msgIndex, msgIndex); // not on to the next: that comes by itself after the stamp
  assert.equal(g.state.pos, message.letters.length);
  const types = out.map((e) => e.type);
  assert.ok(types.indexOf('JUDGE_FILLED') < types.indexOf('MESSAGE_DONE'));
  assert.deepEqual(out.find((e) => e.type === 'JUDGE_FILLED'), { type: 'JUDGE_FILLED', from: 0, next: message.letters.length }); // the tape is written from here
  assert.equal(g.state.done, 1);
  assert.deepEqual(g.dispatch({ type: 'JUDGE_FINISH' }), []); // nothing more to finish
  g.dispatch({ type: 'NEXT_MESSAGE' });
  assert.equal(g.state.msgIndex, msgIndex + 1);
});

test('judge: Open the forms is offered only while the sign is up, and opens the pile as a click does [R13.3, R18.9]', () => {
  const g = J();
  const ready = () => { const s = g.state; return s.screen === 'order' && s.order?.phase === 'open' && s.order.step === 'sign'; };
  g.dispatch({ type: 'JUDGE_ORDER', step: 'sign' });
  assert.ok(ready());
  g.dispatch({ type: 'ORDER_PILE_OPEN' }); // what the button sends after the pile has glowed
  assert.equal(g.state.order.step, 'pile');
  assert.ok(!ready());
  g.dispatch({ type: 'ORDER_PILE_CLOSE' });
  assert.ok(ready());
});

test('judge: Skip to the last puzzle brings the sign from the first message of Night 3, with all six forms on the nail [R13.3, R18.9]', () => {
  const g = J();
  const ev = [];
  g.dispatch({ type: 'JUDGE_ORDER', step: 'receive' }); // the chapter "Night 3: the last puzzle"
  assert.equal(g.state.screen, 'playing');
  ev.push(...g.dispatch({ type: 'JUDGE_ORDER', step: 'sign' })); // what the button sends
  assert.equal(g.state.screen, 'order');
  assert.equal(g.state.order.phase, 'open');
  assert.equal(ev.filter((e) => e.type === 'PILE_ADD').length, 6);
});

test('judge: Ask the right question puts LOVE\'s question on the desk, from the sign or the forms [R13.3, R18.9]', () => {
  for (const open of [false, true]) {
    const g = J();
    g.dispatch({ type: 'JUDGE_ORDER', step: 'sign' });
    if (open) g.dispatch({ type: 'ORDER_PILE_OPEN' });
    g.dispatch({ type: 'JUDGE_ORDER', step: 'ask', word: 'LOVE' }); // what the button sends
    assert.equal(g.state.screen, 'playing');
    assert.equal(g.state.order.step, 'typing');
    assert.equal(g.state.message.text, 'WHO IS YOUR LOVED ONE');
  }
});

test('judge: each desk tool the panel shows changes the game, and each one it hides would not [R13.3]', () => {
  const g = J();
  const view = () => {
    const s = g.state;
    return { screen: s.screen, role: s.message?.role, letterLeft: !!s.message?.letters[s.pos],
      riddleOpen: !!s.morning && !s.morning.solved && !s.morning.cutscene, moreToCome: !!s.clock && s.msgIndex < s.messages.length };
  };
  const snap = () => JSON.stringify(g.state);
  const setups = [
    () => g.dispatch({ type: 'JUDGE_JUMP_DAY', day: 1 }),
    () => g.dispatch({ type: 'JUDGE_JUMP_DAY', day: 2 }),
    () => g.dispatch({ type: 'JUDGE_MORNING', n: 1 }),
    () => { g.dispatch({ type: 'JUDGE_MORNING', n: 2 }); g.dispatch({ type: 'JUDGE_SKIP' }); },
    () => g.dispatch({ type: 'JUDGE_FORCE_GAMEOVER' }),
    () => g.dispatch({ type: 'JUDGE_SHOW_STATS' }),
  ];
  for (const setup of setups) {
    setup();
    const before = snap();
    // What main.js sends: "Mark as done" on a telegram, JUDGE_SKIP for the rest ("Solve the riddle" too); "Send it for me" plays sound first.
    const tools = deskTools(view());
    const shown = tools.skip || tools.solve === 'Solve the riddle';
    g.dispatch({ type: g.state.screen === 'playing' ? 'JUDGE_FINISH' : 'JUDGE_SKIP' });
    assert.equal(snap() !== before, !!shown, `${g.state.screen}: ${shown}`);
  }
});

test('judge: the running order follows the game as it goes on by itself [R13.2]', () => {
  const night = (day, screen = 'playing') => chapterOf({ screen, mode: 'night', day });
  assert.equal(chapterOf({ screen: 'story' }), 'story');
  assert.equal(night(1), 'night-1');
  assert.equal(night(1, 'dayStats'), 'night-1'); // its dawn notice is still the night
  assert.equal(chapterOf({ screen: 'morning', mode: 'night', day: 1, morningN: 1 }), 'morning-1');
  assert.equal(night(2, 'dayIntro'), 'night-2');
  assert.equal(night(3, 'order'), 'night-3');
  assert.equal(chapterOf({ screen: 'epilogue', mode: 'night', day: 3 }), 'epilogue');
  assert.equal(chapterOf({ screen: 'gameOver', mode: 'night', day: 2 }), 'gameover');
  // A tutorial is the start of its night [R13.5].
  assert.equal(chapterOf({ screen: 'tutorial', mode: 'night', day: 1, tutorialDay: 2 }), 'night-2');
  for (const v of [{ screen: 'playing', mode: 'day', day: 1 }, { screen: 'start' }, { screen: 'tutorial', mode: 'night', day: 1 }, { screen: 'closing', mode: 'night', day: 3 }]) {
    assert.equal(chapterOf(v), null, JSON.stringify(v)); // no chapter: the running order keeps what it had
  }
  // Every chapter the game can be in is one of the running order's.
  for (const id of ['story', 'night-1', 'morning-1', 'night-2', 'morning-2', 'night-3', 'epilogue', 'gameover']) assert.ok(CHAPTERS.some((c) => c.id === id), id);
});

test('judge: each chapter lands where it says [R13.3a]', () => {
  const calls = [];
  const g = T();
  const ctx = {
    dispatch: (e) => g.dispatch(e), story: () => calls.push('story'), morning: (n) => calls.push(`morning-${n}`),
    order: (step) => calls.push(`order-${step}`), epilogue: () => calls.push('epilogue'),
    gameOver: () => g.dispatch({ type: 'JUDGE_FORCE_GAMEOVER' }),
  };
  const run = (id) => CHAPTERS.find((c) => c.id === id).run(ctx);
  // Night 1 and Night 2 start with their tutorial, every time; after it ("Skip the tutorial" too) comes
  // the day's card, which says what the night asks [R13.5, R9.8].
  for (const [day, kind] of [[1, 'send'], [2, 'receive']]) {
    for (let i = 0; i < 2; i++) {
      run(`night-${day}`);
      assert.equal(g.state.screen, 'tutorial');
      assert.deepEqual(g.state.tutorial, { kind, day });
      assert.equal(deskTools({ screen: 'tutorial' }).skip, 'Skip the tutorial');
      g.dispatch({ type: 'JUDGE_SKIP' });
      assert.equal(g.state.screen, 'dayIntro');
      assert.equal(g.state.mode, 'night');
      assert.equal(g.state.day, day);
    }
  }
  assert.equal(g.saved.settings.tutorial, 'ask', 'Judge mode keeps no tutorial setting');
  run('gameover');
  assert.equal(g.state.screen, 'gameOver');
  for (const id of ['story', 'morning-1', 'morning-2', 'night-3', 'epilogue']) run(id);
  assert.deepEqual(calls, ['story', 'morning-1', 'morning-2', 'order-receive', 'epilogue']);
});

test('judge: JUDGE_DAWN (`?dawn`) plays the dawn at 06:00, then the notice with sample numbers [design 13, R9.9]', () => {
  const g = T();
  assert.deepEqual(g.dispatch({ type: 'JUDGE_DAWN' }), []); // nothing on the desk yet
  g.dispatch({ type: 'JUDGE_JUMP_DAY', day: 2 });
  const out = g.dispatch({ type: 'JUDGE_DAWN' });
  const types = out.map((e) => e.type);
  assert.ok(types.indexOf('CLOCK') < types.indexOf('DAWN'));
  assert.equal(out.find((e) => e.type === 'CLOCK').time, '06:00');
  assert.equal(out.find((e) => e.type === 'DAWN').at, '06:00');
  assert.equal(g.state.screen, 'dayStats');
  assert.equal(g.state.days.at(-1).day, 2);
  assert.equal(g.state.clock.time, '06:00');
  g.dispatch({ type: 'NEXT_DAY' }); // Night 2's morning comes next, in Judge mode too [R13.5]
  assert.equal(g.state.screen, 'morning');
  assert.equal(g.state.morning.n, 2);
});

test('judge: Play the story starts it, and its end leads to Day 1 [R13.3g]', () => {
  const g = T();
  g.dispatch({ type: 'JUDGE_JUMP_DAY', day: 3 });
  g.dispatch({ type: 'JUDGE_STORY' });
  assert.equal(g.state.screen, 'story');
  g.dispatch({ type: 'STORY_DONE' });
  // The sending tutorial comes first, and asks nothing; finishing it sets nothing, so it comes again
  // next time [R13.5].
  assert.equal(g.state.screen, 'tutorial');
  g.dispatch({ type: 'TUTORIAL_DONE' });
  assert.equal(g.state.screen, 'dayIntro');
  assert.equal(g.state.day, 1);
  assert.equal(g.saved.settings.tutorial, 'ask');
  g.dispatch({ type: 'JUDGE_STORY' });
  g.dispatch({ type: 'STORY_DONE' });
  assert.equal(g.state.screen, 'tutorial', 'again');
  const fresh = T();
  fresh.dispatch({ type: 'JUDGE_STORY' });
  assert.equal(fresh.state.screen, 'story');
});

test('judge: "Never" in Options turns a tutorial off for the visit; the other still plays [R13.5, R2.1]', () => {
  const settings = { tutorial: 'ask', tutorialReceive: 'ask' }; // what Options holds, never saved
  const g = createGame({ judge: true, seed: 5, timed: true, story: true, tutorialSetting: (key) => settings[key] });
  settings.tutorial = 'never';
  g.dispatch({ type: 'JUDGE_JUMP_DAY', day: 1, mode: 'night', teach: true });
  assert.equal(g.state.screen, 'playing'); // no tutorial, straight to the first message
  g.dispatch({ type: 'JUDGE_JUMP_DAY', day: 2, mode: 'night', teach: true });
  assert.deepEqual(g.state.tutorial, { kind: 'receive', day: 2 });
  settings.tutorialReceive = 'never';
  g.dispatch({ type: 'JUDGE_JUMP_DAY', day: 2, mode: 'night', teach: true });
  assert.equal(g.state.screen, 'playing');
});

test('judge: a night worked only with "Mark as done" and "Bring the next telegram" still runs on to the dawn [R9.7a, R13.3c]', () => {
  const g = T();
  g.dispatch({ type: 'JUDGE_JUMP_DAY', day: 1 });
  for (let i = 0; i < 40 && g.state.done < g.state.messages.length; i++) {
    const s = g.state.screen;
    g.dispatch({ type: s === 'playing' ? 'JUDGE_FINISH' : s === 'messageDone' ? 'NEXT_MESSAGE' : 'JUDGE_SKIP' });
  }
  assert.equal(g.state.clock.started, true);
  for (let i = 0; i < 30; i++) g.dispatch({ type: 'TICK', ms: 1000 });
  assert.equal(g.state.screen, 'dayStats');
  assert.equal(g.state.clock.time, '06:00');
});

test('judge: "Skip to dawn" once the work is done, with the night\'s own numbers; not on Night 3 [R13.3c, R9.9]', () => {
  assert.equal(deskTools({ screen: 'waiting', dawnNext: true }).skip, 'Skip to dawn');
  assert.equal(deskTools({ screen: 'waiting', moreToCome: true, dawnNext: false }).skip, 'Bring the next telegram');
  assert.equal(deskTools({ screen: 'waiting' }).skip, null);
  const g = T();
  g.dispatch({ type: 'JUDGE_JUMP_DAY', day: 2 });
  for (let i = 0; i < 40 && g.state.done < g.state.messages.length; i++) {
    const s = g.state.screen;
    g.dispatch({ type: s === 'playing' ? 'JUDGE_FINISH' : s === 'messageDone' ? 'NEXT_MESSAGE' : 'JUDGE_SKIP' });
  }
  g.dispatch({ type: 'NEXT_MESSAGE' });
  assert.equal(g.state.screen, 'waiting');
  const types = g.dispatch({ type: 'JUDGE_SKIP' }).map((e) => e.type);
  assert.ok(types.indexOf('DAWN') >= 0 && types.indexOf('DAWN') < types.indexOf('DAY_ENDED'), types.join());
  assert.equal(g.state.screen, 'dayStats');
  assert.equal(g.state.clock.time, '06:00');
  // Its own numbers, not the sample ones: the letters of "Mark as done" count as right, at a steady operator's pace.
  const night = g.state.days.at(-1);
  assert.equal(night.messages, 5);
  assert.equal(night.lettersCorrect, g.state.messages.reduce((n, m) => n + m.letters.length, 0));
  assert.equal(night.mistakes, 0);
  assert.ok(Math.abs(night.wpm - FINISH_WPM) < 0.01, String(night.wpm));
  // Night 3: the work done brings the order's sign, never the dawn.
  const n3 = T();
  n3.dispatch({ type: 'JUDGE_ORDER', step: 'sign' });
  n3.dispatch({ type: 'JUDGE_SKIP' });
  assert.notEqual(n3.state.screen, 'dayStats');
});

test('judge: infinite lives also covers idling and the late drain, and holds the clock at 06:00 [R13.3d]', () => {
  const g = T();
  g.dispatch({ type: 'JUDGE_JUMP_DAY', day: 1 });
  g.dispatch({ type: 'JUDGE_INFINITE', on: true });
  g.dispatch({ type: 'INPUT', t: 0 });
  for (let i = 0; i < 3000; i++) g.dispatch({ type: 'TICK', ms: 1000 });
  assert.equal(g.state.screen, 'playing');
  assert.ok(g.state.lives >= 1);
});
