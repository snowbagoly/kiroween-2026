// The mornings between the nights [T48, T49, design 16, design 21, R20.6 to R20.9, R20.12, R20.13].
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createMorning, cleanAnswer, wrongThought } from '../src/core/morning.js';
import { MORNINGS, ARC_SLIDES, VANE_NOTES, morningAfter } from '../src/story/arc.js';
import { createGame, FAULT_GRACE_MS } from '../src/core/game.js';
import { defaultData } from '../src/core/settings.js';

const never = () => { const d = defaultData(); d.settings.tutorial = 'never'; return d; };

function playDay(g) {
  g.dispatch({ type: 'CONTINUE' });
  for (let i = 0; i < 5; i++) {
    const m = g.state.message;
    g.dispatch({ type: 'INPUT', t: i * 100000 });
    [...m.letters].forEach((l, j) => g.dispatch({ type: 'LETTER', letter: l, t: i * 100000 + (j + 1) * 1000 }));
    g.dispatch({ type: 'NEXT_MESSAGE' });
  }
}

// A Night Shift run with the story on, past the story offer, at the end of Day 1.
function afterNightOne({ mode = 'night', skipStory = false, judge = false } = {}) {
  const g = createGame({ data: never(), story: true, skipStory: () => skipStory, judge, seed: 5 });
  g.dispatch({ type: 'PICK_MODE', mode });
  if (g.state.screen === 'storyOffer') g.dispatch({ type: 'STORY_CHOICE', choice: 'skip' });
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
  assert.deepEqual(d.riddle, { kind: 'lock', thing: 'drawer', answer: '1411', digits: 4 });
  // The logbook gives the key, the calendar the day [R20.9].
  // The clue chain: the log says it is a date he never forgets, the letter whose and where, the photo when.
  assert.match(thing('logbook').closeUp.lines.at(-1), /the one day I never forget/);
  assert.ok(thing('coat').closeUp.lines.some((l) => /birthday/.test(l) && /photograph/.test(l)));
  assert.deepEqual(thing('clock').closeUp.behind.back, ['M.,', 'her birthday,', '14. XI. 1901']);
  assert.equal(thing('clock').closeUp.behind.kind, 'photo');
  // Her name is never written on anything in the room, only "M." [R20.2].
  assert.ok(!JSON.stringify(d.things).includes('Maud'));
  assert.equal(thing('calendar').closeUp.crossedTo, 27);
  // The clock was wound in his hand every Sunday, the last time after he stopped on the 27th.
  assert.equal(thing('clock').closeUp.lines.at(-1), 'Wound Sun. 1 Nov.');
  assert.deepEqual(thing('drawer').closeUp.opened.lines, VANE_NOTES);
  // The notes are the thing's rules, and below them his last line [R20.9, design 21 "The rules"].
  assert.equal(VANE_NOTES.length, 5);
  assert.match(VANE_NOTES[0], /must answer every call/);
  assert.match(VANE_NOTES[1], /only give back what it has heard/);
  assert.match(VANE_NOTES[2], /only what comes down the wire/);
  assert.match(VANE_NOTES[3], /a question it cannot answer, and it must let you go/);
  assert.match(VANE_NOTES[4], /I have no questions left/);
  // The log finds the rules, the terms are offered on the 26th, and every question he asks, it answers.
  const log = thing('logbook').closeUp.lines.join(' ');
  for (const bit of ['It knew', '26 Oct. It offered terms', 'I have no questions left']) assert.ok(log.includes(bit), bit);
  // He learns the threat (it wires Head Office in his hand while he sleeps), then gets the terms, then asks.
  const at = (bit) => log.indexOf(bit);
  assert.ok(at('I was asleep') > 0 && at('I was asleep') < at('It offered terms'));
  assert.ok(at('It offered terms') < at('Asked it'));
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

test('game: "Go back to bed" skips the riddle and plays the cutscene [R20.8]', () => {
  const g = afterNightOne();
  const ev = g.dispatch({ type: 'MORNING_CUTSCENE' });
  assert.deepEqual(ev.map((e) => [e.type, e.skipped]), [['MORNING_CUTSCENE', true]]);
  g.dispatch({ type: 'MORNING_DONE' });
  assert.equal(g.state.day, 2);
});

test('game: no morning in Day Shift, with the story always skipped, or in Judge mode [R20.1, R20.12, R13.5]', () => {
  for (const opts of [{ mode: 'day' }, { skipStory: true }, { judge: true }]) {
    const g = afterNightOne(opts);
    assert.equal(g.state.screen, 'dayIntro', JSON.stringify(opts));
    assert.equal(g.state.day, 2);
  }
});

test('game: no morning after Night 2 until Morning 2 is built, and "Restart this day" never plays the morning again [R20.13]', () => {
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
  assert.equal(g.state.screen, morningAfter(2) ? 'morning' : 'dayIntro');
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
  assert.match(wrongThought(d, '2710'), /Not the day he stopped/);
  assert.match(wrongThought(d, '27 10'), /Not the day he stopped/);
  assert.match(wrongThought(d, '0111'), /wound the clock/);
  assert.match(wrongThought(d, '1114'), /Month first/);
  assert.match(wrongThought(d, '1901'), /That is the year/);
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
  assert.ok(lastLine.includes('<span class="cu-sr">27 Oct. It has heard every answer. I have no questions left. Locked my notes away.'));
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

test('cutscene: after "Go back to bed" the logbook slide shows the drawer still shut [R20.8]', async () => {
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
