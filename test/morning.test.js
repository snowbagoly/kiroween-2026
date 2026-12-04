// The mornings between the nights [T48, T49, design 16, design 21, R20.6 to R20.9, R20.12, R20.13].
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createMorning, cleanAnswer, wrongThought } from '../src/core/morning.js';
import { MORNINGS, ARC_SLIDES, VANE_NOTES, morningAfter } from '../src/story/arc.js';
import { tapeScene, TAPE_SLIDE_PIECES } from '../src/story/slides/tape.js';
import { dawnLetterScene } from '../src/story/slides/dawn-letter.js';
import { createGame, FAULT_GRACE_MS } from '../src/core/game.js';
import { HANDLING } from '../src/story/ambience.js';
import { defaultData } from '../src/core/settings.js';

const never = () => { const d = defaultData(); d.settings.tutorial = d.settings.tutorialReceive = 'never'; return d; };
// Morning 2's torn tape, its three pieces found: in the reeds by the lantern, on the broken pole's wire,
// under Vane's page under his boots [R20.10]. For the rules (look, take) and for the game (MORNING_LOOK, MORNING_TAKE).
const TAPE_PIECES = [['lantern', 'tape1'], ['broken', 'tape2'], ['bootspage', 'tape3']];
const gatherTape = (m) => { for (const [id, item] of TAPE_PIECES) { m.look(id); m.take(item); } return m; };
const gatherTapeIn = (g) => { for (const [id, item] of TAPE_PIECES) { g.dispatch({ type: 'MORNING_LOOK', id }); g.dispatch({ type: 'MORNING_TAKE', item }); } };

function playDay(g) {
  g.dispatch({ type: 'CONTINUE' });
  for (let i = 0, n = g.state.messages.length; i < n; i++) {
    const m = g.state.message;
    g.dispatch({ type: 'INPUT', t: i * 100000 });
    [...m.letters].forEach((l, j) => g.dispatch({ type: 'LETTER', letter: l, t: i * 100000 + (j + 1) * 1000 }));
    g.dispatch({ type: 'NEXT_MESSAGE' });
  }
}

// A Night Shift run with the story on, past the story offer, at the end of Day 1.
function afterNightOne({ mode = 'night', judge = false, data = never() } = {}) {
  const g = createGame({ data, story: true, judge, seed: 5 });
  g.dispatch({ type: 'PICK_MODE', mode });
  if (g.state.screen === 'storyOffer') g.dispatch({ type: 'STORY_CHOICE', choice: 'skip' });
  if (g.state.screen === 'tutorial') g.dispatch({ type: 'TUTORIAL_DONE' }); // Judge mode's first tutorial [R13.5]
  playDay(g);
  assert.equal(g.state.screen, 'dayStats');
  g.dispatch({ type: 'NEXT_DAY' });
  return g;
}

test('morning: the lock opens only with 1411, spaces allowed, and only once [R20.8, R20.9]', () => {
  const m = createMorning(MORNINGS[1]);
  for (const wrong of ['', '0000', '2710', '1114', '14111', 'MAUD']) assert.equal(m.answer(wrong), 'wrong', wrong);
  assert.equal(m.state.wrong, 6);
  assert.equal(m.state.solved, false);
  assert.equal(m.answer('14 11'), 'solved');
  assert.equal(m.state.solved, true);
  assert.equal(m.answer('1411'), 'done');
  assert.equal(cleanAnswer(' 1 4 1 1 '), '1411');
});

test('morning: looking at a thing marks it; unknown things and looks after the cutscene do nothing [R20.7]', () => {
  const m = createMorning(MORNINGS[1]);
  assert.equal(m.look('logbook'), true);
  assert.equal(m.look('logbook'), true);
  assert.equal(m.look('piano'), false);
  m.look('coat');
  assert.deepEqual(m.state.looked, ['logbook', 'coat']);
  assert.equal(m.toCutscene(), true);
  assert.equal(m.toCutscene(), false, 'the cutscene plays once');
  assert.equal(m.look('record'), false);
  assert.equal(m.answer('1411'), 'done');
});

test('morning 1: the desk, its things, the lock in the drawer and the notes inside [R20.9]', () => {
  const d = MORNINGS[1];
  assert.equal(d.date, 'Thursday, 5 November 1903');
  assert.deepEqual(d.things.map((t) => t.id), ['logbook', 'coat', 'record', 'calendar', 'clock', 'drawer', 'galvanometer', 'key', 'sounder', 'wires']);
  const thing = (id) => d.things.find((t) => t.id === id);
  assert.deepEqual(d.time, [7, 10]);
  for (const t of d.things) {
    assert.ok(t.label && t.closeUp?.kind && t.art, t.id);
    assert.ok(t.area, t.id);
    for (const { x, y, w, h } of [t.area].flat()) assert.ok(x >= 0 && y >= 0 && w > 0 && h > 0 && x + w <= 1600 && y + h <= 900, `${t.id} lies in slide 6`);
  }
  assert.deepEqual(d.riddle, { kind: 'lock', thing: 'drawer', answer: '1411', digits: 4, sound: 'drawerOpen', wrongSound: 'drawer' });
  // The logbook gives the key, the calendar the day [R20.9].
  // The clue chain: the log says it is a date he never forgets, the letter whose and where, the photo when.
  assert.match(thing('logbook').closeUp.lines.at(-1), /the one day I never forget/);
  assert.ok(thing('coat').closeUp.lines.some((l) => /birthday/.test(l) && /photograph/.test(l)));
  assert.deepEqual(thing('clock').closeUp.behind.back, ['M.,', 'her birthday,', '14. XI. 1901']);
  assert.equal(thing('clock').closeUp.behind.kind, 'photo');
  // "Look behind the card" turns to it, and the photograph is put back behind the card.
  assert.equal(thing('clock').closeUp.behind.look, 'Look behind the card');
  assert.equal(thing('clock').closeUp.behind.action, 'Put it back');
  // Each card is put away in its own way; the clock, the calendar and the lock go back to the room.
  assert.equal(thing('logbook').closeUp.action, 'Close the log');
  assert.equal(thing('coat').closeUp.action, 'Fold it away');
  assert.equal(thing('record').closeUp.action, 'Put the record down');
  for (const id of ['clock', 'calendar', 'drawer']) assert.equal(thing(id).closeUp.action, undefined, id);
  // Her name is never written on anything in the room, only "M." [R20.2].
  assert.ok(!JSON.stringify(d.things).includes('Maud'));
  assert.equal(thing('calendar').closeUp.crossedTo, 27);
  // The clock was wound in his hand every Sunday, the last time after he stopped on the 27th.
  assert.equal(thing('clock').closeUp.lines.at(-1), 'Wound Sun. 1 Nov.');
  assert.deepEqual(thing('drawer').closeUp.opened.lines, VANE_NOTES);
  // The notes are the thing's rules, and below them his last line [R20.9, design 21 "The rules"].
  assert.equal(VANE_NOTES.length, 6);
  assert.match(VANE_NOTES[0], /must answer every call/);
  assert.match(VANE_NOTES[1], /only give back what it has heard/);
  assert.match(VANE_NOTES[2], /only what comes down the wire/);
  assert.match(VANE_NOTES[3], /It feels something, I think/);
  assert.match(VANE_NOTES[4], /a question it cannot answer, and it must let you go/);
  assert.match(VANE_NOTES[5], /I have no questions left/);
  // The log finds the rules, the terms are offered on the 26th, and every question he asks, it answers.
  const log = thing('logbook').closeUp.lines.join(' ');
  for (const bit of ['It knew', '26 Oct. The thing offered terms', 'I have no questions left']) assert.ok(log.includes(bit), bit);
  // He learns the threat (it wires Head Office in his hand while he sleeps), then gets the terms, then asks.
  const at = (bit) => log.indexOf(bit);
  assert.ok(at('sent nothing') > 0 && at('sent nothing') < at('offered terms'));
  assert.ok(at('offered terms') < at('Asked the price'));
  assert.deepEqual(d.cutscene, ['night', 'logbook', 'label']);
  for (const id of d.cutscene) assert.ok(ARC_SLIDES[id].lines.length >= 2, id);
  // A second letter to Ada, picking up where the first broke off; short enough that each slide's letter
  // stays within about five written rows under the picture.
  assert.equal(ARC_SLIDES[d.cutscene[0]].lines[0], 'Dear Ada,');
  // Ada is never on the wire: the letters go by post, and the thing never learns who the operator writes
  // to [R20.2a, R20.5].
  assert.ok(ARC_SLIDES[d.cutscene.at(-1)].lines.at(-1).includes('wire'));
  assert.ok(!JSON.stringify(d.things).includes('Ada'), 'Ada is only ever in the letters');
  for (const id of d.cutscene) assert.ok(ARC_SLIDES[id].lines.join(' ').length <= 260, `${id}: keep the letter short`);
  for (const id of d.cutscene) for (const line of ARC_SLIDES[id].lines) assert.ok(!line.includes(';'), `${id}: no semicolons`);
  assert.equal(morningAfter(3), null);
});

test('game: after Night 1 in Night Shift comes the morning, then the cutscene, then Day 2 [R20.6, R20.8]', () => {
  const g = afterNightOne();
  assert.equal(g.state.screen, 'morning');
  assert.equal(g.state.morning.n, 1);
  assert.equal(g.state.day, 1);
  // No clock and no lives in the morning [R20.6].
  assert.equal(g.dispatch({ type: 'TICK', ms: 60000 }).length, 0);
  const looked = g.dispatch({ type: 'MORNING_LOOK', id: 'logbook' });
  assert.deepEqual(looked.map((e) => e.type), ['MORNING_LOOKED']);
  assert.deepEqual(g.dispatch({ type: 'MORNING_ANSWER', value: '1234' }).map((e) => e.type), ['MORNING_WRONG']);
  // MORNING_DONE before the cutscene does nothing.
  g.dispatch({ type: 'MORNING_DONE' });
  assert.equal(g.state.screen, 'morning');
  assert.deepEqual(g.dispatch({ type: 'MORNING_ANSWER', value: '1411' }).map((e) => e.type), ['MORNING_SOLVED']);
  assert.deepEqual(g.dispatch({ type: 'MORNING_CUTSCENE' }).map((e) => [e.type, e.skipped]), [['MORNING_CUTSCENE', false]]);
  g.dispatch({ type: 'MORNING_DONE' });
  assert.equal(g.state.screen, 'dayIntro');
  assert.equal(g.state.day, 2);
  assert.equal(g.state.morning, null);
  assert.equal(g.state.days.length, 1, 'Night 1 is kept');
});

test('game: the cutscene played unsolved (`?morning=1&cutscene`) is marked skipped [R20.8]', () => {
  const g = afterNightOne();
  const ev = g.dispatch({ type: 'MORNING_CUTSCENE' });
  assert.deepEqual(ev.map((e) => [e.type, e.skipped]), [['MORNING_CUTSCENE', true]]);
  g.dispatch({ type: 'MORNING_DONE' });
  assert.equal(g.state.day, 2);
});

test('game: no morning in Day Shift [R20.1, R20.12]', () => {
  const g = afterNightOne({ mode: 'day' });
  assert.equal(g.state.screen, 'dayIntro');
  assert.equal(g.state.day, 2);
});

test('judge: playing on from Night 1 goes into Morning 1, then Night 2\'s tutorial, then Night 2 [R13.5, R20.6]', () => {
  const g = afterNightOne({ judge: true, data: defaultData() }); // both tutorials on
  assert.equal(g.state.screen, 'morning');
  assert.equal(g.state.morning.n, 1);
  g.dispatch({ type: 'JUDGE_SKIP' }); // "Solve the riddle"
  g.dispatch({ type: 'MORNING_CUTSCENE' });
  g.dispatch({ type: 'MORNING_DONE' });
  assert.deepEqual(g.state.tutorial, { kind: 'receive', day: 2 });
  g.dispatch({ type: 'TUTORIAL_DONE' });
  assert.equal(g.state.screen, 'dayIntro');
  assert.equal(g.state.day, 2);
  // With both set to "Never", straight on to Night 2's card.
  const off = afterNightOne({ judge: true });
  off.dispatch({ type: 'JUDGE_SKIP' });
  off.dispatch({ type: 'MORNING_CUTSCENE' });
  off.dispatch({ type: 'MORNING_DONE' });
  assert.equal(off.state.screen, 'dayIntro');
});

test('game: Morning 2 comes after Night 2, and "Restart this day" never plays the morning again [R20.10, R20.13]', () => {
  const g = afterNightOne();
  g.dispatch({ type: 'MORNING_CUTSCENE' });
  g.dispatch({ type: 'MORNING_DONE' });
  assert.equal(g.state.day, 2);
  // Out of lives on Night 2, then restart: straight back to the Day 2 intro.
  g.dispatch({ type: 'CONTINUE' });
  g.dispatch({ type: 'INPUT', t: 0 });
  for (let i = 0; i < 10; i++) g.dispatch({ type: 'LETTER', letter: '?', t: i * FAULT_GRACE_MS }); // apart, so each costs [R5.4a]
  assert.equal(g.state.screen, 'gameOver');
  g.dispatch({ type: 'RESTART_DAY' });
  assert.equal(g.state.screen, 'dayIntro');
  assert.equal(g.state.day, 2);
  playDay(g);
  g.dispatch({ type: 'NEXT_DAY' });
  assert.equal(g.state.screen, 'morning');
  assert.equal(g.state.morning.n, 2);
  // The tape, its pieces found, read and copied out; then the cutscene, and Day 3.
  gatherTapeIn(g);
  assert.deepEqual(g.dispatch({ type: 'MORNING_ANSWER', value: 'ROOMS' }).map((e) => e.type), ['MORNING_WRONG']);
  assert.deepEqual(g.dispatch({ type: 'MORNING_ANSWER', value: 'rooms pianist' }).map((e) => e.type), ['MORNING_SOLVED']);
  g.dispatch({ type: 'MORNING_CUTSCENE' });
  g.dispatch({ type: 'MORNING_DONE' });
  assert.equal(g.state.screen, 'dayIntro');
  assert.equal(g.state.day, 3);
  assert.equal(morningAfter(3), null, 'no morning after Night 3: the epilogue is its own screen');
});

test('game: Options "End game" in the morning goes back to the start [R1.4]', () => {
  const g = afterNightOne();
  g.dispatch({ type: 'END_GAME' });
  assert.equal(g.state.screen, 'start');
  assert.equal(g.state.morning, null);
});

test('judge: "Morning 1" jumps there, and "Type it correctly" solves the riddle [R13.3a]', () => {
  const g = createGame({ judge: true });
  g.dispatch({ type: 'JUDGE_MORNING', n: 7 });
  assert.equal(g.state.screen, 'start', 'no such morning');
  g.dispatch({ type: 'JUDGE_MORNING', n: 1 });
  assert.equal(g.state.screen, 'morning');
  assert.equal(g.state.mode, 'night');
  assert.equal(g.state.days.length, 1);
  assert.deepEqual(g.dispatch({ type: 'JUDGE_SKIP' }).map((e) => e.type), ['MORNING_SOLVED']);
  assert.equal(g.state.morning.solved, true);
  g.dispatch({ type: 'MORNING_CUTSCENE' });
  g.dispatch({ type: 'MORNING_DONE' });
  // Night 2's tutorial first, once a visit; "Skip the tutorial" goes on to the night [R13.5].
  assert.equal(g.state.screen, 'tutorial');
  g.dispatch({ type: 'JUDGE_SKIP' });
  assert.equal(g.state.screen, 'dayIntro');
  assert.equal(g.state.day, 2);
});

test('morning 1: the cutscene slides are in the story player, and every close-up draws [R20.7, R20.8]', async () => {
  const { storyHtml, slideMs, SLIDE_HOLD_MS } = await import('../src/story/intro.js');
  const { closeUpHtml } = await import('../src/office/morning.js');
  const slides = MORNINGS[1].cutscene.map((id) => ARC_SLIDES[id]);
  const html = storyHtml(slides, 'The morning');
  assert.match(html, /aria-label="The morning"/);
  for (const id of MORNINGS[1].cutscene) assert.match(html, new RegExp(`data-scene="${ARC_SLIDES[id].scene}"`), id);
  // A cutscene's last slide lingers before it fades; it does not break off like the story's.
  const last = slides.at(-1);
  assert.equal(slideMs(last) - slideMs(last, last), SLIDE_HOLD_MS);
  for (const t of MORNINGS[1].things) {
    const cu = closeUpHtml(t.closeUp);
    assert.match(cu, /class="cu-title"/, t.id);
    const text = cu.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ');
    for (const line of [...(t.closeUp.lines ?? []), ...t.closeUp.thought]) assert.ok(text.includes(line.replace(/~~[^~]*~~\s*/g, '').replace(/&/g, '&amp;')), `${t.id}: ${line}`);
  }
  const thing = (id) => MORNINGS[1].things.find((t) => t.id === id);
  assert.equal((closeUpHtml(thing('drawer').closeUp).match(/role="spinbutton"/g) ?? []).length, 4);
  assert.match(closeUpHtml(thing('clock').closeUp), /class="clock"/);
  assert.match(closeUpHtml(thing('key').closeUp), /class="cu-thought"/);
  assert.ok(VANE_NOTES.every((l) => closeUpHtml({ kind: 'notes', lines: VANE_NOTES }).includes(l)));
});

test('morning: the drawer\'s page is the log\'s ruled paper, in his shaking hand, torn on its left [R20.9]', async () => {
  const { closeUpHtml, tornEdge } = await import('../src/office/morning.js');
  const html = closeUpHtml({ kind: 'notes', lines: VANE_NOTES });
  assert.match(html, /class="cu-page chaos cu-notes"/);
  assert.equal((html.match(/class="shaky"/g) ?? []).length, VANE_NOTES.length);
  // The same tear every time; only its left side wanders, within the bounds asked for.
  assert.equal(tornEdge(5, 2, 12), tornEdge(5, 2, 12));
  const xs = [...tornEdge(5, 2, 12).matchAll(/([\d.]+)px/g)].map((m) => Number(m[1]));
  assert.ok(xs.length > 30 && xs.every((x) => x >= 2 && x <= 12));
  assert.match(tornEdge(5, 2, 12), /^polygon\(100% 0%, 100% 100%, /);
});

test('morning: the wall clock\'s hands for the morning\'s time [R20.6]', async () => {
  const { clockAnglesAt } = await import('../src/office/morning.js');
  assert.deepEqual(clockAnglesAt(7, 10), { hour: 215, minute: 60 });
  assert.deepEqual(clockAnglesAt(12, 0), { hour: 0, minute: 0 });
  assert.deepEqual(clockAnglesAt(19, 30), { hour: 225, minute: 180 });
});

test('slide 6 names the things a morning lifts: each thing\'s picture is in it [R20.7]', async () => {
  const { officeScene } = await import('../src/story/slides/office.js');
  const html = officeScene('t');
  for (const t of MORNINGS[1].things) {
    if (t.art === '.drawer-front') continue; // drawn on by office/morning.js
    assert.match(html, new RegExp(`class="${t.art.slice(1)}"`), t.id);
  }
});

test('morning 1: every close-up ends with a short thought of the pianist, and no two things overlap [R20.7]', () => {
  const things = MORNINGS[1].things;
  const thing = (id) => things.find((t) => t.id === id);
  const all = [...things.map((t) => [t.id, t.closeUp]), ['drawer, opened', thing('drawer').closeUp.opened], ['clock, locked', thing('clock').closeUp.locked]];
  for (const [id, cu] of all) {
    assert.ok(cu.thought?.length >= 1 && cu.thought.length <= 3, `${id} has a thought`);
    for (const line of [cu.title, ...(cu.lines ?? []), ...cu.thought, ...(cu.withKey ?? []), cu.gives?.thought, cu.unlock?.thought, cu.unlock?.action].filter(Boolean)) {
      assert.ok(!line.includes(';'), `${id}: no semicolons`);
      assert.ok(line.length <= 160, `${id}: keep it short`);
    }
  }
  const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  for (const [i, a] of things.entries()) {
    for (const b of things.slice(i + 1)) {
      for (const ra of [a.area].flat()) for (const rb of [b.area].flat()) assert.ok(!overlap(ra, rb), `${a.id} and ${b.id}`);
    }
  }
});

test('morning 1: the likely wrong guesses get a nudge of their own, the rest the plain thoughts in turn [R20.8]', () => {
  const d = MORNINGS[1];
  assert.match(wrongThought(d, '2710'), /Not the day Mr Vane stopped/);
  assert.match(wrongThought(d, '27 10'), /Not the day Mr Vane stopped/);
  assert.match(wrongThought(d, '0111'), /wound the clock/);
  assert.match(wrongThought(d, '1114'), /Month first/);
  // The year on the photograph gets only a plain thought: no nudge that it is close.
  assert.equal(wrongThought(d, '1901', 1), d.wrong[0]);
  assert.equal(wrongThought(d, '9999', 1), d.wrong[0]);
  assert.equal(wrongThought(d, '9999', 2), d.wrong[1]);
  assert.equal(wrongThought(d, '9999', 4), d.wrong[0]);
  for (const k of Object.keys(d.wrongFor)) assert.notEqual(k, d.riddle.answer);
});

test('morning 1: the photograph behind the clock\'s card draws with its back [R20.9]', async () => {
  const { closeUpHtml } = await import('../src/office/morning.js');
  const html = closeUpHtml(MORNINGS[1].things.find((t) => t.id === 'clock').closeUp.behind);
  assert.match(html, /class="cu-photo"/);
  assert.match(html, /<p>14\. XI\. 1901<\/p>/);
  assert.match(html, /birthday cake/);
  assert.match(html, /class="cu-thought"/);
});

test('morning 1: what the pianist knows of the telegraph, they have from the guard on the train (story slide 4) [R20.9, R17.1]', async () => {
  const { STORY_SLIDES } = await import('../src/story/intro.js');
  assert.ok(STORY_SLIDES.find((s) => s.scene === 'train').lines.some((l) => /guard .*once an operator himself/.test(l)));
  for (const t of MORNINGS[1].things.filter((x) => x.closeUp.kind === 'fact')) {
    assert.ok(t.closeUp.thought.some((l) => /guard|he said|He told me/.test(l)), `${t.id} says where they heard it`);
  }
});

test('morning 1: the log\'s writing comes apart entry by entry, but stays readable [R20.9]', async () => {
  const { shakyLines, INK_FILTERS, INK_LEVELS } = await import('../src/office/morning.js');
  const log = MORNINGS[1].things.find((t) => t.id === 'logbook').closeUp;
  assert.equal(log.chaos, true);
  const html = shakyLines(log.lines);
  assert.equal(shakyLines(log.lines), html, 'the same every time');
  const lines = html.split('</p>').slice(0, -1);
  assert.equal(lines[0], `<p>${log.lines[0]}`, 'the first entry is steady');
  const lastLine = lines.at(-1);
  assert.match(lastLine, new RegExp(`filter: url\\(#cu-ink-${INK_LEVELS - 1}\\)`), 'the worst ink on the last entry');
  assert.ok((lastLine.match(/class="spot"/g) ?? []).length >= 3, 'ink spots round it');
  for (let k = 1; k < INK_LEVELS; k++) assert.ok(INK_FILTERS.includes(`id="cu-ink-${k}"`));
  // Struck out and begun again, and screen readers get the plain words.
  assert.match(html, /<s class="scrawl"/);
  assert.ok(lastLine.includes('<span class="cu-sr">27 Oct. The thing has heard every answer. I have no questions left. Locked my notes away.'));
  // Readable: no letter lifts more than 2.5 px or turns more than 9 degrees.
  for (const m of html.matchAll(/translate: 0 (-?[\d.]+)px; rotate: (-?[\d.]+)deg; font-size/g)) assert.ok(Math.abs(+m[1]) <= 2.5 && Math.abs(+m[2]) <= 9, m[0]);
});

test('judge: in a morning, solving twice or after the cutscene does nothing; no lives lost, no game over [R13.3a, R20.6]', () => {
  const g = createGame({ judge: true });
  g.dispatch({ type: 'JUDGE_MORNING', n: 1 });
  assert.deepEqual(g.dispatch({ type: 'JUDGE_SKIP' }).map((e) => e.type), ['MORNING_SOLVED']);
  assert.deepEqual(g.dispatch({ type: 'JUDGE_SKIP' }), [], 'already solved');
  g.dispatch({ type: 'MORNING_CUTSCENE' });
  assert.deepEqual(g.dispatch({ type: 'JUDGE_SKIP' }), [], 'the cutscene has started');
  const lives = g.state.lives;
  for (let i = 0; i < 12; i++) g.dispatch({ type: 'JUDGE_LIVES', op: '-1' });
  g.dispatch({ type: 'JUDGE_FORCE_GAMEOVER' });
  assert.equal(g.state.screen, 'morning');
  assert.equal(g.state.lives, lives);
});

test('judge: a jump out of a morning leaves it behind, and a second "Morning 1" starts afresh [R13.3a]', () => {
  const g = createGame({ judge: true });
  g.dispatch({ type: 'JUDGE_MORNING', n: 1 });
  g.dispatch({ type: 'JUDGE_SKIP' });
  g.dispatch({ type: 'JUDGE_JUMP_DAY', day: 2 });
  assert.equal(g.state.screen, 'playing');
  assert.equal(g.state.morning, null);
  g.dispatch({ type: 'JUDGE_MORNING', n: 1 });
  g.dispatch({ type: 'MORNING_CUTSCENE' });
  const again = g.dispatch({ type: 'JUDGE_MORNING', n: 1 });
  assert.ok(again.some((e) => e.type === 'MORNING_STARTED'));
  assert.deepEqual(g.state.morning, { n: 1, looked: [], items: [], unlocked: [], solved: false, cutscene: false, wrong: 0 });
});

test('cutscene: played unsolved, the logbook slide shows the drawer still shut [R20.8]', async () => {
  const { storyHtml } = await import('../src/story/intro.js');
  const shut = storyHtml([{ ...ARC_SLIDES.logbook, scene: 'logbookShut' }]);
  assert.match(shut, /data-scene="logbookShut"/);
  assert.ok(!/>1<\/text>.*>4<\/text>/s.test(shut), 'not at 1 4 1 1');
  assert.match(storyHtml([ARC_SLIDES.logbook]), /data-scene="logbook"/);
});

test('morning 1: the clock\'s case is locked, and its key is in the logbook [R20.9]', () => {
  const d = MORNINGS[1];
  const thing = (id) => d.things.find((t) => t.id === id);
  assert.equal(thing('logbook').closeUp.gives.item, 'clockKey');
  assert.equal(thing('clock').closeUp.needs, 'clockKey');
  assert.ok(thing('clock').closeUp.locked.thought.length);
  // The photograph, and so the date, is only behind the locked case: nothing else in the room gives the day.
  assert.ok(!thing('clock').closeUp.locked.behind);
  const m = createMorning(d);
  assert.equal(m.locked('clock'), true);
  assert.equal(m.locked('coat'), false);
  assert.equal(m.take('clockKey'), false, 'not before the logbook is opened');
  assert.equal(m.take('nothing'), false);
  m.look('logbook');
  assert.equal(m.unlock('clock'), false, 'not without the key');
  assert.equal(m.take('clockKey'), true);
  assert.equal(m.take('clockKey'), false, 'only once');
  assert.equal(m.locked('clock'), true, 'holding the key is not enough: it must be turned');
  assert.equal(m.unlock('coat'), false, 'nothing to unlock');
  assert.equal(m.unlock('clock'), true);
  assert.equal(m.unlock('clock'), false, 'only once');
  assert.equal(m.locked('clock'), false);
  assert.deepEqual(m.state.items, ['clockKey']);
  assert.deepEqual(m.state.unlocked, ['clock']);
});

test('game: the key is taken from the open logbook, and the clock opens [R20.9]', () => {
  const g = afterNightOne();
  assert.deepEqual(g.dispatch({ type: 'MORNING_TAKE', item: 'clockKey' }), [], 'the logbook is still shut');
  g.dispatch({ type: 'MORNING_LOOK', id: 'logbook' });
  assert.deepEqual(g.dispatch({ type: 'MORNING_TAKE', item: 'clockKey' }).map((e) => [e.type, e.item]), [['MORNING_TAKEN', 'clockKey']]);
  assert.deepEqual(g.state.morning.items, ['clockKey']);
  assert.deepEqual(g.dispatch({ type: 'MORNING_UNLOCK', id: 'clock' }).map((e) => [e.type, e.id]), [['MORNING_UNLOCKED', 'clock']]);
  assert.deepEqual(g.dispatch({ type: 'MORNING_UNLOCK', id: 'clock' }), [], 'once');
  assert.deepEqual(g.state.morning.unlocked, ['clock']);
});

test('morning 1: the key lies on the log page until taken, and the locked clock shows no card [R20.9]', async () => {
  const { closeUpHtml } = await import('../src/office/morning.js');
  const thing = (id) => MORNINGS[1].things.find((t) => t.id === id);
  const log = thing('logbook').closeUp;
  assert.match(closeUpHtml(log), /class="cu-key"/);
  assert.ok(closeUpHtml(log).includes(`aria-label="${log.gives.label}"`));
  assert.doesNotMatch(closeUpHtml({ ...log, gives: null }), /class="cu-key"/);
  const clock = thing('clock').closeUp;
  assert.doesNotMatch(closeUpHtml(clock.locked), /class="cu-card"/);
  assert.match(closeUpHtml(clock.locked), /class="clock"/);
  // The locked case door, hinged, with its keyhole and the key that turns in it; the open clock has none.
  for (const part of ['case-door', 'keyhole', 'door-key']) assert.match(closeUpHtml(clock.locked), new RegExp(`class="${part}"`));
  assert.doesNotMatch(closeUpHtml(clock), /class="case-door"/);
  assert.equal(clock.unlock.action, 'Turn the key');
  assert.match(closeUpHtml(clock), /Wound Sun\. 1 Nov\./);
});

test('morning 1: "Turn the key" only while the case is locked and the key in hand [R20.9]', async () => {
  const { morningCloseUp } = await import('../src/office/morning.js');
  const d = MORNINGS[1];
  const clock = d.things.find((t) => t.id === 'clock');
  assert.ok(!morningCloseUp(d, clock).unlock, 'not without the key');
  assert.equal(morningCloseUp(d, clock, { items: new Set(['clockKey']) }).unlock.action, 'Turn the key');
  const open = morningCloseUp(d, clock, { items: new Set(['clockKey']), unlocked: new Set(['clock']) });
  assert.ok(!open.unlock, 'turned, it is gone');
  assert.deepEqual(open.lines, clock.closeUp.lines);
  assert.equal(open.behind, clock.closeUp.behind, 'the second look stays');
});

test('morning 1: the drawer\'s lock has "Back to the room" beside "Pull the drawer", as every card in the office [R20.8]', async () => {
  const { closeUpHtml } = await import('../src/office/morning.js');
  const html = closeUpHtml(MORNINGS[1].things.find((t) => t.id === 'drawer').closeUp);
  assert.match(html, /class="cu-try">Pull the drawer<\/button><button type="button" class="cu-close">Back to the room<\/button>/);
  assert.equal(MORNINGS[1].close, undefined, 'the office has no word of its own: the default, "Back to the room"');
});

test('mornings: no button skips the riddle [R20.8]', () => {
  for (const m of Object.values(MORNINGS)) assert.equal(m.skip, undefined);
});

test('morning 1: the phonograph can be pointed at all over: horn, cabinet and table [R20.7]', () => {
  const rects = [MORNINGS[1].things.find((t) => t.id === 'record').area].flat();
  const hit = (px, py) => rects.some(({ x, y, w, h }) => px >= x && px <= x + w && py >= y && py <= y + h);
  // The horn's bell, its neck, the record, the cabinet and a table leg, in slide 6's picture.
  for (const [px, py] of [[440, 410], [560, 500], [550, 573], [550, 610], [478, 720]]) assert.ok(hit(px, py), `${px} ${py}`);
});

test('morning 1: the calendar\'s crosses come apart day by day, and point on to November [R20.9]', async () => {
  const { drawCalendar } = await import('../src/office/drawings.js');
  const cal = MORNINGS[1].things.find((t) => t.id === 'calendar').closeUp;
  assert.equal(cal.shaky, true);
  assert.equal(cal.next, 'Nov.');
  const { body } = drawCalendar(cal);
  assert.equal(drawCalendar(cal).body, body, 'the same every time');
  const crosses = [...body.matchAll(/<path data-day="(\d+)" stroke-width="([\d.]+)" transform="rotate\((-?[\d.]+) ([\d.]+) ([\d.]+)\)" d="([^"]+)"/g)];
  assert.equal(crosses.length, 27);
  const width = (day) => +crosses[day - 1][2];
  const lean = (day) => Math.abs(+crosses[day - 1][3]);
  const strokes = (day) => crosses[day - 1][6].split('M').length - 1;
  assert.ok(width(27) > width(14) && width(14) > width(1), 'pressed harder as it goes');
  assert.equal(strokes(1), 2, 'a neat cross at first');
  assert.equal(lean(1), 0, 'square in its box at first');
  assert.ok(strokes(27) > strokes(20) && strokes(20) > strokes(1), 'gone over again later');
  // Disorder you can see: the late crosses lean and drift far more than the early ones.
  const avg = (days, f) => days.reduce((sum, d) => sum + f(d), 0) / days.length;
  const early = [1, 2, 3, 4, 5, 6, 7];
  const late = [21, 22, 23, 24, 25, 26, 27];
  assert.ok(avg(late, lean) > 10 && avg(early, lean) < 5, 'they lean more and more');
  const cells = Array.from({ length: 27 }, (_, i) => ({ day: i + 1, x: 10 + ((4 + i) % 7) * 10.5 + 5.25, y: 48 + Math.floor((4 + i) / 7) * 10 + 5 }));
  const drift = (day) => Math.hypot(+crosses[day - 1][4] - cells[day - 1].x, +crosses[day - 1][5] - cells[day - 1].y);
  assert.ok(avg(late, drift) > 3 * avg(early, drift) + 0.3, 'and drift off the middle of their boxes');
  assert.match(body, /class="next-month"/);
  assert.match(body, />Nov\.<\/text>/);
  // It says the day is in November, never which: that is the photograph's [R20.9].
  assert.ok(!cal.thought.some((l) => /14|fourteen/i.test(l)));
  // A plain calendar (the office at night) stays as it was.
  assert.doesNotMatch(drawCalendar({ crossedTo: 3 }).body, /data-day|next-month/);
});

// ---- Morning 2, mile nine [T50, R20.10] ----------------------------------------------------------

const m2 = MORNINGS[2];
const m2thing = (id) => m2.things.find((t) => t.id === id);

test('morning 2: the note in the window frame, then the marsh, its things in the order he left them [R20.10]', () => {
  assert.equal(m2.date, 'Friday, 6 November 1903');
  assert.equal(m2.scene, 'marsh');
  // No way to walk off without the tape; a card closes with "Go back", as there is no room out here.
  assert.equal(m2.skip, undefined);
  assert.equal(m2.close, 'Go back');
  assert.equal(m2.note.action, 'Follow him');
  assert.deepEqual(m2.note.lines, ['28 Oct. Two o’clock.', 'I have no questions left to ask it, and I will not sit here till three.', 'The causeway runs by the wire to Fenton.', 'E.V.']);
  assert.match(m2.note.thought[0], /^Mr Vane ran, in the dark\./);
  assert.deepEqual(m2.things.map((t) => t.id), ['posts', 'broken', 'lantern', 'boots', 'bootspage', 'watch', 'testset']);
  // The page by the boots: where it comes from, and what Vane made of it. The hint for HOME, and no more [R20.10, R20.2a].
  const page = m2thing('bootspage').closeUp;
  assert.equal(page.lines.join(' '), '17 Oct. Asked the thing where it comes from. Mile nine, it said. There is nothing at mile nine but a pole and some reeds. It never leaves the wire. I think this is its home.');
  // The last, wet scrap lies under the page, so the riddle cannot be solved without seeing the page.
  assert.equal(page.gives.item, 'tape3');
  assert.ok(!m2thing('boots').closeUp.gives, 'the boots have nothing to take');
  assert.ok(!/\bADA\b|\bTHE LINE IS HOME\b/i.test(page.lines.join(' ')), 'it does not say the answer');
  // Whatever was after him got him, and left the watch behind [R20.2a].
  assert.deepEqual(m2thing('watch').closeUp.lines, ['E. from M.', 'Ever yours.']);
  assert.ok(m2thing('watch').closeUp.thought.some((l) => /his watch and some of his other possessions stayed behind/.test(l)));
  assert.ok(m2thing('posts').closeUp.thought.some((l) => /No station, as Mr Vane wrote/.test(l)));
  assert.ok(m2thing('broken').closeUp.thought.some((l) => /the reflection looks like it is not broken/.test(l)));
  assert.deepEqual({ ...m2.riddle, needs: undefined, missing: undefined }, { kind: 'word', thing: 'testset', answer: 'ROOMSPIANIST', needs: undefined, missing: undefined });
  assert.deepEqual(m2.cutscene, ['tape', 'dawnLetter']);
  // Her name and Ada are never out on the marsh, only "M." and the letters [R20.2].
  for (const name of ['Maud', 'Ada']) assert.ok(!JSON.stringify(m2.things).includes(name), name);
});

test('morning 2: every close-up ends with a short thought, no semicolons, and no two things overlap [R20.7, R20.10]', () => {
  const all = [['note', m2.note], ...m2.things.map((t) => [t.id, t.closeUp]), ['testset, solved', m2thing('testset').closeUp.opened]];
  for (const [id, cu] of all) {
    assert.ok(cu.thought?.length >= 1 && cu.thought.length <= 3, `${id} has a thought`);
    for (const line of [cu.title, cu.action, ...(cu.lines ?? []), ...cu.thought].filter(Boolean)) {
      assert.ok(!line.includes(';'), `${id}: no semicolons`);
      assert.ok(line.length <= 160, `${id}: keep it short`);
    }
  }
  const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  for (const [i, a] of m2.things.entries()) {
    assert.ok(a.label && a.art && a.area, a.id);
    for (const { x, y, w, h } of [a.area].flat()) assert.ok(x >= 0 && y >= 0 && w > 0 && h > 0 && x + w <= 1600 && y + h <= 900, `${a.id} lies in the picture`);
    for (const b of m2.things.slice(i + 1)) {
      for (const ra of [a.area].flat()) for (const rb of [b.area].flat()) assert.ok(!overlap(ra, rb), `${a.id} and ${b.id}`);
    }
  }
});

test('morning 2: the tape\'s last answer spells ROOMS PIANIST, and his pencilled rows are the questions and its first answer [R20.10]', async () => {
  const { decode, encodeText, tapeMarks } = await import('../src/core/morse.js');
  const tape = m2thing('testset').closeUp;
  assert.equal(tape.last, '.-. --- --- -- ... / .--. .. .- -. .. ... -');
  const words = tape.last.split(' / ').map((w) => w.split(' ').map(decode).join(''));
  assert.deepEqual(words, ['ROOMS', 'PIANIST']);
  assert.equal(words.join(''), m2.riddle.answer);
  assert.equal(encodeText('rooms pianist'), tape.last);
  assert.deepEqual(tape.rows.map((r) => [r.hand, r.text]), [['vane', 'WHAT DO YOU WANT'], ['it', 'THE HAND THAT WROTE THE WALTZ'], ['vane', 'WHO']]);
  // Timed as the code is: a dot 1, a dash 3, 1 inside a letter, 3 between letters, 7 between words.
  const { marks, letters, length } = tapeMarks('.- / -');
  assert.deepEqual(marks, [{ at: 0, len: 1 }, { at: 2, len: 3 }, { at: 12, len: 3 }]);
  assert.deepEqual(letters.map((l) => [l.at, l.pattern, l.word]), [[0, '.-', 0], [12, '-', 1]]);
  assert.equal(length, 15);
});

test('morning 2: the torn tape can only be read once its three pieces are found, and a try before that is no try [R20.10]', () => {
  const m = createMorning(m2);
  assert.deepEqual(m2.riddle.needs, ['tape1', 'tape2', 'tape3']);
  assert.equal(m.answer('ROOMS PIANIST'), 'missing');
  assert.equal(m.take('tape1'), false, 'not before the lantern is looked at');
  m.look('lantern');
  assert.equal(m.take('tape1'), true);
  m.look('broken');
  m.take('tape2');
  assert.equal(m.answer('ROOMS PIANIST'), 'missing');
  assert.equal(m.state.wrong, 0, 'not counted as a wrong try');
  m.look('boots');
  assert.equal(m.take('tape3'), false, 'not from the boots: it is under his page');
  m.look('bootspage');
  m.take('tape3');
  assert.equal(m.answer('ROOMS PIANIST'), 'solved');
  // The pieces, in order, make up its last answer, letter for letter; the wet one is by the water.
  const codeOf = (item) => m2.things.find((t) => t.closeUp.gives?.item === item).closeUp.gives;
  const letters = (code) => code.split(/\s+/).filter((c) => c && c !== '/');
  assert.deepEqual(m2thing('testset').closeUp.pieces.flatMap((item) => letters(codeOf(item).code)), letters(m2thing('testset').closeUp.last));
  assert.equal(codeOf('tape3').wet, true);
  assert.equal(m2thing('bootspage').closeUp.gives.item, 'tape3');
  // The game: a try before the tape is whole gets the riddle's own thought, not a nudge.
  const g = createGame({ judge: true });
  g.dispatch({ type: 'JUDGE_MORNING', n: 2 });
  const [wrong] = g.dispatch({ type: 'MORNING_ANSWER', value: 'ROOMS PIANIST' });
  assert.equal(wrong.type, 'MORNING_WRONG');
  assert.equal(wrong.missing, true);
  assert.match(m2.riddle.missing, /wind/);
});

test('morning 2: the scraps lie in the scene by their things, and the tape card shows a gap for each piece still out there [R20.10]', async () => {
  const { marshScene } = await import('../src/story/slides/marsh.js');
  const { closeUpHtml, tapeLineHtml } = await import('../src/office/morning.js');
  const html = marshScene('t');
  for (const [, item] of TAPE_PIECES) assert.equal(html.split(`data-gives="${item}"`).length - 1, 1, item);
  // On a find's card, the scrap with its marks, until it is taken.
  const lantern = closeUpHtml(m2thing('lantern').closeUp);
  assert.match(lantern, /class="cu-scrap"/);
  assert.equal((lantern.split('class="cu-scrap"')[1].match(/<rect /g) ?? []).length, 9, 'R O O: .-. --- ---');
  // On the page's card, under the page, the wet one.
  const page = closeUpHtml(m2thing('bootspage').closeUp);
  assert.match(page, /class="cu-page">[\s\S]*<\/div><div class="cu-scrap wet"/);
  assert.doesNotMatch(page, /cu-key/, 'a scrap, not the clock key');
  assert.doesNotMatch(closeUpHtml({ ...m2thing('lantern').closeUp, gives: null }), /cu-scrap/);
  // The last answer with the first two pieces still out: 5 torn letters, 7 slots.
  const line = tapeLineHtml(m2thing('testset').closeUp.last, { slots: true, missing: [0, 1, 2, 3, 4, 5, 6] });
  assert.equal(line.split('tape-gone').length - 1, 7);
  assert.equal((line.match(/class="slot"/g) ?? []).length, 5);
});

test('morning 2: the ninth pole lifts from its cross-arm down to its mile post, and an ear to it hears the waltz [R20.10]', () => {
  const posts = m2thing('posts');
  const areas = [posts.area].flat();
  // Every height from the cross-arm to the foot of the mile post is covered: by the pole, or the watch
  // hanging on it, or the test set at its foot.
  const others = [m2thing('watch').area, m2thing('testset').area];
  for (let y = 160; y < 720; y += 5) {
    const hit = [...areas, ...others].some((a) => y >= a.y && y < a.y + a.h && a.x <= 790 && a.x + a.w >= 770);
    assert.ok(hit, `the pole at y ${y}`);
  }
  assert.match(posts.closeUp.listen.action, /ear to the pole/);
  assert.match(posts.closeUp.listen.thought, /three notes/);
});

test('morning 2: the word riddle solves only with its answer, case and spaces ignored, and the likely copies get a nudge [R20.8, R20.10]', () => {
  for (const right of ['ROOMS PIANIST', 'rooms pianist', ' Rooms  Pianist ', 'ROOMSPIANIST']) {
    assert.equal(gatherTape(createMorning(m2)).answer(right), 'solved', right);
  }
  const m = gatherTape(createMorning(m2));
  for (const wrong of ['', 'ROOMS', 'PIANIST', 'WALTZ', 'ROOMS PIANO', 'PIANIST ROOMS']) assert.equal(m.answer(wrong), 'wrong', wrong);
  assert.equal(wrongThought(m2, 'ROOMS'), 'There is more after it.');
  assert.equal(wrongThought(m2, 'rooms'), 'There is more after it.');
  assert.equal(wrongThought(m2, 'PIANIST'), 'There is a word before it.');
  assert.equal(wrongThought(m2, 'waltz'), 'That is what it wants. Not who.');
  assert.equal(wrongThought(m2, 'ROOMS PIANO', 1), m2.wrong[0]);
  assert.equal(wrongThought(m2, 'ROOMS PIANO', 2), m2.wrong[1]);
  assert.equal(wrongThought(m2, 'ROOMS PIANO', 3), m2.wrong[0]);
  for (const k of Object.keys(m2.wrongFor)) assert.notEqual(k, m2.riddle.answer);
});

test('morning 2: the close-ups draw: the note, the finds, and the tape with a slot under each letter and the codebook [R20.10]', async () => {
  const { closeUpHtml } = await import('../src/office/morning.js');
  const text = (html) => html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ');
  for (const [id, cu] of [['note', m2.note], ...m2.things.map((t) => [t.id, t.closeUp])]) {
    const html = closeUpHtml(cu);
    assert.match(html, /class="cu-title"/, id);
    for (const line of [...(cu.lines ?? []), ...cu.thought]) assert.ok(text(html).includes(line), `${id}: ${line}`);
  }
  assert.match(closeUpHtml(m2.note), /class="cu-note"/);
  for (const t of m2.things.filter((x) => x.closeUp.kind === 'find')) assert.match(closeUpHtml(t.closeUp), /class="cu-picture"/, t.id);
  const tape = m2thing('testset').closeUp;
  const html = closeUpHtml(tape);
  const slots = [...html.matchAll(/<input class="slot"[^>]*>/g)].map((m) => m[0]);
  assert.equal(slots.length, 12);
  assert.match(slots[0], /aria-label="Letter 1 of 12: dot dash dot"/);
  assert.ok(slots.every((x) => !/value=/.test(x)), 'empty until it is solved');
  assert.equal((html.match(/class="tape-word"/g) ?? []).length, 4 + 6 + 1 + 2, 'every word on its own piece of tape');
  assert.match(html, /class="morse-chart"/, 'the codebook beside it');
  // His pencil over the first rows, a letter over each group; none over the last answer.
  assert.equal((html.match(/class="tape-pencil"/g) ?? []).length, 'WHATDOYOUWANT'.length + 'THEHANDTHATWROTETHEWALTZ'.length + 'WHO'.length);
  const solved = closeUpHtml({ ...tape, ...tape.opened, filled: true });
  assert.deepEqual([...solved.matchAll(/class="slot"[^>]*value="([A-Z])" readonly/g)].map((m) => m[1]).join(''), 'ROOMSPIANIST');
  assert.ok(text(solved).includes(tape.opened.thought[0]));
  assert.doesNotMatch(solved, /cu-help/);
});

test('morning 2: the marsh draws every thing it lifts, the ninth pole and the poles back towards the station [R20.10]', async () => {
  const { marshScene, MARSH_POLES, MARSH_FINDS } = await import('../src/story/slides/marsh.js');
  const html = marshScene('t');
  for (const t of m2.things) assert.match(html, new RegExp(`class="${t.art.slice(1)}"`), t.id);
  assert.equal(MARSH_POLES[0].k, 9);
  // Smaller and smaller back towards the station.
  for (let i = 1; i < MARSH_POLES.length; i++) assert.ok(MARSH_POLES[i].h < MARSH_POLES[i - 1].h);
  assert.match(html, />9<\/text>/, 'the mile post');
  for (const t of m2.things.filter((x) => x.closeUp.picture)) assert.ok(MARSH_FINDS[t.closeUp.picture], t.id);
  assert.equal(marshScene('t'), html, 'the same every time');
});

test('morning 2: the cutscene, the tape in hand and the letter at dawn, in the story player [R20.8, R20.10]', async () => {
  const { storyHtml } = await import('../src/story/intro.js');
  const html = storyHtml(m2.cutscene.map((id) => ARC_SLIDES[id]), 'The morning');
  for (const id of m2.cutscene) assert.match(html, new RegExp(`data-scene="${ARC_SLIDES[id].scene}"`), id);
  assert.match(html, /Dearest Ada,/);
  assert.match(html, /Miss Ada/);
  assert.equal(ARC_SLIDES.tape.lines.at(-1), 'Ada, I was sent for.');
  assert.ok(ARC_SLIDES.dawnLetter.lines.some((l) => /I do not think it knows what a single one of them means/.test(l)));
  // The letter goes by hand, never down the wire [R20.2a].
  assert.match(ARC_SLIDES.dawnLetter.lines.at(-1), /post myself/);
  for (const id of m2.cutscene) {
    assert.ok(ARC_SLIDES[id].lines.join(' ').length <= 260, `${id}: keep the letter short`);
    for (const line of ARC_SLIDES[id].lines) assert.ok(!line.includes(';'), `${id}: no semicolons`);
  }
});

test('judge: "Morning 2" jumps there with two nights played, solves it, and goes on to Day 3 [R13.3a, R20.10]', () => {
  const g = createGame({ judge: true });
  g.dispatch({ type: 'JUDGE_MORNING', n: 2 });
  assert.equal(g.state.screen, 'morning');
  assert.equal(g.state.morning.n, 2);
  assert.deepEqual(g.state.days.map((d) => d.day), [1, 2]);
  assert.deepEqual(g.dispatch({ type: 'JUDGE_SKIP' }).map((e) => e.type), ['MORNING_SOLVED']);
  assert.deepEqual(g.dispatch({ type: 'MORNING_CUTSCENE' }).map((e) => [e.type, e.skipped]), [['MORNING_CUTSCENE', false]]);
  g.dispatch({ type: 'MORNING_DONE' });
  assert.equal(g.state.screen, 'dayIntro');
  assert.equal(g.state.day, 3);
});

test('judge: the panel has a "Morning 2" button [R13.3a]', async () => {
  const { panelHtml } = await import('../src/judge/judge.js');
  assert.match(panelHtml(), /data-judge="morning-2"><span class="jp-name">Morning 2</);
});

test('story slide 3: the advert is the company\'s own, word for word, with nothing added [R20.2, R17.1]', async () => {
  const { advertScene } = await import('../src/story/slides/advert.js');
  assert.match(advertScene(), /a NIGHT OPERATOR for a relay station/);
  assert.doesNotMatch(advertScene(), /musical ear/);
});

test('morning 2: the marsh grows uneasy: prints that stop at his boots, no birds on the last span, the tenth pole broken above and whole in the water [R20.10]', async () => {
  const { marshScene, marshNearEdge, MARSH_POLES } = await import('../src/story/slides/marsh.js');
  const html = marshScene('t');
  // His prints come from the station side and stop at the boots; none go on into the dyke.
  const prints = [...html.matchAll(/data-at="([\d.-]+) ([\d.-]+)"/g)].map((m) => [+m[1], +m[2]]);
  assert.ok(prints.length > 20, 'a line of prints');
  assert.ok(prints[0][0] < 100, 'from the station side');
  const [lx, ly] = prints.at(-1);
  assert.ok(lx > 930 && lx < 980 && ly > 800 && ly < 835, `the last by the boots: ${lx} ${ly}`);
  for (const [x, y] of prints) assert.ok(x < 820 || y < marshNearEdge(x), `no print in the water: ${x} ${y}`);
  // Starlings on the wire back to the eighth pole, none on the span to the ninth.
  const flocks = [...html.matchAll(/<g class="starlings">([\s\S]*?)<\/g>/g)].map((m) => [...m[1].matchAll(/translate\(([\d.-]+) /g)].map((t) => +t[1]));
  assert.equal(flocks.length, 3);
  const eighth = MARSH_POLES.find((pole) => pole.k === 8);
  const tie8 = eighth.x + eighth.h * 0.2 * 0.62; // where the wire is tied on
  for (const xs of flocks) for (const x of xs) assert.ok(x <= tie8, `a bird back past the eighth pole: ${x}`);
  // Above, the tenth pole is snapped and bowed over; in the dyke's water it stands whole.
  assert.match(html, /<g class="broken-pole">/);
  assert.match(html, /<g clip-path="url\(#t-dyke\)">\s*<!--[^>]*-->\s*<g class="tenth-pole"/);
  // Eight poles back towards the station (the last few beyond the frame, for a wider screen); none fade.
  assert.equal([...html.matchAll(/<g class="far-pole">/g)].length, 8);
  assert.doesNotMatch(html, /data-fade|fog-closing/);
  // Dead trees and scrub out on the right, behind the causeway; the willow on the bank, in front of it.
  assert.ok(html.indexOf('class="marsh-scrub"') < html.indexOf('class="marsh-willow"'));
  assert.ok((html.split('class="marsh-scrub"')[1].split('class="far-poles"')[0].match(/data-tree=/g) ?? []).length >= 8);
  assert.match(html, /class="far-town"/);
  // The causeway's turf, the cart track's ruts, the clutter in the grass, bog cotton, and crows far off;
  // only the ninth pole has a mile post.
  for (const cls of ['turf', 'ruts', 'clutter', 'bog-cotton', 'marsh-crows']) assert.match(html, new RegExp(`class="[^"]*${cls}`), cls);
  assert.doesNotMatch(html, /milepost-8/);
  assert.match(html, /class="heron-fly"/);
  assert.equal(MORNINGS[2].lingerMs, 5500);
});

test('morning 2: the causeway\'s turf is a few paths of blades, none in the water and none at the pole\'s foot, the same every time [R20.10]', async () => {
  const { marshScene, marshNearEdge } = await import('../src/story/slides/marsh.js');
  const html = marshScene('t');
  assert.equal(html, marshScene('t'), 'from seeds');
  const turf = html.split('<g class="turf"')[1].split('</g>')[0];
  const paths = turf.match(/<path /g) ?? [];
  assert.ok(paths.length <= 12, `a dozen paths at most: ${paths.length}`);
  // Each blade a thin filled point, as the reeds are: its foot from M to the last point before Z.
  const bases = [...turf.matchAll(/M([\d.-]+) ([\d.-]+)Q[^Z]* ([\d.-]+) ([\d.-]+)Z/g)].flatMap((m) => [[+m[1], +m[2]], [+m[3], +m[4]]]);
  assert.ok(bases.length / 2 > 4000 && bases.length / 2 < 10000, `blades: ${bases.length / 2}`);
  for (const [x, y] of bases) {
    assert.ok(x <= 820 || y < marshNearEdge(x), `no grass in the dyke: ${x} ${y}`);
    assert.ok(((x - 792) / 110) ** 2 + ((y - 727) / 28) ** 2 >= 1, `bare at the pole's foot: ${x} ${y}`);
  }
});

test('morning 2: each crow flaps in its own time, and only without reduced motion [R20.10, R10.3]', async () => {
  const { marshScene } = await import('../src/story/slides/marsh.js');
  const crows = marshScene('t').split('<g class="marsh-crows"')[1];
  const style = crows.match(/<style>([\s\S]*?)<\/style>/)[1];
  assert.match(style, /^@media \(prefers-reduced-motion: no-preference\)\{/);
  const cycles = [0, 1, 2].map((i) => +style.match(new RegExp(`\\.t-crow${i}-wing\\{animation:t-crow${i}-wing ([\\d.]+)s`))[1]);
  assert.equal(new Set(cycles).size, 3, `three different cycles: ${cycles}`);
  // Two wings each, the right one the left one mirrored, so one rotation flaps both.
  for (const i of [0, 1, 2]) assert.equal(crows.split(`class="t-crow${i}-wing"`).length - 1, 2);
});

test('morning 2: the boots stand on the causeway in the scene, and on the soft bank above the water in the close-up [R20.10]', async () => {
  const { MARSH_FINDS } = await import('../src/story/slides/marsh.js');
  const scene = MARSH_FINDS.boots('s', { ground: false }).body;
  const close = MARSH_FINDS.boots('c').body;
  assert.doesNotMatch(scene, /c-water|s-water/, 'no water under them in the scene');
  assert.match(close, /mask="url\(#c-ground\)"/, 'the bank fades out at its edges');
  assert.match(close, /clip-path="url\(#c-in-water\)"/, 'their reflection only in the water');
});

test('morning 2: the cutscene tape holds WHO, then the three pieces found on the causeway, wet last', () => {
  const things = MORNINGS[2].things;
  const codes = TAPE_PIECES.map(([id]) => things.find((t) => t.id === id).closeUp.gives.code);
  assert.deepEqual(TAPE_SLIDE_PIECES.slice(1), codes);
  assert.equal(TAPE_SLIDE_PIECES[0], '.-- .... ---'); // WHO, in his pencil over it
  const svg = tapeScene();
  assert.match(svg, />W<\/text><text[^>]*>H<\/text><text[^>]*>O<\/text>/); // pencilled on the paper, under its marks
  assert.equal((svg.match(/url\(#tp-wet\)/g) || []).length, 2); // the wet piece and its twisted end
  assert.doesNotMatch(svg, /NaN|undefined/);
  const letter = dawnLetterScene();
  assert.match(letter, /Dearest Ada,/);
  assert.match(letter, /Miss Ada/);
  assert.doesNotMatch(letter, /NaN|undefined/);
});

test('morning: every thing has a sound of its own, and every sound named is one the ambience makes', () => {
  for (const [n, d] of Object.entries(MORNINGS)) {
    const named = [d.riddle.sound, d.riddle.wrongSound, ...d.things.flatMap((t) => [t.sound, t.closeUp.gives?.sound])].filter(Boolean);
    for (const t of d.things) assert.ok(t.sound, `morning ${n}: ${t.id} has a sound`);
    for (const name of named) assert.equal(typeof HANDLING[name], 'function', `morning ${n}: ${name}`);
  }
  for (const name of ['paper', 'scrap', 'wheel']) assert.equal(typeof HANDLING[name], 'function', name); // named in office/morning.js
});
