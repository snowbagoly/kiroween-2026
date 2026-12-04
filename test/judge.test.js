import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame, FAULT_GRACE_MS } from '../src/core/game.js';
import { panelHtml, welcomeHtml, deskTools, chapterOf, CHAPTERS } from '../src/judge/judge.js';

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
  assert.ok(['Apprentice', 'Operator', 'Master'].includes(g.state.days.at(-1).rank));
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

test('judge: the panel is small: the chapters in story order, seven desk tools, and an exit [R13.2, R13.3]', () => {
  const html = panelHtml();
  assert.deepEqual(CHAPTERS.map((c) => `${c.name}${c.note ? `: ${c.note}` : ''}`), ['The story', 'Night 1: sending', 'Morning 1', 'Night 2: receiving', 'Morning 2',
    'Night 3: the last puzzle', 'Epilogue', 'Game over']);
  for (const label of [...CHAPTERS.flatMap((c) => [c.name, c.note, c.date].filter(Boolean)), 'Watch it sent', 'Finish', 'Make a mistake', 'Open the forms', 'Skip to the last puzzle', 'Ask the right question', 'Skip to the last telegram', 'Exit Kiroween Judge', 'Click anywhere to enable sound']) {
    assert.ok(html.includes(label), label);
  }
  assert.ok(!html.includes('Deep night'));
  assert.equal(html.match(/<button/g).length, CHAPTERS.length + 7 + 1); // + Exit
  const w = welcomeHtml();
  for (const label of ['Start from the beginning', 'or jump to a chapter', 'Captions are in Options', 'Watch it sent', 'Finish', 'Skip to the last puzzle']) assert.ok(w.includes(label), label);
  // Every chapter but the story (that is "Start from the beginning") is one click away on the card itself.
  for (const c of CHAPTERS.filter((x) => x.id !== 'story')) assert.ok(w.includes(`data-judge="w-${c.id}"`), c.id);
  assert.ok(!html.includes('aria-expanded'), 'the running order is always open');
});

test('judge: the desk tools show only where they work, named for what they do [R13.3]', () => {
  const none = { solve: null, skip: null, mistake: null, forms: null, last: null, right: null, ending: null };
  assert.deepEqual(deskTools({ screen: 'playing', role: 'send', letterLeft: true }), { ...none, solve: 'Watch it sent', skip: 'Finish', mistake: 'Make a mistake' });
  assert.deepEqual(deskTools({ screen: 'playing', role: 'receive', letterLeft: true }), { ...none, solve: 'Watch it received', skip: 'Finish', mistake: 'Make a mistake' });
  assert.deepEqual(deskTools({ screen: 'playing', role: 'send', letterLeft: true, solving: true }), { ...none, solve: 'Watching…', skip: 'Finish' });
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

test('judge: Finish writes the telegram out and leaves it on the desk for its stamp [R13.3c]', () => {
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
    // What main.js sends: "Finish" on a telegram, JUDGE_SKIP for the rest ("Solve the riddle" too); "Watch" plays sound first.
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
  for (const day of [1, 2]) {
    run(`night-${day}`);
    assert.equal(g.state.screen, 'playing');
    assert.equal(g.state.mode, 'night');
    assert.equal(g.state.day, day);
  }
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
  g.dispatch({ type: 'NEXT_DAY' });
  assert.equal(g.state.day, 3);
});

test('judge: Play the story starts it, and its end leads to Day 1 [R13.3g]', () => {
  const g = T();
  g.dispatch({ type: 'JUDGE_JUMP_DAY', day: 3 });
  g.dispatch({ type: 'JUDGE_STORY' });
  assert.equal(g.state.screen, 'story');
  g.dispatch({ type: 'STORY_DONE' });
  assert.equal(g.state.day, 1);
  const fresh = T();
  fresh.dispatch({ type: 'JUDGE_STORY' });
  assert.equal(fresh.state.screen, 'story');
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
