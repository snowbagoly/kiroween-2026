import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cardHtml, statsRows, hudLabel, DAY_INTROS, DAY_DATES, ROSTER } from '../src/ui/screens.js';
import { MORNINGS } from '../src/story/arc.js';
import { crossedTo } from '../src/office/room.js';

const stats = { messages: 5, lettersCorrect: 80, mistakes: 4, accuracy: 95.2, wpm: 4.26, livesLeft: 7, longestStreak: 31 };
const buttons = (html) => [...html.matchAll(/data-action="([^"]+)">([^<]+)</g)].map((m) => m[2]);

test('screens: day intros for Day 2 and Day 3 explain receiving and both [R4.6, R9.5]', () => {
  assert.match(DAY_INTROS[2], /type it/);
  assert.match(DAY_INTROS[3], /send.*receive/);
  assert.match(cardHtml('dayIntro', { day: 2 }), /Day 2/);
});

test('screens: the day card shows the day and its date in November 1903, in every mode [R9.8, T45]', () => {
  const want = { 1: 'Wednesday, 4 November 1903', 2: 'Thursday, 5 November 1903', 3: 'Friday, 6 November 1903' };
  for (const mode of ['night', 'day']) {
    for (const day of [1, 2, 3]) {
      const html = cardHtml('dayIntro', { day, mode });
      assert.match(html, new RegExp(`<h2>Day ${day}</h2><p class="day-date">${want[day]}</p>`));
    }
  }
  // The dates are real 1903 weekdays, and the roster on the start card agrees.
  for (const day of [1, 2, 3]) {
    const d = new Date(Date.UTC(1903, 10, 3 + day));
    assert.equal(DAY_DATES[day], `${d.toLocaleDateString('en-GB', { weekday: 'long', timeZone: 'UTC' })}, ${3 + day} November 1903`);
    assert.ok(ROSTER[day - 1].date.startsWith(DAY_DATES[day].slice(0, 3)) && ROSTER[day - 1].date.includes(` ${3 + day} Nov.`));
    // The calendar on the wall is crossed off up to the day before.
    assert.equal(crossedTo(day), 3 + day - 1);
  }
  // Each morning comes before the next day, on the same date [R20.6].
  assert.equal(MORNINGS[1].date, DAY_DATES[2]);
  assert.equal(MORNINGS[2].date, DAY_DATES[3]);
});

test('screens: message done says sent or received', () => {
  assert.match(cardHtml('messageDone', { role: 'send' }), /Message sent/);
  assert.match(cardHtml('messageDone', { role: 'receive' }), /Message received/);
  assert.deepEqual(buttons(cardHtml('messageDone', {})), []); // the next message starts by itself
  assert.equal(cardHtml('messageDone', { role: 'send', office: true }), ''); // the stamp says it
});

test('screens: stats screen shows every R8.1 number and no rank, with Next day [R8.1, R8.3]', () => {
  const html = cardHtml('dayStats', { day: 1, stats });
  for (const label of ['Messages', 'Letters right', 'Mistakes', 'Accuracy', 'Speed', 'Lives left', 'Longest streak']) assert.ok(html.includes(label), label);
  assert.ok(html.includes('95%') && html.includes('4.3 words per minute'));
  assert.ok(!html.includes('Rank'));
  assert.deepEqual(buttons(html), ['Next day']);
  // In Night Shift after Nights 1 and 2 a morning comes next: "Look around" [R20.6].
  assert.deepEqual(buttons(cardHtml('dayStats', { day: 1, mode: 'night', stats, morningNext: true })), ['Look around']);
  assert.deepEqual(buttons(cardHtml('dayStats', { day: 3, stats })), ['Finish']);
  assert.equal(statsRows(stats).length, 7);
});

test('screens: game over has two buttons [R5.5]', () => {
  assert.deepEqual(buttons(cardHtml('gameOver', { day: 2, mode: 'night' })), ['Restart this day', 'Main menu']);
  assert.deepEqual(buttons(cardHtml('gameOver', { day: 2, mode: 'day' })), ['Restart this day', 'Main menu']);
  // Day Shift sends the operator to the seaside instead of dismissing them.
  const rest = cardHtml('gameOver', { mode: 'day', time: '14:20' });
  assert.match(rest, /A rest is ordered/);
  assert.match(rest, /TOO MANY ERRORS ON THE LINE AT 14:20 STOP/);
  assert.match(rest, /TAKE A WEEK AT THE SEASIDE STOP/);
  assert.doesNotMatch(rest, /RELIEVED OF DUTY/);
  const late = cardHtml('gameOver', { mode: 'day', reason: 'time' });
  assert.match(late, /RELIEF OPERATOR ARRIVED 18:00 STOP/);
  assert.match(late, /TAKE A FEW DAYS BY THE SEA/);
  assert.match(cardHtml('gameOver', { mode: 'night', time: '02:10' }), /OPERATOR RELIEVED OF DUTY/);
});

test('screens: closing shows the run and the best stats', () => {
  const html = cardHtml('closing', { mode: 'night', totals: stats, best: stats });
  assert.ok(html.includes('THREE NIGHTS AT STATION 7 SERVED') && html.includes('Best Night Shift run'));
  assert.ok(!cardHtml('closing', { mode: 'day', totals: stats, best: null }).includes('Best Day Shift run'));
  assert.ok(cardHtml('closing', { mode: 'day', totals: stats, best: null }).includes('THREE DAYS AT STATION 7 SERVED'));
});

test('screens: tutorial dialog buttons [R2.1a]', () => {
  assert.deepEqual(buttons(cardHtml('tutorialDialog')), ['Start tutorial', 'Not now', 'Never']);
  assert.deepEqual(buttons(cardHtml('tutorial', { sheet: { kind: 'press', text: 'x' }, index: 0, total: 5 })), ['Put the sheets away']);
});

test('screens: playing has no card, HUD shows mode and day [R1.2]', () => {
  assert.equal(cardHtml('playing'), '');
  assert.equal(hudLabel('night', 1), 'Night Shift · Day 1');
  assert.equal(hudLabel('day', 3), 'Day Shift · Day 3');
});

test('screens: the end cards are company notices with strips of tape [R8.1, R5.5, R9.7g]', () => {
  const day = cardHtml('dayStats', { day: 1, stats, time: '06:00' });
  assert.match(day, /Marsh &amp; Western Telegraph Co\./);
  assert.match(day, /SHIFT ENDED 06:00 STOP/);
  assert.match(day, /REPORT AGAIN 22:00 TOMORROW/);
  assert.match(cardHtml('dayStats', { day: 3, stats }), /REPORT TO HEAD OFFICE/);
  assert.match(cardHtml('gameOver', { mode: 'night', time: '03:12', stats }), /LINE FROM STATION 7 DEAD AT 03:12/);
  const late = cardHtml('gameOver', { mode: 'night', reason: 'time', stats });
  assert.match(late, /Out of time/);
  assert.match(late, /TELEGRAMS NOT SENT STOP/);
  assert.doesNotMatch(cardHtml('gameOver', { mode: 'day', stats }), /DEAD/);
});

test('screens: the story offer says first day in Day Shift, first night otherwise', () => {
  assert.match(cardHtml('storyOffer', { mode: 'night' }), /Before your first night/);
  assert.match(cardHtml('storyOffer', { mode: 'day' }), /Before your first day/);
  assert.match(cardHtml('storyOffer', {}), /Before your first night/);
});

test('screens: the notice after a wrong question is Head Office\'s question; "Ask again" is for judges [R18.7, R6.3a]', () => {
  const html = cardHtml('orderLost', { day: 3, mode: 'night' });
  assert.match(html, /WHY HAVE YOU NOT REPORTED/);
  assert.match(html, /Night Operator, Station 7/);
  assert.match(html, /Head Office/);
  assert.deepEqual(buttons(html), ['Restart this day', 'Back to the start']);
  assert.deepEqual(buttons(cardHtml('orderLost', { day: 3, judge: true })), ['Restart this day', 'Ask again', 'Back to the start']);
  // The game over offers "Ask again" only to a judge who was typing the question.
  assert.deepEqual(buttons(cardHtml('gameOver', { day: 3, mode: 'night', judge: true, asking: true })), ['Restart this day', 'Ask again', 'Main menu']);
  assert.deepEqual(buttons(cardHtml('gameOver', { day: 3, mode: 'night', judge: false, asking: true })), ['Restart this day', 'Main menu']);
  assert.deepEqual(buttons(cardHtml('gameOver', { day: 3, mode: 'night', judge: true, asking: false })), ['Restart this day', 'Main menu']);
});
