import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame, FAULT_GRACE_MS } from '../src/core/game.js';
import { panelHtml, welcomeHtml, CHAPTERS } from '../src/judge/judge.js';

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
  for (const type of ['JUDGE_JUMP_DAY', 'JUDGE_SET_MODE', 'JUDGE_SET_MESSAGE', 'JUDGE_SKIP', 'JUDGE_LIVES', 'JUDGE_INFINITE', 'JUDGE_FORCE_GAMEOVER', 'JUDGE_SHOW_STATS', 'JUDGE_DAWN', 'JUDGE_STORY']) {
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

test('judge: the panel is small: the chapters in story order, four buttons for the screen, and an exit [R13.2, R13.3, R13.4]', () => {
  const html = panelHtml();
  assert.deepEqual(CHAPTERS.map((c) => `${c.name}${c.note ? `: ${c.note}` : ''}`), ['The story', 'Night 1: sending', 'Morning 1', 'Night 2: receiving', 'Morning 2',
    'Night 3: the order', 'Dawn', 'Epilogue', 'Game over']);
  for (const label of [...CHAPTERS.flatMap((c) => [c.name, c.note, c.date].filter(Boolean)), 'Do it for me', 'Skip', 'Make a mistake', 'Deep night', 'Exit Kiroween Judge', 'Click anywhere to enable sound']) {
    assert.ok(html.includes(label), label);
  }
  assert.equal(html.match(/<button/g).length, CHAPTERS.length + 4 + 2); // + the running order toggle and Exit
  const w = welcomeHtml();
  for (const label of ['Start with the story', 'Pick a chapter', 'Captions are in Options']) assert.ok(w.includes(label), label);
});

test('judge: each chapter lands where it says [R13.3a]', () => {
  const calls = [];
  const g = T();
  const ctx = {
    dispatch: (e) => g.dispatch(e), story: () => calls.push('story'), morning: (n) => calls.push(`morning-${n}`),
    order: (step) => calls.push(`order-${step}`), dawn: () => calls.push('dawn'), epilogue: () => calls.push('epilogue'),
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
  for (const id of ['story', 'morning-1', 'morning-2', 'night-3', 'dawn', 'epilogue']) run(id);
  assert.deepEqual(calls, ['story', 'morning-1', 'morning-2', 'order-receive', 'dawn', 'epilogue']);
});

test('judge: Dawn plays the dawn at 06:00, then the notice with sample numbers [R13.3a, R9.9]', () => {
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
