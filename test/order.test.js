import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../src/core/game.js';
import { defaultData } from '../src/core/settings.js';
import {
  createOrder, answerFor, isAboutLove, hasAda, pressure, attemptsFor, thoughtFor,
  ORDER_THOUGHTS, LOVE_WORDS, LAST_TELEGRAM, ADVERT, SIGN_DELAY_MS, SEND_HINT_MS,
  FIRST_HINT_MS, LETTER_HINT_MS, LETTER_HINT_EVERY_MS, VANE_GOODNIGHT, WIFE_QUESTION, isWordGap,
} from '../src/director/order.js';
import { createHand } from '../src/core/hand.js';
import { MORSE } from '../src/core/morse.js';

// The order on Day 3, the end of the story [T44, R18, design 19].

const never = () => { const d = defaultData(); d.settings.tutorial = 'never'; return d; };
const HEARD = {
  lastSent: 'I AM STILL HERE',
  telegrams: [
    { id: 'd1-15', text: 'SAFE HOME', from: 'Samuel' },
    { id: 'x-wheat', text: 'WHEAT AT FORTY SHILLINGS', from: 'Corn Exchange' },
    { id: 'x-tide', text: 'HIGH TIDE AT FOUR', from: 'Harbour Office' },
  ],
};

// A timed Night Shift game on Day 3, its first message on the desk.
function day3() {
  const g = createGame({ data: never(), judge: true, timed: true, seed: 5 });
  g.dispatch({ type: 'JUDGE_JUMP_DAY', day: 3, mode: 'night' });
  g.dispatch({ type: 'INPUT', t: 0 });
  return g;
}
// Writes the message on the desk, then goes on to the next (waiting for it to be handed in).
function finish(g) {
  for (const l of g.state.message.letters) g.dispatch({ type: 'LETTER', letter: l, t: 0 });
  g.dispatch({ type: 'NEXT_MESSAGE' });
  for (let i = 0; i < 2000 && g.state.screen === 'waiting' && g.state.done < 5; i++) g.dispatch({ type: 'TICK', ms: 1000 });
}
const ticks = (g, ms, step = 200) => { const out = []; for (let t = 0; t < ms; t += step) out.push(...g.dispatch({ type: 'TICK', ms: step })); return out; };
const ask = (g, q) => { for (const c of q.replace(/ /g, '')) g.dispatch({ type: 'LETTER', letter: c }); return [...ticks(g, 400), ...g.dispatch({ type: 'ORDER_SEND' })]; };

test('order: isAboutLove takes the words of love, whole, and not GLOVE or CLOVER [R18.4]', () => {
  for (const w of LOVE_WORDS) assert.ok(isAboutLove(`WHO IS YOUR ${w}`), w);
  assert.ok(isAboutLove('WHO DO YOU LOVE'));
  assert.ok(isAboutLove('WHAT IS LOVE'));
  assert.ok(isAboutLove('WHODOYOULOVE'), 'run together, as typed with no spaces');
  for (const q of ['WHERE IS MY GLOVE', 'FOUR LEAF CLOVER', 'A PLOVER ON THE MARSH', 'WHATISAGLOVE', 'WHO ARE YOU']) assert.ok(!isAboutLove(q), q);
});

test('order: a question with ADA never counts, even with LOVE in it, and gets WHO IS ADA [R18.4a]', () => {
  assert.ok(hasAda('DOES ADA LOVE ME'));
  assert.ok(!isAboutLove('DOES ADA LOVE ME'));
  assert.deepEqual(answerFor('WHO IS ADA', HEARD), { kind: 'ada', text: 'WHO IS ADA' });
  assert.equal(answerFor('DO YOU LOVE ADA', HEARD).kind, 'ada');
  assert.equal(answerFor('DOYOULOVEADA', HEARD).kind, 'ada');
  assert.ok(!hasAda('WHAT IS CANADA'), 'not inside another word');
  assert.ok(!hasAda('ISADAY'), 'not across two words run together');
});

test('order: answerFor row by row [R18.4, design 19]', () => {
  const kind = (q) => answerFor(q, HEARD);
  assert.deepEqual(kind('WHAT AM I THINKING'), { kind: 'think', text: 'I AM STILL HERE' });
  assert.deepEqual(kind('WHAT DO I THINK'), { kind: 'think', text: 'I AM STILL HERE' });
  assert.deepEqual(kind('WHAT IS YOUR NAME'), { kind: 'name', text: 'STATION 7' });
  assert.deepEqual(kind('WHO ARE YOU'), { kind: 'name', text: 'STATION 7' });
  assert.deepEqual(kind('WHERE ARE YOU'), { kind: 'where', text: 'MILE NINE' });
  assert.deepEqual(kind('WHAT DO YOU WANT'), { kind: 'want', text: 'THE HAND THAT WROTE THE WALTZ' });
  assert.deepEqual(kind('WHO DO YOU WRITE TO'), { kind: 'write', text: 'MRS M VANE' });
  assert.deepEqual(kind('WHO DO YOU SEND TO'), { kind: 'write', text: 'MRS M VANE' });
  assert.deepEqual(kind('WHAT IS THE PRICE OF WHEAT'), { kind: 'shared', text: 'WHEAT AT FORTY SHILLINGS' });
  assert.deepEqual(kind('IS P EQUAL TO NP'), { kind: 'unknown', text: 'NOT KNOWN' });
  assert.deepEqual(kind('WHAT IS THE'), { kind: 'unknown', text: 'NOT KNOWN' }, 'small words are never shared');
  assert.deepEqual(kind('IS IT SAFE'), { kind: 'unknown', text: 'NOT KNOWN' }, 'never a telegram of love');
  assert.equal(kind('WHO DO YOU LOVE').kind, 'love');
  assert.equal(kind('WHO DO YOU LOVE').text, null, 'love has no answer');
});

test('order: no answer is ever about love or holds ADA, for many questions [R18.4]', () => {
  const words = ['WHO', 'WHAT', 'THINK', 'NAME', 'WHERE', 'WANT', 'WRITE', 'TO', 'HOME', 'SAFE', 'TIDE', 'WHEAT', 'NIGHT', 'IS', 'YOU', 'GLOVE'];
  const heard = { lastSent: 'GOODNIGHT DEAREST STOP E', telegrams: [...HEARD.telegrams, { id: 's-love', text: 'LOVE TO ALL AT HOME' }] };
  for (let i = 0; i < 2000; i++) {
    const q = Array.from({ length: 1 + (i % 4) }, (_, k) => words[(i * 7 + k * 13) % words.length]).join(' ');
    const a = answerFor(q, heard);
    if (a.kind === 'love') continue;
    assert.ok(!isAboutLove(a.text) && !hasAda(a.text) && !/LOVE|DEAREST/.test(a.text), `${q} -> ${a.text}`);
  }
});

test('order: each kind of answer brings its thought once [R18.4]', () => {
  const o = createOrder();
  o.given();
  o.open();
  const first = o.askNow('IS P EQUAL TO NP', HEARD);
  assert.equal(first[0].thought, ORDER_THOUGHTS.unknown);
  assert.equal(o.askNow('WHAT IS THE MEANING OF LIFE', HEARD)[0].thought, null);
  assert.equal(o.askNow('WHO DO YOU WRITE TO', HEARD)[0].thought, ORDER_THOUGHTS.write);
  assert.equal(o.askNow('WHERE ARE YOU', HEARD)[0].thought, null, 'MILE NINE needs no thought: the tape said so');
  assert.equal(thoughtFor('ada'), 'No. Not Ada. Not on the wire.');
});

test('order: the pressure never falls while open, and holds at its height [design 19]', () => {
  let last = -1;
  for (let ms = 0, n = 0; ms <= 600000; ms += 5000, n += ms % 30000 === 0 ? 1 : 0) {
    const p = pressure(ms, n);
    assert.ok(p >= last && p <= 1, `${ms} ${n}`);
    last = p;
  }
  assert.equal(pressure(60000, 0), pressure(600000, 0), 'it holds after the first minute');
  assert.ok(pressure(10000, 2) > pressure(10000, 1), 'each answer presses harder');
});

test('order: the thought at 20 s comes once; the letter at 90 s or the 4th answer, then every 60 s [R18.3]', () => {
  const o = createOrder();
  o.given();
  o.open();
  const hints = (ms) => { const out = []; for (let t = 0; t < ms; t += 1000) out.push(...o.tick(1000)); return out.filter((e) => e.type === 'hint').map((e) => e.kind); };
  assert.deepEqual(hints(FIRST_HINT_MS - 1000), []);
  assert.deepEqual(hints(2000), ['never']);
  assert.deepEqual(hints(LETTER_HINT_MS - FIRST_HINT_MS - 2000), [], 'nothing more until 90 s');
  assert.deepEqual(hints(2000), ['letter']);
  assert.deepEqual(hints(LETTER_HINT_EVERY_MS - 3000), []);
  assert.deepEqual(hints(3000), ['letter'], 'again a minute later');
  // The 4th answer brings it sooner.
  const q = createOrder();
  q.given();
  q.open();
  const kinds = [];
  for (const question of ['A B', 'C D', 'E F', 'G H']) kinds.push(...q.askNow(question, HEARD).filter((e) => e.type === 'hint').map((e) => e.kind));
  assert.deepEqual(kinds, ['letter']);
});

test('order: the failed answer gives back Vane\'s goodnight, Mrs Vane\'s question and a love telegram of the run [R18.6]', () => {
  const a = attemptsFor(HEARD);
  assert.deepEqual(a.map((x) => x.text), [VANE_GOODNIGHT.text, WIFE_QUESTION.text, 'SAFE HOME']);
  assert.deepEqual(a.map((x) => x.hand), ['vane', null, null], 'each in its sender\'s ink');
  assert.deepEqual(a.map((x) => x.from), ['E. Vane', 'M. Vane', 'Samuel'], 'each signature, to be struck');
  for (let i = 1; i < a.length; i++) assert.ok(a[i].speed < a[i - 1].speed, 'slower each time');
  for (const x of a) assert.ok(x.cut < x.text.replace(/ /g, '').length, 'each breaks off');
  assert.equal(attemptsFor({ telegrams: [] }).length, 2, 'no love telegram in the run: only the Vanes\'');
});

test('order: the sign comes only once the order and every other message are done, 3 s later, once [R18.2, R18.5]', () => {
  const g = day3();
  const order = g.state.messages.findIndex((m) => m.order);
  assert.equal(order, 2);
  // Asking before the sign does nothing.
  for (let i = 0; i < 5; i++) {
    assert.equal(g.state.order?.phase === 'open', false, `no open order at message ${i}`);
    finish(g);
    if (i === order) assert.equal(g.state.order.phase, 'given');
  }
  assert.equal(g.state.done, 5);
  assert.equal(g.state.screen, 'waiting');
  const minutes = g.state.clock.minutes;
  let ev = ticks(g, SIGN_DELAY_MS - 400);
  assert.ok(!ev.some((e) => e.type === 'ORDER_SIGN'));
  assert.equal(g.state.clock.minutes, minutes, 'no run to dawn: the clock is held');
  ev = ticks(g, 600);
  assert.equal(ev.filter((e) => e.type === 'ORDER_SIGN').length, 1);
  assert.equal(ev.find((e) => e.type === 'ORDER_SIGN').advert, ADVERT);
  assert.equal(ev.find((e) => e.type === 'ORDER_SIGN').thought, ORDER_THOUGHTS.sign);
  assert.equal(g.state.screen, 'order');
  ev = ticks(g, 60000);
  assert.ok(!ev.some((e) => e.type === 'ORDER_SIGN' || e.type === 'DAWN' || e.type === 'LIFE_LOST'), 'once; no dawn, no drain while open');
  assert.equal(g.state.clock.minutes, minutes);
});

test('order: questions are answered in the open order; love keeps it, at any time; nothing costs a life [R18.3, R18.4]', () => {
  const g = createGame({ data: never(), judge: true, timed: true, seed: 9 });
  g.dispatch({ type: 'JUDGE_ORDER', step: 'sign' });
  assert.equal(g.state.screen, 'order');
  const lives = g.state.lives;
  let ev = ask(g, 'WHERE ARE YOU');
  const a = ev.find((e) => e.type === 'ORDER_ANSWER');
  assert.equal(a.text, 'MILE NINE');
  assert.equal(a.question, 'WHEREAREYOU');
  ev = ask(g, 'WHO IS ADA');
  assert.equal(ev.find((e) => e.type === 'ORDER_ANSWER').text, 'WHO IS ADA');
  assert.equal(g.state.order.phase, 'open', 'Ada never counts');
  ticks(g, 10 * 60000); // as long as the player likes
  // Backspace clears the line.
  g.dispatch({ type: 'LETTER', letter: 'X' });
  assert.equal(g.dispatch({ type: 'ORDER_CLEAR' })[0].type, 'ORDER_CLEARED');
  assert.equal(g.state.order.question, '');
  ev = ask(g, 'WHO DO YOU LOVE');
  const kept = ev.find((e) => e.type === 'ORDER_KEPT');
  assert.ok(kept, 'a question about love counts, however long it took');
  assert.equal(kept.thought, ORDER_THOUGHTS.kept);
  assert.equal(g.state.order.phase, 'failing');
  assert.equal(g.state.lives, lives);
});

test('order: kept, Vane\'s last telegram costs no life and is not in the stats; then the dawn [R18.6]', () => {
  const g = createGame({ data: never(), judge: true, timed: true, seed: 9 });
  g.dispatch({ type: 'JUDGE_ORDER', step: 'ask' });
  assert.equal(g.state.order.phase, 'failing');
  const before = g.state.dayStats;
  const ev = g.dispatch({ type: 'ORDER_STOPPED' });
  assert.ok(ev.some((e) => e.type === 'ORDER_LAST'));
  assert.equal(g.state.screen, 'playing');
  const m = g.state.message;
  assert.equal(m.text, LAST_TELEGRAM.text);
  assert.equal(m.to, 'Mrs M. Vane');
  assert.equal(m.hand, 'vane');
  assert.equal(m.extra, true);
  const lives = g.state.lives;
  const wrong = g.dispatch({ type: 'LETTER', letter: 'Q', t: 10 });
  assert.ok(wrong.some((e) => e.type === 'LETTER_WRONG' && e.free));
  assert.ok(!wrong.some((e) => e.type === 'LIFE_LOST'));
  for (const l of m.letters) g.dispatch({ type: 'LETTER', letter: l, t: 20 });
  assert.equal(g.state.lives, lives);
  assert.deepEqual(g.state.dayStats, before, 'not in the stats');
  assert.equal(g.state.done, 5, 'not one of the 5');
  assert.equal(g.state.order.phase, 'done');
  g.dispatch({ type: 'NEXT_MESSAGE' });
  const dawn = ticks(g, 20000);
  assert.ok(dawn.some((e) => e.type === 'DAWN'), 'the clock runs on to the dawn');
  assert.equal(g.state.screen, 'dayStats');
});

test('order: at most once a run, Day 3 only, never in Day Shift [R18.8]', () => {
  for (const day of [1, 2]) {
    const g = createGame({ data: never(), judge: true, timed: true, seed: 3 });
    g.dispatch({ type: 'JUDGE_JUMP_DAY', day, mode: 'night' });
    assert.ok(!g.state.messages.some((m) => m.order), `no order on Day ${day}`);
  }
  for (const day of [1, 2, 3]) {
    const g = createGame({ data: never(), judge: true, timed: true, seed: 3 });
    g.dispatch({ type: 'JUDGE_JUMP_DAY', day, mode: 'day' });
    assert.ok(!g.state.messages.some((m) => m.order || m.story), `no order by day, Day ${day}`);
  }
  const g = createGame({ data: never(), judge: true, timed: true, seed: 3 });
  g.dispatch({ type: 'JUDGE_ORDER', step: 'ask' });
  g.dispatch({ type: 'ORDER_STOPPED' });
  assert.deepEqual(g.dispatch({ type: 'JUDGE_ORDER', step: 'sign' }), [], 'kept: no second sign');
});

test('order: Judge "receive it" puts the order on the desk as Day 3\'s 3rd message [R18.9, R18.1]', () => {
  const g = createGame({ data: never(), judge: true, timed: true, seed: 4 });
  g.dispatch({ type: 'JUDGE_ORDER', step: 'receive' });
  assert.equal(g.state.screen, 'playing');
  assert.equal(g.state.message.order, true);
  assert.equal(g.state.message.hand, 'vane');
  assert.equal(g.state.message.role, 'receive');
  assert.equal(g.state.msgIndex, 2);
});

test('order: a question is asked only when sent, however long the pause; Space and Backspace part and clear it [R18.4]', () => {
  const o = createOrder();
  o.given();
  o.open();
  assert.deepEqual(o.send(HEARD), [], 'a blank line sends nothing');
  o.letter('E');
  // One letter and a long pause: still not asked (it used to be, after 2 s).
  for (let i = 0; i < 60; i++) assert.deepEqual(o.tick(1000, { heard: HEARD }).filter((e) => e.type === 'answer'), []);
  assert.equal(o.state.question, 'E');
  o.clear();
  for (const c of 'WHO') o.letter(c);
  assert.equal(o.space(), true);
  assert.equal(o.space(), false); // one space between words
  for (const c of 'ARE') o.letter(c);
  assert.equal(o.state.question, 'WHO ARE');
  assert.equal(o.clear(), true);
  assert.equal(o.state.question, '');
  assert.equal(o.space(), false); // nothing to part
});


test('order: a word never counts across a space unless it fits the words exactly [R18.4, R18.4a]', () => {
  for (const q of ['WHERE IS IT ALL OVER', 'IDEA REST', 'BIG LOVE IS', 'SHIP LOVE']) assert.equal(isAboutLove(q), q === 'BIG LOVE IS' || q === 'SHIP LOVE', q);
  assert.equal(answerFor('WHERE IS IT ALL OVER', HEARD).kind !== 'love', true);
  assert.ok(isAboutLove('LO VE'), 'a stray space inside a word still reads');
  assert.ok(isAboutLove('WHO DOYOULOVE'), 'run together inside one word');
  assert.ok(isAboutLove('WHODO YOULOVE'));
  assert.notEqual(answerFor('WHEN A MESSAGE COMES', HEARD).kind, 'name', 'NAME is not in WHEN A MESSAGE');
  assert.notEqual(answerFor('WHAT DO YOU WRITE WITH INK', HEARD).kind, 'think');
  assert.equal(answerFor('WHAT IS YOURNAME', HEARD).kind, 'name');
  assert.equal(answerFor('WHO ARE YOU', HEARD).kind, 'name');
  assert.equal(answerFor('WHOAREYOU', HEARD).kind, 'name');
  assert.notEqual(answerFor('I WRITE TOMORROW', HEARD).kind, 'write', 'WRITE TO is not in WRITE TOMORROW');
  assert.equal(answerFor('WHO DO YOU WRITETO', HEARD).kind, 'write');
  assert.ok(hasAda('WHO ISADA'));
  assert.ok(!hasAda('MADAM'));
  assert.ok(!hasAda('READ A BOOK'));
});

test('order: keyed with the hand\'s own gaps, a question has no spaces but at word gaps [R18.4]', () => {
  const hand = createHand();
  assert.ok(!isWordGap(hand.letterGap, hand.letterGap), 'a letter gap is not a word gap');
  assert.ok(!isWordGap(hand.letterGap * 1.5, hand.letterGap));
  assert.ok(isWordGap(hand.letterGap * 2, hand.letterGap));
  // Keying WHO IS ADA as the press reader would: each press, its release, then the letter after the
  // hand's letter gap; between words a longer pause, which main.js turns into a space.
  const g = createGame({ data: never(), judge: true, timed: true, seed: 9 });
  g.dispatch({ type: 'JUDGE_ORDER', step: 'sign' });
  const out = [];
  const key = (q) => {
    const words = q.split(' ');
    words.forEach((w, wi) => {
      if (wi > 0) { out.push(...ticks(g, hand.letterGap, 100)); g.dispatch({ type: 'ORDER_SPACE' }); }
      for (const c of w) {
        for (const sym of MORSE[c]) {
          g.dispatch({ type: 'INPUT' }); // down
          out.push(...ticks(g, sym === '.' ? hand.dot : hand.dash, 50));
          g.dispatch({ type: 'INPUT' }); // up
          out.push(...ticks(g, hand.unit, 50));
        }
        out.push(...ticks(g, hand.letterGap, 50));
        g.dispatch({ type: 'LETTER', letter: c });
      }
    });
  };
  key('WHO IS ADA');
  assert.ok(!out.some((e) => e.type === 'ORDER_ANSWER'), 'not asked before the last letter');
  assert.equal(g.state.order.question, 'WHO IS ADA');
  assert.ok(!ticks(g, 10000).some((e) => e.type === 'ORDER_ANSWER'), 'a pause never sends it');
  const ev = g.dispatch({ type: 'ORDER_SEND' });
  assert.equal(ev.find((e) => e.type === 'ORDER_ANSWER').kind, 'ada');
  assert.deepEqual(g.dispatch({ type: 'ORDER_SEND' }).filter((e) => e.type === 'ORDER_ANSWER'), [], 'sent once; the line is blank again');
  // A slow hand: the letter comes long after the release, and the question still waits for it.
  const slow = createHand({ dot: 260, dash: 800 });
  g.dispatch({ type: 'LETTER', letter: 'W' });
  g.dispatch({ type: 'INPUT' });
  ticks(g, 1500, 100); // a long dash, the key held
  g.dispatch({ type: 'INPUT' });
  const held = ticks(g, slow.letterGap, 100);
  assert.ok(!held.some((e) => e.type === 'ORDER_ANSWER'), 'held open while a letter is on its way');
});

test('order: the Judge\'s Skip on Vane\'s last telegram sends it, and the dawn comes [R18.6, R13]', () => {
  const g = createGame({ data: never(), judge: true, timed: true, seed: 9 });
  g.dispatch({ type: 'JUDGE_ORDER', step: 'ask' });
  g.dispatch({ type: 'ORDER_STOPPED' });
  assert.equal(g.state.message.extra, true);
  g.dispatch({ type: 'JUDGE_SKIP' });
  assert.equal(g.state.order.phase, 'done');
  g.dispatch({ type: 'NEXT_MESSAGE' });
  assert.ok(ticks(g, 20000).some((e) => e.type === 'DAWN'));
});

test('order: switching to Day Shift drops the order and the night runs on [R18.8, design 13]', () => {
  for (const at of ['open', 'last']) {
    const g = createGame({ data: never(), judge: true, timed: true, seed: 9 });
    g.dispatch({ type: 'JUDGE_ORDER', step: at === 'open' ? 'sign' : 'ask' });
    if (at === 'last') g.dispatch({ type: 'ORDER_STOPPED' });
    g.dispatch({ type: 'JUDGE_SET_MODE', mode: 'day' });
    assert.equal(g.state.order, null, at);
    assert.notEqual(g.state.screen, 'order', at);
    assert.ok(!g.state.messages.some((m) => m.extra), at);
    assert.ok(ticks(g, 20000).some((e) => e.type === 'DAWN'), `${at}: the clock runs again`);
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
  for (let i = 0; i < 5; i++) finish(g);
  const ids = g.state.carried;
  assert.equal(new Set(ids).size, ids.length, 'no telegram heard twice');
  // A Judge jump back to Day 2 forgets Day 3 and Day 2 as well.
  g.dispatch({ type: 'JUDGE_JUMP_DAY', day: 2, mode: 'night' });
  assert.equal(g.state.carried.length, 0, 'jumped to, Day 1 was never played');
});

test('order: a question left unsent brings, once, the thought that it must be sent [R18.4]', () => {
  const o = createOrder();
  o.given();
  o.open();
  const hints = (ms) => o.tick(ms, { heard: HEARD }).filter((e) => e.type === 'hint' && e.kind === 'send');
  assert.deepEqual(hints(SEND_HINT_MS * 2), [], 'not while the line is blank');
  for (const c of 'WHERE') o.letter(c);
  assert.deepEqual(hints(SEND_HINT_MS - 500), []);
  o.letter('S'); // still writing: the wait starts again
  assert.deepEqual(hints(SEND_HINT_MS - 500), []);
  const h = hints(600);
  assert.equal(h.length, 1);
  assert.equal(h[0].text, ORDER_THOUGHTS.send);
  o.letter('X');
  assert.deepEqual(hints(SEND_HINT_MS * 3), [], 'only once');
});
