// The office [T32, design 8, R11.2, R11.4, R7.2a, R9.8].
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fitOffice, crossedTo, calendarFor, clockAngles, windOn, woundAngles, officeHtml, OFFICE_WIDTH } from '../src/office/room.js';
import { drawCalendar, drawGalvanometer, galvanometerScale, galvanometerWires, DRAWINGS } from '../src/office/drawings.js';
import { officeNeedleAngle } from '../src/office/galvanometer.js';
import { MORNINGS, VANE_CALENDAR } from '../src/story/arc.js';
import { officeScene } from '../src/story/slides/office.js';
import { buildPage, findExternalLinks } from '../build.mjs';

test('office: by day for Day Shift, with the sunlight, the clouds and the bird; none of it at night [R7.2]', () => {
  const day = officeHtml({ daylight: true });
  assert.match(day, /class="office daylight"/);
  assert.match(day, /class="day-only sunlight"/);
  assert.equal((day.match(/<i><\/i>/g) ?? []).length, 14); // dust in the beam
  assert.doesNotMatch(officeHtml(), /class="office daylight"/);
  const w = DRAWINGS.window({ id: 'w' }).body;
  assert.match(w, /class="day-only window-clouds"/);
  assert.match(w, /class="day-only window-bird"/);
  const css = readFileSync(new URL('../src/css/office.css', import.meta.url), 'utf8');
  assert.match(css, /\.office:not\(\.daylight\) \.day-only \{ display: none; \}/);
  assert.match(css, /\.office\.daylight :is\(\.lamp-glow, \.desk-lamp \.lamp-flame/); // the lamp is not lit by day
});

test('office: scaled to the 900 px design height, one column on narrow screens', () => {
  assert.equal(fitOffice(1050, 800), null);
  assert.equal(fitOffice(360, 740), null);
  const f = fitOffice(1920, 1080);
  assert.equal(f.zoom, 1.2);
  assert.equal(f.width, 1600);
  assert.equal(f.marginTop, 0);
  // A squarer screen: the minimum width decides the scale, with more wall above and desk below.
  const sq = fitOffice(1400, 1400);
  assert.equal(sq.zoom, 1);
  assert.equal(sq.width, OFFICE_WIDTH.min);
  assert.equal(sq.marginTop, 250);
  assert.equal(sq.side, 0);
  // A very wide screen keeps the widest room in the middle; the wall and desk fill the rest.
  const wide = fitOffice(4000, 900);
  assert.equal(wide.width, 4000);
  assert.equal(wide.width - 2 * wide.side, OFFICE_WIDTH.max);
});

test('office: no gradient is sized by a calc() of % and px, which Chrome drops with the whole background [design 8]', () => {
  const css = readFileSync(new URL('../src/css/office.css', import.meta.url), 'utf8');
  const sizes = [...css.matchAll(/gradient\((?:ellipse |circle )?(calc\([^)]*\))/g)].map((m) => m[1]);
  assert.ok(sizes.length >= 6, 'the glows are sized from --room-w');
  for (const size of sizes) assert.ok(!(size.includes('%') && /px|var\(--side\)/.test(size)), size);
  // The wall itself is the slide's wallpaper, by night and by day.
  assert.equal(css.match(/var\(--wallpaper, none\)/g).length, 2);
  assert.match(officeHtml({ daylight: false }), /--wallpaper: url\(/);
  assert.match(officeHtml({ daylight: true }), /--wallpaper: url\(/);
});

test('office: the calendar is crossed off up to the day before (Day 1 is 4 November 1903)', () => {
  assert.equal(crossedTo(1), 3);
  assert.equal(crossedTo(2), 4);
  assert.equal(crossedTo(3), 5);
  const cal = drawCalendar({ crossedTo: 3 }).body;
  assert.match(cal, /November 1903/);
  assert.match(cal, />30</);
  assert.doesNotMatch(cal, />31</);
});

test('office: at night the wall holds Mr Vane\'s October sheet, the same as story slide 6 and Morning 1 [T57, R9.8, R20.9]', () => {
  const vane = drawCalendar(VANE_CALENDAR).body;
  assert.match(vane, /October 1903/);
  const closeUp = MORNINGS[1].things.find((t) => t.id === 'calendar').closeUp;
  assert.equal(drawCalendar(closeUp).body, vane);
  assert.ok(officeScene().includes(vane), 'story slide 6 hangs the same sheet');
  for (const day of [1, 2, 3]) {
    assert.equal(drawCalendar(calendarFor('night', day)).body, vane, `Night ${day}`);
    // Day Shift has no story: November, crossed off up to the day before.
    assert.deepEqual(calendarFor('day', day), { crossedTo: crossedTo(day) });
  }
});

test('office: the wall clock hands for 22:00 and 05:30', () => {
  assert.deepEqual(clockAngles(22 * 60), { hour: 300, minute: 0 });
  assert.deepEqual(clockAngles(5 * 60 + 30), { hour: 165, minute: 180 });
});

test('R9.7: the wall clock winds on past the hour and past midnight, never back a whole turn', () => {
  assert.equal(windOn(null, 22 * 60), 1320);
  assert.equal(windOn(1320 + 59, 23 * 60), 1380); // 22:59 -> 23:00 goes on one minute
  assert.equal(windOn(1439, 0), 1440); // 23:59 -> 00:00 goes on, not back round the dial
  assert.equal(windOn(1440 + 360, 22 * 60), 1440 + 360 - 480); // 06:00 -> 22:00 (a new day) goes back the short way
  assert.deepEqual(woundAngles(1440 + 30), { hour: 735, minute: 8820 }); // 00:30 the next day: same place as clockAngles
  assert.deepEqual(clockAngles(30), { hour: 15, minute: 180 });
});

test('office: the galvanometer dial has one tick per step, 10 or 5', () => {
  const ticks = (s) => (s.match(/<line /g) ?? []).length;
  assert.equal(ticks(galvanometerScale(10)), 11);
  assert.equal(ticks(galvanometerScale(5)), 6);
  assert.match(drawGalvanometer({ steps: 5 }).body, />5</);
});

test('office: the galvanometer\'s wires end at the desk, or loop up behind the board [design 8]', () => {
  assert.match(galvanometerWires(612), / 80 612\.0 M182 .* 180 612\.0$/);
  // With no desk line, both wires come back up above the board's foot (y 198), behind it.
  const ends = galvanometerWires(null).match(/\d+ \d+(?= M|$)/g).map((p) => +p.split(' ')[1]);
  assert.ok(ends.every((y) => y < 198));
  assert.equal((drawGalvanometer().body.match(/class="line-wire"/g) ?? []).length, 2);
});

test('office: the needle is at the top for full lives and against the stop at zero', () => {
  assert.equal(officeNeedleAngle(10, 10), 50);
  assert.equal(officeNeedleAngle(5, 5), 50);
  assert.equal(officeNeedleAngle(1, 10), -40);
  assert.ok(officeNeedleAngle(0, 10) < -50);
  assert.ok(officeNeedleAngle(9, 10) < officeNeedleAngle(10, 10));
});

test('office: every part of the room is in the markup', () => {
  const html = officeHtml({ max: 10 });
  for (const part of ['room-window', 'codebook-spot', 'desk-lamp', 'room-calendar', 'id="key"', 'id="sounder"', 'room-clock', 'galvanometer-slot']) {
    assert.ok(html.includes(part), part);
  }
  for (const name of ['calendar', 'clock', 'window', 'lamp', 'galvanometer', 'key', 'sounder']) {
    assert.ok(html.includes(`data-draw="${name}"`) || name === 'galvanometer', name);
    assert.equal(typeof DRAWINGS[name], 'function', name);
  }
});

test('build: the fonts are inlined and nothing comes from another site', () => {
  const html = buildPage('index.html', 'src/main.js', 'index.html');
  assert.equal((html.match(/data:font\/woff2;base64,/g) ?? []).length, 3);
  assert.doesNotMatch(html, /<link rel="stylesheet"/);
  assert.deepEqual(findExternalLinks(html), []);
  assert.match(html, /\.office \.galvanometer/);
});

test('fonts: each font has its licence beside it', () => {
  for (const f of ['caveat-OFL.txt', 'im-fell-english-sc-OFL.txt', 'special-elite-LICENSE.txt']) {
    assert.ok(readFileSync(new URL(`../fonts/${f}`, import.meta.url), 'utf8').length > 1000, f);
  }
});

test('office by day: the sun patch lies under the window and to the right, and the beam holds both [R7.2a]', async () => {
  const { sunPatch, beamOutline } = await import('../src/office/room.js');
  for (const win of [{ left: 130, top: 45, right: 305, bottom: 260 }, { left: 400, top: 60, right: 560, bottom: 250 }]) {
    const patch = sunPatch(win, 790);
    assert.ok(patch.top >= 790);
    assert.ok((patch.left + patch.right) / 2 > (win.left + win.right) / 2);
    const hull = beamOutline(win, patch);
    const xs = hull.map(([x]) => x);
    const ys = hull.map(([, y]) => y);
    assert.ok(Math.min(...ys) === win.top && Math.max(...ys) === patch.bottom);
    assert.ok(Math.min(...xs) <= win.left && Math.max(...xs) >= patch.right);
    assert.ok(hull.length >= 4 && hull.length <= 8);
  }
});

test('office: an upright phone office is zoomed down to fit the screen, never up [R15.3]', async () => {
  const { fitPhone, isPhoneUpright } = await import('../src/office/room.js');
  assert.equal(isPhoneUpright(390, 844), true);
  assert.equal(isPhoneUpright(844, 390), false);
  const tall = fitPhone(390, 660, () => 900);
  assert.ok(Math.abs(tall.zoom - 660 / 900) < 1e-9);
  assert.ok(Math.abs(tall.height * tall.zoom - 660) < 1e-9);
  assert.ok(Math.abs(tall.width * tall.zoom - 390) < 1e-9);
  assert.equal(fitPhone(390, 844, () => 700).zoom, 1);
});
