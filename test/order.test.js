import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../src/core/game.js';
import { defaultData } from '../src/core/settings.js';
import {
  createOrder, listRows, pressure, attemptsFor, ORDER_THOUGHTS, LAST_TELEGRAM, ADVERT, SIGN_DELAY_MS, LOST_LINES, LOST_TEXT,
  VANE_GOODNIGHT, WIFE_QUESTION, questionMessage,
} from '../src/director/order.js';
import { ORDER_WORDS } from '../src/core/message-pool.js';

// The order on Day 3, the end of the story [T44, T61, T62, R18, design 19].

const never = () => { const d = defaultData(); d.settings.tutorial = d.settings.tutorialReceive = 'never'; return d; };
const QUESTION = Object.fromEntries(ORDER_WORDS.map((w) => [w.word, w.question]));

// A timed Night Shift game on Day 3, its first message on the desk.
function day3(opts = {}) {
  const g = createGame({ data: never(), judge: true, timed: true, seed: 5, ...opts });
  g.dispatch({ type: 'JUDGE_JUMP_DAY', day: 3, mode: 'night' });
  g.dispatch({ type: 'INPUT', t: 0 });
  return g;
}
// Writes the message on the desk, then goes on to the next (waiting for it to be handed in).
function finish(g, log = []) {
  for (const l of g.state.message.letters) log.push(...g.dispatch({ type: 'LETTER', letter: l, t: 0 }));
  log.push(...g.dispatch({ type: 'NEXT_MESSAGE' }));
  for (let i = 0; i < 2000 && g.state.screen === 'waiting' && g.state.done < g.state.messages.length; i++) log.push(...g.dispatch({ type: 'TICK', ms: 1000 }));
  return log;
}
const ticks = (g, ms, step = 200) => { const out = []; for (let t = 0; t < ms; t += step) out.push(...g.dispatch({ type: 'TICK', ms: step })); return out; };
const types = (ev) => ev.map((e) => e.type);
// The six messages done, and the sign came.
function atSign(g = day3()) {
  const log = [];
  for (let i = 0; i < 6; i++) finish(g, log);
  log.push(...ticks(g, SIGN_DELAY_MS + 400));
  return { g, log };
}
// Collects the four words, picks one and says yes: the question is on the desk.
function toTyping(g, word) {
  g.dispatch({ type: 'ORDER_PILE_OPEN' });
  for (const w of ['THE', 'TOMORROW', 'HOME', 'FEEL', 'LOVE']) g.dispatch({ type: 'ORDER_WORD', word: w });
  g.dispatch({ type: 'ORDER_PICK', word });
  return g.dispatch({ type: 'ORDER_CONFIRM' });
}
const typeQuestion = (g) => { const log = []; for (const l of g.state.message.letters) log.push(...g.dispatch({ type: 'LETTER', letter: l, t: 5 })); return log; };

test('order: the sign comes only once the order and every other message are done, 3 s later, once [R18.2, R9.1a]', () => {
  const g = day3();
  const order = g.state.messages.findIndex((m) => m.order);
  assert.equal(order, 3);
  assert.equal(g.state.messages.length, 6);
  assert.equal(g.state.messageCount, 6);
  for (let i = 0; i < 6; i++) {
    assert.equal(g.state.order?.phase === 'open', false, `no open order at message ${i}`);
    finish(g);
    if (i === order) assert.equal(g.state.order.phase, 'given');
  }
  assert.equal(g.state.done, 6);
  assert.equal(g.state.screen, 'waiting');
  const minutes = g.state.clock.minutes;
  let ev = ticks(g, SIGN_DELAY_MS - 400);
  assert.ok(!ev.some((e) => e.type === 'ORDER_SIGN'));
  assert.equal(g.state.clock.minutes, minutes, 'no run to dawn: the clock is held');
  ev = ticks(g, 600);
  assert.equal(ev.filter((e) => e.type === 'ORDER_SIGN').length, 1);
  assert.equal(ev.find((e) => e.type === 'ORDER_SIGN').advert, ADVERT);
  assert.equal(ev.find((e) => e.type === 'ORDER_SIGN').thought, ORDER_THOUGHTS.sign);
  // The thought as the forms catch the light says where to look, never which word [R18.3, R20.2a].
  for (const w of ['TOMORROW', 'HOME', 'FEEL', 'LOVE']) assert.ok(!ORDER_THOUGHTS.forms.toUpperCase().includes(w), w);
  assert.equal(g.state.screen, 'order');
  assert.equal(g.state.order.step, 'sign');
  ev = ticks(g, 60000);
  assert.ok(!ev.some((e) => e.type === 'ORDER_SIGN' || e.type === 'DAWN' || e.type === 'LIFE_LOST'), 'once; no dawn, no drain while open');
  assert.equal(g.state.clock.minutes, minutes);
  assert.ok(!ev.some((e) => e.type.startsWith('ORDER_') && e.type !== 'ORDER_TICK'), 'nothing comes with time alone: no thought, no hint [R20.2a]');
});

test('order: each finished form goes on the pile, in Night Shift, and the day starts with none [R18.1a]', () => {
  const g = day3();
  const log = [];
  for (let i = 0; i < 6; i++) finish(g, log);
  const piled = log.filter((e) => e.type === 'PILE_ADD');
  assert.equal(piled.length, 6);
  assert.deepEqual(piled.map((e) => e.text), g.state.messages.map((m) => m.text));
  const day = createGame({ data: never(), judge: true, timed: true, seed: 5 });
  day.dispatch({ type: 'JUDGE_JUMP_DAY', day: 1, mode: 'day' });
  const l2 = []; finish(day, l2);
  assert.ok(!l2.some((e) => e.type === 'PILE_ADD'), 'no pile by day');
});

test('order: the pile takes no clicks before the sign; the words and the list come in order [R18.4]', () => {
  const g = day3();
  assert.deepEqual(g.dispatch({ type: 'ORDER_PILE_OPEN' }), []);
  const { log } = atSign(g);
  assert.ok(log.some((e) => e.type === 'ORDER_SIGN'));
  let ev = g.dispatch({ type: 'ORDER_PILE_OPEN' });
  assert.deepEqual(types(ev), ['ORDER_PILE']);
  assert.equal(g.state.order.step, 'pile');
  // Another word does nothing; a key word is found once.
  ev = g.dispatch({ type: 'ORDER_WORD', word: 'STOP' });
  assert.equal(ev[0].key, false);
  assert.deepEqual(g.state.order.found, []);
  g.dispatch({ type: 'ORDER_WORD', word: 'HOME' });
  g.dispatch({ type: 'ORDER_WORD', word: 'HOME' });
  assert.deepEqual(g.state.order.found, ['HOME']);
  assert.deepEqual(g.dispatch({ type: 'ORDER_PICK', word: 'HOME' }), [], 'no list yet');
  g.dispatch({ type: 'ORDER_WORD', word: 'FEEL' });
  g.dispatch({ type: 'ORDER_WORD', word: 'TOMORROW' });
  assert.equal(g.state.order.step, 'pile');
  ev = g.dispatch({ type: 'ORDER_WORD', word: 'LOVE' });
  assert.deepEqual(types(ev), ['ORDER_WORD', 'ORDER_LIST']);
  assert.deepEqual(ev[1].rows.map((r) => r.word).sort(), ['FEEL', 'HOME', 'LOVE', 'TOMORROW']);
  assert.equal(g.state.order.step, 'list');
  // Put them back, and open again: straight to the list.
  g.dispatch({ type: 'ORDER_PILE_CLOSE' });
  assert.equal(g.state.order.step, 'sign');
  ev = g.dispatch({ type: 'ORDER_PILE_OPEN' });
  assert.equal(ev[0].step, 'list');
  // "No" goes back with nothing marked, and the same list.
  const rows = g.state.order.rows;
  ev = g.dispatch({ type: 'ORDER_PICK', word: 'FEEL' });
  assert.equal(ev[0].question, 'WHAT DO YOU FEEL');
  g.dispatch({ type: 'ORDER_BACK' });
  assert.equal(g.state.order.step, 'list');
  assert.deepEqual(g.state.order.rows, rows);
  assert.equal(g.state.order.pick, null);
});

test('order: "Yes" puts the question on the desk; a wrong letter costs a life; the last letter asks it [R18.4a, R5]', () => {
  const { g } = atSign();
  const lives = g.state.lives;
  const ev = toTyping(g, 'HOME');
  assert.ok(types(ev).includes('ORDER_TYPING'));
  assert.equal(g.state.screen, 'playing');
  const m = g.state.message;
  assert.equal(m.text, 'WHERE IS YOUR HOME');
  assert.equal(m.extra, true);
  assert.equal(m.question, true);
  assert.equal(m.role, 'send');
  const wrong = g.dispatch({ type: 'LETTER', letter: 'Q', t: 10 });
  assert.ok(wrong.some((e) => e.type === 'LIFE_LOST'));
  assert.equal(g.state.lives, lives - 1);
  assert.ok(!ticks(g, 30000).some((e) => e.type === 'LIFE_LOST' || e.type === 'DAWN'), 'the clock, idling and the drain are held');
  const asked = typeQuestion(g);
  assert.equal(asked.filter((e) => e.type === 'ORDER_ASKED').length, 1);
  assert.equal(g.state.screen, 'order');
  assert.equal(g.state.order.phase, 'lost');
  assert.deepEqual(g.state.dayStats.messages, 6, 'not in the stats');
  assert.equal(g.state.done, 6, 'not one of the day\'s messages');
});

test('order: a wrong question: its answer, then the two lines, then the notice; "Restart this day" restarts Day 3 [R18.5, R18.7]', () => {
  const { g } = atSign();
  toTyping(g, 'TOMORROW');
  const ev = typeQuestion(g);
  const a = ev.find((e) => e.type === 'ORDER_ANSWER');
  assert.equal(a.text, 'NOT KNOWN');
  assert.deepEqual(a.lines, LOST_LINES);
  assert.equal(LOST_TEXT, 'I TAKE YOU WITH ME STOP YOU ARE MINE NOW');
  assert.ok(!LOST_TEXT.endsWith('STOP'));
  assert.equal(g.state.screen, 'order');
  const done = g.dispatch({ type: 'ORDER_LOST_DONE' });
  assert.ok(done.some((e) => e.type === 'ORDER_LOST'));
  assert.equal(g.state.screen, 'orderLost');
  g.dispatch({ type: 'RESTART_DAY' });
  assert.equal(g.state.screen, 'dayIntro');
  assert.equal(g.state.day, 3);
  assert.equal(g.state.msgIndex, 0);
  assert.equal(g.state.order, null, 'Day 3 again from its first message');
});

test('order: each wrong question has its own answer [R18.5]', () => {
  for (const [w, text] of [['TOMORROW', 'NOT KNOWN'], ['HOME', 'THE LINE'], ['FEEL', 'ANGRY STOP CURIOUS']]) {
    const { g } = atSign();
    toTyping(g, w);
    assert.equal(typeQuestion(g).find((e) => e.type === 'ORDER_ANSWER').text, text, w);
  }
});

test('order: "Ask again" is for judges only [R18.7]', () => {
  // A player's run: Day 1 to 3 played, the sign, a wrong question, the notice.
  const g = createGame({ data: never(), timed: true, seed: 11 });
  g.dispatch({ type: 'PICK_MODE', mode: 'night' });
  for (let day = 1; day <= 3; day++) {
    g.dispatch({ type: 'CONTINUE' });
    g.dispatch({ type: 'INPUT', t: 0 });
    for (let i = 0, n = g.state.messages.length; i < n; i++) finish(g);
    if (day < 3) { ticks(g, 60000); assert.equal(g.state.screen, 'dayStats'); g.dispatch({ type: 'NEXT_DAY' }); }
  }
  ticks(g, SIGN_DELAY_MS + 400);
  assert.equal(g.state.screen, 'order');
  toTyping(g, 'FEEL');
  typeQuestion(g);
  g.dispatch({ type: 'ORDER_LOST_DONE' });
  assert.equal(g.state.screen, 'orderLost');
  assert.deepEqual(g.dispatch({ type: 'ORDER_RETRY' }), [], 'no button, and no event, for a player');
  assert.equal(g.state.screen, 'orderLost');
});

test('order: in Judge mode "Ask again" returns to the list with the lives of the sign and nothing marked [R18.7, R18.9]', () => {
  const { g } = atSign();
  const atTheSign = g.state.lives;
  toTyping(g, 'HOME');
  g.dispatch({ type: 'LETTER', letter: 'Q', t: 10 }); // a life lost on the way
  typeQuestion(g);
  g.dispatch({ type: 'ORDER_LOST_DONE' });
  const rows = g.state.order.rows;
  const ev = g.dispatch({ type: 'ORDER_RETRY' });
  assert.ok(types(ev).includes('ORDER_RETRIED'));
  assert.equal(g.state.screen, 'order');
  assert.deepEqual([g.state.order.phase, g.state.order.step], ['open', 'list']);
  assert.equal(g.state.lives, atTheSign);
  assert.deepEqual(g.state.order.rows, rows);
  assert.deepEqual(g.state.order.found.sort(), ['FEEL', 'HOME', 'LOVE', 'TOMORROW']);
  assert.ok(!g.state.messages.some((m) => m.question));
  // And a second, right try goes on to the failed answers.
  toTyping(g, 'LOVE');
  assert.ok(typeQuestion(g).some((e) => e.type === 'ORDER_KEPT'));
});

test('order: lives gone while typing is the usual game over; "Restart this day" restarts Day 3, "Ask again" only for judges [R18.4a, R5.6a]', () => {
  const { g } = atSign();
  toTyping(g, 'HOME');
  for (let i = 0; i < 40 && g.state.screen === 'playing'; i++) g.dispatch({ type: 'LETTER', letter: 'Q', t: 10 + i * 5000 });
  assert.equal(g.state.screen, 'gameOver');
  g.dispatch({ type: 'ORDER_RETRY' });
  assert.equal(g.state.screen, 'order', 'a judge may ask again');
  assert.equal(g.state.order.step, 'list');
  const h = atSign().g;
  toTyping(h, 'HOME');
  for (let i = 0; i < 40 && h.state.screen === 'playing'; i++) h.dispatch({ type: 'LETTER', letter: 'Q', t: 10 + i * 5000 });
  h.dispatch({ type: 'RESTART_DAY' });
  assert.deepEqual([h.state.screen, h.state.day, h.state.msgIndex], ['dayIntro', 3, 0]);
});

test('order: LOVE keeps it: the failed answers, the needle back to full, then Vane\'s last telegram ignores wrong letters and is not in the stats; then the dawn [R18.6]', () => {
  const { g } = atSign();
  toTyping(g, 'LOVE');
  const before = g.state.dayStats;
  const ev = typeQuestion(g);
  const kept = ev.find((e) => e.type === 'ORDER_KEPT');
  assert.equal(kept.question, 'WHO IS YOUR LOVED ONE');
  assert.deepEqual(kept.attempts.map((a) => a.text), [VANE_GOODNIGHT.text, WIFE_QUESTION.text, 'ARRIVE TOMORROW STOP ALL MY LOVE']);
  assert.equal(kept.thought, ORDER_THOUGHTS.kept);
  assert.equal(kept.relief, ORDER_THOUGHTS.free);
  assert.equal(g.state.order.phase, 'failing');
  // It is over: the needle swings back to full before Vane's last telegram.
  g.dispatch({ type: 'LETTER', letter: '?', t: 0 }); // nothing to type now: no effect
  const relief = g.dispatch({ type: 'ORDER_RELIEF' });
  assert.ok(relief.some((e) => e.type === 'LIVES_SET' && e.lives === e.max));
  assert.ok(relief.some((e) => e.type === 'ORDER_RELIEF'));
  assert.equal(g.state.lives, g.state.maxLives);
  const last = g.dispatch({ type: 'ORDER_STOPPED' });
  assert.ok(last.some((e) => e.type === 'ORDER_LAST'));
  assert.equal(g.state.screen, 'playing');
  const m = g.state.message;
  assert.equal(m.text, LAST_TELEGRAM.text);
  assert.equal(m.to, 'Mrs M. Vane');
  assert.equal(m.hand, 'vane');
  assert.equal(m.extra, true);
  assert.ok(!m.question);
  const lives = g.state.lives;
  // A wrong letter on Vane's goodbye is simply not taken: no mark, no fault, no life [R18.6].
  const wrong = g.dispatch({ type: 'LETTER', letter: 'Q', t: 10 });
  assert.deepEqual(wrong.map((e) => e.type), ['LETTER_IGNORED']);
  assert.equal(g.state.pos, 0);
  for (const l of m.letters) g.dispatch({ type: 'LETTER', letter: l, t: 20 });
  assert.equal(g.state.lives, lives);
  assert.deepEqual(g.state.dayStats, before, 'not in the stats');
  assert.equal(g.state.order.phase, 'done');
  g.dispatch({ type: 'NEXT_MESSAGE' });
  assert.ok(ticks(g, 30000).some((e) => e.type === 'DAWN'), 'the clock runs on to the dawn');
  assert.equal(g.state.screen, 'dayStats');
});

test('order: at most once a run, Day 3 only, never in Day Shift [R18.8]', () => {
  for (const day of [1, 2]) {
    const g = createGame({ data: never(), judge: true, timed: true, seed: 3 });
    g.dispatch({ type: 'JUDGE_JUMP_DAY', day, mode: 'night' });
    assert.ok(!g.state.messages.some((m) => m.order), `no order on Day ${day}`);
    assert.equal(g.state.messages.length, 5);
  }
  for (const day of [1, 2, 3]) {
    const g = createGame({ data: never(), judge: true, timed: true, seed: 3 });
    g.dispatch({ type: 'JUDGE_JUMP_DAY', day, mode: 'day' });
    assert.ok(!g.state.messages.some((m) => m.order || m.story), `no order by day, Day ${day}`);
    assert.equal(g.state.messages.length, 5);
  }
  const g = createGame({ data: never(), judge: true, timed: true, seed: 3 });
  g.dispatch({ type: 'JUDGE_ORDER', step: 'ask', word: 'LOVE' });
  typeQuestion(g);
  g.dispatch({ type: 'ORDER_STOPPED' });
  assert.deepEqual(g.dispatch({ type: 'JUDGE_ORDER', step: 'sign' }), [], 'kept: no second sign');
});

test('order: Judge "Night 3: the last puzzle" starts Day 3 on its first message, nothing skipped; Skip counts a message as done and piles its form [R18.9, R13.3c]', () => {
  const g = createGame({ data: never(), judge: true, timed: true, seed: 4 });
  const ev = g.dispatch({ type: 'JUDGE_ORDER', step: 'receive' });
  assert.equal(g.state.screen, 'playing');
  assert.equal(g.state.day, 3);
  assert.equal(g.state.msgIndex, 0);
  assert.equal(g.state.done, 0);
  assert.equal(ev.filter((e) => e.type === 'PILE_ADD').length, 0, 'nothing on the pile the judge did not meet');
  // Skip three messages: the three forms are done and on the pile, and the order is on the desk.
  const skip = (log = []) => {
    if (g.state.screen === 'waiting') log.push(...g.dispatch({ type: 'JUDGE_SKIP' })); // brings the next form in
    log.push(...g.dispatch({ type: 'JUDGE_SKIP' }));
    return log;
  };
  const log = [];
  for (let i = 0; i < 3; i++) skip(log);
  if (g.state.screen === 'waiting') log.push(...g.dispatch({ type: 'JUDGE_SKIP' }));
  assert.equal(g.state.done, 3);
  assert.equal(log.filter((e) => e.type === 'PILE_ADD').length, 3);
  assert.equal(g.state.message.order, true);
  assert.equal(g.state.message.hand, 'vane');
  // Skip all six: the sign comes, as if they were typed.
  for (let i = 0; i < 3; i++) skip();
  assert.equal(g.state.done, 6);
  const sign = ticks(g, SIGN_DELAY_MS + 400);
  assert.ok(sign.some((e) => e.type === 'ORDER_SIGN'));
  assert.equal(g.state.carried.length, 6);
});

test('order: Judge "sign", "list" and "ask" go straight there, with all six forms on the pile [R18.9]', () => {
  const sign = createGame({ data: never(), judge: true, timed: true, seed: 4 });
  const ev = sign.dispatch({ type: 'JUDGE_ORDER', step: 'sign' });
  assert.equal(ev.filter((e) => e.type === 'PILE_ADD').length, 6);
  assert.equal(sign.state.screen, 'order');
  assert.equal(sign.state.order.step, 'sign');
  const list = createGame({ data: never(), judge: true, timed: true, seed: 4 });
  list.dispatch({ type: 'JUDGE_ORDER', step: 'list' });
  assert.equal(list.state.order.step, 'list');
  assert.equal(list.state.order.found.length, 4);
  for (const w of Object.keys(QUESTION)) {
    const g = createGame({ data: never(), judge: true, timed: true, seed: 4 });
    g.dispatch({ type: 'JUDGE_ORDER', step: 'ask', word: w });
    assert.equal(g.state.screen, 'playing');
    assert.equal(g.state.message.text, QUESTION[w]);
  }
});

test('order: the Judge\'s Skip on the question asks it, and on Vane\'s last telegram sends it, and the dawn comes [R18.6, R13]', () => {
  const g = createGame({ data: never(), judge: true, timed: true, seed: 9 });
  g.dispatch({ type: 'JUDGE_ORDER', step: 'ask', word: 'LOVE' });
  g.dispatch({ type: 'JUDGE_SKIP' });
  assert.equal(g.state.order.phase, 'failing');
  g.dispatch({ type: 'ORDER_STOPPED' });
  assert.equal(g.state.message.extra, true);
  g.dispatch({ type: 'JUDGE_SKIP' });
  assert.equal(g.state.order.phase, 'done');
  g.dispatch({ type: 'NEXT_MESSAGE' });
  assert.ok(ticks(g, 30000).some((e) => e.type === 'DAWN'));
});

test('order: switching to Day Shift drops the order and the night runs on [R18.8, design 13]', () => {
  for (const at of ['open', 'typing', 'last']) {
    const g = createGame({ data: never(), judge: true, timed: true, seed: 9 });
    g.dispatch({ type: 'JUDGE_ORDER', step: at === 'open' ? 'sign' : 'ask', word: 'LOVE' });
    if (at === 'last') { typeQuestion(g); g.dispatch({ type: 'ORDER_STOPPED' }); }
    g.dispatch({ type: 'JUDGE_SET_MODE', mode: 'day' });
    assert.equal(g.state.order, null, at);
    assert.notEqual(g.state.screen, 'order', at);
    assert.ok(!g.state.messages.some((m) => m.extra), at);
    assert.ok(ticks(g, 30000).some((e) => e.type === 'DAWN'), `${at}: the clock runs again`);
  }
});

test('order: a restarted day is never heard twice [R18.4, R5.6a]', () => {
  const g = day3();
  finish(g);
  finish(g);
  const before = g.state.carried.length;
  assert.ok(before >= 2);
  g.dispatch({ type: 'JUDGE_FORCE_GAMEOVER' });
  g.dispatch({ type: 'RESTART_DAY' });
  assert.equal(g.state.carried.length, before - 2, 'the day starts again from what the nights before it carried');
  g.dispatch({ type: 'INPUT', t: 0 });
  for (let i = 0; i < 6; i++) finish(g);
  const ids = g.state.carried;
  assert.equal(new Set(ids).size, ids.length, 'no telegram heard twice');
  g.dispatch({ type: 'JUDGE_JUMP_DAY', day: 2, mode: 'night' });
  assert.equal(g.state.carried.length, 0, 'jumped to, Day 1 was never played');
});

test('order: the question is the picked one, as a message to send [R18.4a]', () => {
  for (const w of ORDER_WORDS) {
    const m = questionMessage(w.word);
    assert.equal(m.text, w.question);
    assert.equal(m.role, 'send');
    assert.ok(m.extra && m.question);
    assert.ok(!/\bADA\b/.test(m.text));
  }
  assert.equal(questionMessage('NOPE'), undefined);
});

test('order: the list rows are the four questions, in the seeded order [R18.4b]', () => {
  assert.deepEqual(listRows(7), listRows(7));
  assert.equal(new Set(Array.from({ length: 40 }, (_, i) => listRows(i + 1)[3].word)).size > 1, true, 'the right row is not always last');
  assert.ok(pressure(0) > 0 && pressure(1e9) === 1);
  assert.equal(attemptsFor({}).length, 2);
  const o = createOrder({ seed: 3 });
  assert.deepEqual(o.state.rows, listRows(3));
});
