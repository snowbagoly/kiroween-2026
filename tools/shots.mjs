// Screenshots for checks [design 16]: headless Chrome, always muted, a fresh profile each run.
// Every animation is paused at a set moment before each shot, so two runs give the same pictures.
//
//   npm run shots                       (writes shots/)
//   node tools/shots.mjs [out-dir]      after `npm run build`; ONLY=dawn shoots just the names with "dawn"
//
// Set CHROME to the Chrome binary if it is not in the usual place.
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';

const ROOT = resolve(import.meta.dirname, '..');
const PAGE = join(ROOT, 'dist', 'index.html');
const OUT = resolve(process.argv[2] ?? join(ROOT, 'shots'));
const PORT = 9300 + Math.floor(Math.random() * 500);
const CHROME = process.env.CHROME ?? (process.platform === 'darwin'
  ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
  : 'google-chrome');

// The Judge panel and its welcome card are hidden; `test=1` gives the page hook.
const HIDE_JUDGE = '.judge-panel, .judge-welcome { display: none !important; }';
const g = 'window.__nightShift.game';
// Night Shift Day 3, skipped on to the story telegram with this id.
// `then` runs once it is on the desk (the office is drawn first).
const toStory = (id, then = '') => `${g}.dispatch({ type: 'JUDGE_JUMP_DAY', day: 3, mode: 'night' }); setTimeout(() => { for (let i = 0; i < 20 && !(${g}.state.screen === 'playing' && ${g}.state.message?.id === '${id}'); i++) ${g}.dispatch({ type: 'JUDGE_SKIP' }); ${then} }, 800)`;

const space = "window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space' }))";
// The order [R18.9]: `receive`, `sign`, `list` or `ask` (with a word) in one click. `type(n)` types the first
// n letters of the question in hand (all of them without n); `pick(w)` picks a row of the list.
const order = (step, word = '') => `${g}.dispatch({ type: 'JUDGE_ORDER', step: '${step}'${word ? `, word: '${word}'` : ''} })`;
const type = (n = 99) => `${g}.state.message.letters.slice(0, ${n}).split('').forEach((c) => ${g}.dispatch({ type: 'LETTER', letter: c, t: performance.now() }))`;
const pick = (w) => `${g}.dispatch({ type: 'ORDER_PICK', word: '${w}' })`;

// Morning 1's shots: the date card, the room, close-ups, the lock, the open drawer, the cutscene.
function morningShots() {
  const click = (id) => `document.querySelector('.thing[data-thing="${id}"]').dispatchEvent(new MouseEvent('click', { bubbles: true }))`;
  const space = "window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space' }))";
  // The clock's case opens with the key from the logbook [R20.9]: look at the log, take the key (`take`),
  // and turn it in the case door (`key`).
  const take = `${g}.dispatch({ type: 'MORNING_LOOK', id: 'logbook' }); ${g}.dispatch({ type: 'MORNING_TAKE', item: 'clockKey' })`;
  const key = `${take}; ${g}.dispatch({ type: 'MORNING_UNLOCK', id: 'clock' })`;
  return [
    { name: '21-morning-date', query: '&morning=1', wait: 600, pause: true },
    { name: '22-morning-room', query: '&morning=1', wait: 4500 },
    { name: '23-morning-logbook', query: '&morning=1', setup: `setTimeout(() => ${click('logbook')}, 500)`, wait: 1500 },
    { name: '79-morning-logbook-360', width: 360, height: 800, query: '&morning=1', setup: `setTimeout(() => ${click('logbook')}, 500)`, wait: 1500 },
    { name: '24-morning-coat', query: '&morning=1', setup: `setTimeout(() => ${click('coat')}, 500)`, wait: 1500 },
    { name: '25-morning-record', query: '&morning=1', setup: `setTimeout(() => ${click('record')}, 500)`, wait: 1500 },
    { name: '26-morning-calendar', query: '&morning=1', setup: `setTimeout(() => ${click('calendar')}, 500)`, wait: 1500 },
    { name: '27-morning-lock', query: '&morning=1', setup: `setTimeout(() => ${click('drawer')}, 500)`, wait: 1500 },
    { name: '28-morning-drawer-open', query: '&morning=1', setup: `setTimeout(() => ${g}.dispatch({ type: 'JUDGE_SKIP' }), 500)`, wait: 1500 },
    { name: '28-morning-drawer-open-360', width: 360, height: 800, query: '&morning=1', setup: `setTimeout(() => ${g}.dispatch({ type: 'JUDGE_SKIP' }), 500)`, wait: 1500 },
    { name: '29-morning-lit', query: '&morning=1', setup: `setTimeout(() => document.querySelector('.thing[data-thing="drawer"]').dispatchEvent(new PointerEvent('pointerenter')), 4000)`, wait: 5000 },
    { name: '33-morning-clock', query: '&morning=1', setup: `setTimeout(() => { ${key}; ${click('clock')}; }, 500)`, wait: 1500 },
    { name: '45-morning-clock-unlocking', query: '&morning=1', setup: `setTimeout(() => { ${take}; ${click('clock')}; setTimeout(() => document.querySelector('.cu-unlock').click(), 300); }, 500)`, wait: 2050, pause: true },
    // Opened, then put back and looked at again: no "Turn the key" [R20.9].
    { name: '96-morning-clock-again', query: '&morning=1', setup: `setTimeout(() => { ${take}; ${click('clock')}; setTimeout(() => document.querySelector('.cu-unlock').click(), 300); setTimeout(() => { document.querySelector('.cu-close').click(); ${click('clock')}; }, 2700); }, 500)`, wait: 3600, pause: true },
    { name: '47-morning-clock-opened', query: '&morning=1', setup: `setTimeout(() => { ${take}; ${click('clock')}; setTimeout(() => document.querySelector('.cu-unlock').click(), 300); }, 500)`, wait: 2550, pause: true },
    { name: '46-morning-clock-with-key', query: '&morning=1', setup: `setTimeout(() => { ${take}; ${click('clock')}; }, 500)`, wait: 1500 },
    { name: '42-morning-clock-locked', query: '&morning=1', setup: `setTimeout(() => ${click('clock')}, 500)`, wait: 1500 },
    { name: '43-morning-key-taken', query: '&morning=1', setup: `setTimeout(() => { ${click('logbook')}; setTimeout(() => document.querySelector('.cu-take').click(), 300); }, 500)`, wait: 1500 },
    { name: '39-morning-photo', query: '&morning=1', setup: `setTimeout(() => { ${key}; ${click('clock')}; setTimeout(() => document.querySelector('.cu-behind').click(), 300); }, 500)`, wait: 1800 },
    { name: '40-morning-nudge', query: '&morning=1', setup: `setTimeout(() => ${g}.dispatch({ type: 'MORNING_ANSWER', value: '2710' }), 4000)`, wait: 4600, pause: true },
    { name: '34-morning-galvanometer', query: '&morning=1', setup: `setTimeout(() => ${click('galvanometer')}, 500)`, wait: 1500 },
    { name: '35-morning-key', query: '&morning=1', setup: `setTimeout(() => ${click('key')}, 500)`, wait: 1500 },
    { name: '37-morning-sounder', query: '&morning=1', setup: `setTimeout(() => ${click('sounder')}, 500)`, wait: 1500 },
    { name: '38-morning-line', query: '&morning=1', setup: `setTimeout(() => ${click('wires')}, 500)`, wait: 1500 },
    { name: '44-morning-phonograph-lit', query: '&morning=1', setup: `setTimeout(() => document.querySelector('.thing[data-thing="record"]').dispatchEvent(new PointerEvent('pointerenter')), 4000)`, wait: 5000 },
    { name: '36-morning-sounder-lit', query: '&morning=1', setup: `setTimeout(() => document.querySelector('.thing[data-thing="sounder"]').dispatchEvent(new PointerEvent('pointerenter')), 4000)`, wait: 5000 },
    { name: '30-morning-360', width: 360, height: 800, query: '&morning=1', wait: 4500 },
    { name: '49-cutscene-night', query: '&morning=1&cutscene', wait: 4500 },
    { name: '31-cutscene-logbook', query: '&morning=1&cutscene', setup: `setTimeout(() => ${space}, 1500)`, wait: 6000 },
    { name: '41-cutscene-solved', query: '&morning=1', setup: `${g}.dispatch({ type: 'JUDGE_SKIP' }); ${g}.dispatch({ type: 'MORNING_CUTSCENE' }); setTimeout(() => ${space}, 1500)`, wait: 6000 },
    { name: '32-cutscene-label', query: '&morning=1&cutscene', setup: `setTimeout(() => ${space}, 1500); setTimeout(() => ${space}, 3000)`, wait: 7500 },
    // A letter line that wraps, caught half written: the second row waits for the first [R17.1].
    { name: '48-cutscene-row-by-row', width: 1100, height: 700, query: '&morning=1&cutscene', wait: 9300, pause: true },
  ];
}

// Morning 2's shots [R20.10]: the note over the office, the marsh at mile nine, each close-up, the tape
// riddle (empty, half copied, a nudge, solved), and its two cutscene slides.
function morningTwoShots() {
  const click = (id) => `document.querySelector('.thing[data-thing="${id}"]').dispatchEvent(new MouseEvent('click', { bubbles: true }))`;
  const space = "window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space' }))";
  // Past the date card, then "Follow him" on the note, out onto the marsh.
  const out = "document.querySelector('.morning-date').click(); setTimeout(() => document.querySelector('.cu-close').click(), 900)";
  const then = (ms, js) => `${out}; setTimeout(() => { ${js}; }, ${ms})`;
  const type = (word) => `for (const k of '${word}') document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }))`;
  // The torn tape's three pieces, found: by the lantern, on the broken pole's wire, by the boots.
  const gather = [['lantern', 'tape1'], ['broken', 'tape2'], ['boots', 'tape3']].map(([id, item]) => `${g}.dispatch({ type: 'MORNING_LOOK', id: '${id}' }); ${g}.dispatch({ type: 'MORNING_TAKE', item: '${item}' })`).join('; ');
  return [
    { name: '50-m2-date', query: '&morning=2', wait: 600, pause: true },
    { name: '51-m2-note', query: '&morning=2', setup: "document.querySelector('.morning-date').click()", wait: 2400 },
    // `pause`: the heron is a one-off animation, caught where it is.
    { name: '52-m2-marsh', query: '&morning=2', setup: out, wait: 3800, pause: true },
    ...['posts', 'lantern', 'boots', 'watch', 'testset'].map((id, i) => ({ name: `${53 + i}-m2-${id}`, query: '&morning=2', setup: then(1100, click(id)), wait: 2300, pause: true })),
    // The tenth pole with its scrap taken: "Go back", not the office's "Back to the room" [R20.10].
    { name: '97-m2-broken-taken', query: '&morning=2', setup: then(1100, `${click('broken')}; setTimeout(() => document.querySelector('.cu-take').click(), 300)`), wait: 2600, pause: true },
    { name: '58-m2-tape-copying', query: '&morning=2', setup: then(1100, `${gather}; ${click('testset')}; ${type('ROOMSPI')}`), wait: 2300, pause: true },
    { name: '59-m2-nudge', query: '&morning=2', setup: then(1100, `${gather}; ${g}.dispatch({ type: 'MORNING_ANSWER', value: 'ROOMS' })`), wait: 1900, pause: true },
    // The torn tape with only the scrap from the reeds found; a find's card with its scrap; an ear to the pole.
    { name: '70-m2-tape-torn', query: '&morning=2', setup: then(1100, `${g}.dispatch({ type: 'MORNING_LOOK', id: 'lantern' }); ${g}.dispatch({ type: 'MORNING_TAKE', item: 'tape1' }); ${click('testset')}`), wait: 2300, pause: true },
    { name: '71-m2-scrap-wet', query: '&morning=2', setup: then(1100, click('boots')), wait: 2300, pause: true },
    { name: '72-m2-listen', query: '&morning=2', setup: then(1100, `${click('posts')}; setTimeout(() => document.querySelector('.cu-listen').click(), 300)`), wait: 2300, pause: true },
    { name: '60-m2-tape-solved', query: '&morning=2', setup: then(1100, `${g}.dispatch({ type: 'JUDGE_SKIP' })`), wait: 2300, pause: true },
    { name: '61-m2-watch-lit', query: '&morning=2', setup: then(3200, `document.querySelector('.thing[data-thing="watch"]').dispatchEvent(new PointerEvent('pointerenter'))`), wait: 4000, pause: true },
    { name: '62-m2-marsh-360', width: 360, height: 800, query: '&morning=2', setup: out, wait: 3800, pause: true },
    { name: '63-m2-tape-360', width: 360, height: 800, query: '&morning=2', setup: then(1100, click('testset')), wait: 2300, pause: true },
    // The tenth pole, snapped above and whole in the water.
    { name: '69-m2-broken', query: '&morning=2', setup: then(1100, click('broken')), wait: 2300, pause: true },
    // A screen much wider than the picture: the marsh, the sky and the fog go on past its edges.
    { name: '68-m2-marsh-wide', width: 2400, height: 900, query: '&morning=2', setup: out, wait: 3800, pause: true },
    // The tape taken: the heron lifting off into the fog.
    { name: '67-m2-heron', query: '&morning=2', setup: then(1100, `${g}.dispatch({ type: 'JUDGE_SKIP' }); setTimeout(() => document.querySelector('.cu-close').click(), 600)`), wait: 5000, pause: true },
    { name: '64-cutscene-tape', query: '&morning=2&cutscene', wait: 4500 },
    { name: '65-cutscene-dawn-letter', query: '&morning=2&cutscene', setup: `setTimeout(() => ${space}, 1500)`, wait: 6000 },
  ];
}

// name, page size, extra query, setup (runs in the page), wait before the shot (ms), freeze time (ms).
// A setup may `return` a CSS selector: the shot is taken as soon as it shows, or after `wait`.
const SHOTS = [
  { name: '01-start', wait: 1500, judge: false },
  // The Judge view itself [R13.2, R13.6]: the welcome card, then the panel on Night 2.
  { name: '01-judge-welcome', wait: 1500, showJudge: true },
  // Eleven mistakes: the needle at one life, and the last one held [R13.3d].
  { name: '01-judge-mistakes', showJudge: true, setup: `document.querySelector('[data-judge="w-night-1"]').click();
      let n = 0; const t = setInterval(() => { document.querySelector('[data-judge="mistake"]').click(); if (++n === 11) clearInterval(t); }, 1300);`, wait: 16000 },
  { name: '01-judge-welcome-390', width: 390, height: 844, wait: 1500, showJudge: true },
  // A chapter jumps at once from anywhere: the slides, a cutscene or the epilogue go with no fade [R13.3a].
  { name: '01-judge-jump-from-story', showJudge: true, setup: `document.querySelector('[data-judge="w-story"]').click(); setTimeout(() => document.querySelector('[data-judge="night-2"]').click(), 3000)`, wait: 4500 },
  { name: '01-judge-jump-from-cutscene', showJudge: true, query: '&morning=1&cutscene', setup: `setTimeout(() => document.querySelector('[data-judge="morning-2"]').click(), 2500)`, wait: 4500 },
  { name: '01-judge-jump-from-epilogue', showJudge: true, query: '&epilogue', setup: `setTimeout(() => document.querySelector('[data-judge="gameover"]').click(), 2500)`, wait: 14000 },
  { name: '01-judge-panel', showJudge: true, setup: `document.querySelector('[data-judge="w-night-2"]').click()`, wait: 2500 },
  ...[1, 2, 3, 4, 5, 6].map((n) => ({ name: `02-story-slide-${n}`, query: `&story=${n}`, wait: 4500 })),
  // The letter mid-line on slide 3: the second row must not show before the first is written.
  { name: '17-story-slide-3-writing', query: '&story=3', wait: 6500, pause: true },
  ...[1, 2, 3, 4, 5, 6].map((n) => ({ name: `16-day-story-slide-${n}`, query: `&mode=day&story=${n}`, wait: 4500 })),
  { name: '03-office-day1', setup: `${g}.dispatch({ type: 'JUDGE_JUMP_DAY', day: 1, mode: 'night' })`, wait: 2000 },
  { name: '04-office-late', query: '&dread=0.9', setup: `${g}.dispatch({ type: 'JUDGE_JUMP_DAY', day: 3, mode: 'night' })`, wait: 3000 },
  {
    name: '05-last-warning',
    setup: `${g}.dispatch({ type: 'JUDGE_JUMP_DAY', day: 2, mode: 'night' });
      setTimeout(() => window.__nightShift.lastWarning(), 600); return '.room-window.watched';`,
    wait: 8000,
  },
  // Mid-way through "THE LINE IS DEAD": the words already stand where they stay with the notice [R5.5].
  { name: '06-game-over-typing', setup: `${g}.dispatch({ type: 'JUDGE_JUMP_DAY', day: 1, mode: 'night' }); setTimeout(() => ${g}.dispatch({ type: 'JUDGE_FORCE_GAMEOVER' }), 600)`, wait: 9500 },
  { name: '06-game-over-phone', width: 390, height: 844, setup: `${g}.dispatch({ type: 'JUDGE_JUMP_DAY', day: 1, mode: 'night' }); setTimeout(() => ${g}.dispatch({ type: 'JUDGE_FORCE_GAMEOVER' }), 600)`, wait: 2500, key: '.dead-line' },
  { name: '06-game-over', setup: `${g}.dispatch({ type: 'JUDGE_JUMP_DAY', day: 1, mode: 'night' }); setTimeout(() => ${g}.dispatch({ type: 'JUDGE_FORCE_GAMEOVER' }), 600)`, wait: 2500, key: '.dead-line' },
  // The day card with its date [R9.8]: "Restart this day" after a game over brings it back.
  { name: '90-day-card', setup: `${g}.dispatch({ type: 'JUDGE_JUMP_DAY', day: 2, mode: 'night' }); setTimeout(() => { ${g}.dispatch({ type: 'JUDGE_FORCE_GAMEOVER' }); ${g}.dispatch({ type: 'RESTART_DAY' }); }, 600)`, wait: 2500 },
  { name: '91-day-card-day-shift-360', width: 360, height: 800, setup: `${g}.dispatch({ type: 'JUDGE_JUMP_DAY', day: 3, mode: 'day' }); setTimeout(() => { ${g}.dispatch({ type: 'JUDGE_FORCE_GAMEOVER' }); ${g}.dispatch({ type: 'RESTART_DAY' }); }, 600)`, wait: 2500 },
  { name: '07-dawn', query: '&dawn', wait: 3500 },
  { name: '08-dawn-notice', query: '&dawn', wait: 8000 },
  { name: '09-one-column-360', width: 360, height: 800, setup: `${g}.dispatch({ type: 'JUDGE_JUMP_DAY', day: 1, mode: 'night' })`, wait: 2000 },
  { name: '10-day-shift-desk', setup: `${g}.dispatch({ type: 'JUDGE_JUMP_DAY', day: 1, mode: 'day' })`, wait: 2000 },
  { name: '19-day-shift-rainbow', setup: `${g}.dispatch({ type: 'JUDGE_JUMP_DAY', day: 2, mode: 'day' }); setTimeout(() => window.__nightShift.office().rainbow.show(), 800)`, wait: 6000 },
  { name: '11-day-shift-bird', setup: `${g}.dispatch({ type: 'JUDGE_JUMP_DAY', day: 2, mode: 'day' }); setTimeout(() => window.__nightShift.office().bird.fly(), 800)`, wait: 2100, pause: true },
  { name: '13-day-shift-1920', width: 1920, height: 1080, setup: `${g}.dispatch({ type: 'JUDGE_JUMP_DAY', day: 1, mode: 'day' })`, wait: 2000 },
  { name: '14-day-shift-1100', width: 1100, height: 900, setup: `${g}.dispatch({ type: 'JUDGE_JUMP_DAY', day: 1, mode: 'day' })`, wait: 2000 },
  { name: '15-day-shift-rest', setup: `${g}.dispatch({ type: 'JUDGE_JUMP_DAY', day: 2, mode: 'day' }); setTimeout(() => ${g}.dispatch({ type: 'JUDGE_FORCE_GAMEOVER' }), 600)`, wait: 2500 },
  { name: '12-day-shift-360', width: 360, height: 800, setup: `${g}.dispatch({ type: 'JUDGE_JUMP_DAY', day: 1, mode: 'day' })`, wait: 2000 },
  // The story's telegrams [R20.5a]: Day 3's order in Vane's dark ink, half written down, and the form
  // in the operator's own ink. `toStory` skips Day 3 on to a telegram; letters are then typed in.
  { name: '73-hand-vane', setup: toStory('s3-order', `for (const l of ${g}.state.message.letters.slice(0, 14)) { const s = ${g}.state; ${g}.dispatch({ type: 'HEARD', msgIndex: s.msgIndex, index: s.pos }); ${g}.dispatch({ type: 'LETTER', letter: l, t: performance.now() }); }`), wait: 2600 },
  { name: '74-hand-operator', setup: toStory('s3-still'), wait: 3200, pause: true }, // `pause`: its thought caught mid-fade
  // What the story leaves in the office [R20.9, R20.15]: Vane's notes on the wall from Day 2 (on the wall,
  // held up close, at 360 px) and the letter to Ada on the desk from Day 1.
  { name: '75-notes-day2', setup: `${g}.dispatch({ type: 'JUDGE_JUMP_DAY', day: 2, mode: 'night' })`, wait: 2000 },
  { name: '76-notes-enlarged', setup: `${g}.dispatch({ type: 'JUDGE_JUMP_DAY', day: 2, mode: 'night' }); setTimeout(() => document.querySelector('.office .vane-notes').click(), 800)`, wait: 2000 },
  { name: '77-notes-360', width: 360, height: 800, setup: `${g}.dispatch({ type: 'JUDGE_JUMP_DAY', day: 2, mode: 'night' })`, wait: 2000 },
  { name: '78-letter-day1', setup: `${g}.dispatch({ type: 'JUDGE_JUMP_DAY', day: 1, mode: 'night' })`, wait: 2000 },
  // The order on Day 3 [R18.2 to R18.7]: the sign with the pile lit, the forms laid out with the shining
  // words, the list, "Ask it ...?", the question typed, the zoom and the answers, the wrong question's end.
  { name: '80-order-open', setup: `${order('sign')}; setTimeout(() => window.__nightShift.office().order.pressure(1), 900)`, wait: 7000 },
  { name: '86-order-forms', setup: `${order('sign')}; setTimeout(() => ${g}.dispatch({ type: 'ORDER_PILE_OPEN' }), 900)`, wait: 3000 },
  { name: '86-order-forms-360', width: 360, height: 800, setup: `${order('sign')}; setTimeout(() => ${g}.dispatch({ type: 'ORDER_PILE_OPEN' }), 900)`, wait: 3000 },
  { name: '87-order-list', setup: order('list'), wait: 2500 },
  { name: '88-order-confirm', setup: `${order('list')}; setTimeout(() => ${pick('HOME')}, 900)`, wait: 2500 },
  { name: '89-order-typing', setup: `${order('ask', 'HOME')}; setTimeout(() => ${type(9)}, 900)`, wait: 2500 },
  { name: '81-order-answer', setup: `${order('ask', 'FEEL')}; setTimeout(() => ${type()}, 900)`, wait: 14000, pause: true },
  { name: '82-order-zoom', setup: `${order('ask', 'HOME')}; setTimeout(() => ${type()}, 900)`, wait: 6000, pause: true },
  { name: '83-order-kept', setup: `${order('ask', 'LOVE')}; setTimeout(() => ${type()}, 900)`, wait: 30000, pause: true },
  { name: '85-order-360', width: 360, height: 800, setup: `${order('ask', 'LOVE')}; setTimeout(() => ${type()}, 900)`, wait: 11000, pause: true },
  { name: '90-order-lost-words', setup: `${order('ask', 'TOMORROW')}; setTimeout(() => ${type()}, 900)`, wait: 14000, pause: true },
  { name: '91-order-lost-notice', setup: `${order('ask', 'TOMORROW')}; setTimeout(() => ${type()}, 900)`, wait: 60000, pause: true },
  { name: '84-order-last', setup: `${order('ask', 'LOVE')}; setTimeout(() => { ${type()}; ${g}.dispatch({ type: 'ORDER_STOPPED' }); }, 900)`, wait: 3200, pause: true },
  // The epilogue [R20.11]: `?epilogue` plays it; Space moves on a slide. Each slide with its letter written.
  { name: '86-epilogue-station', query: '&epilogue', wait: 10500 },
  { name: '87-epilogue-mile-nine', query: '&epilogue', setup: `setTimeout(() => ${space}, 1500)`, wait: 8000 },
  { name: '88-epilogue-printed', query: '&epilogue', setup: `setTimeout(() => ${space}, 1500); setTimeout(() => ${space}, 3000)`, wait: 12500 },
  { name: '89-epilogue-360', width: 360, height: 800, query: '&epilogue', setup: `setTimeout(() => ${space}, 1500); setTimeout(() => ${space}, 3000)`, wait: 12500 },
  // Morning 1 [R20.6 to R20.9]: `?morning=1` opens it, `&cutscene` goes straight to its slides.
  ...morningShots(),
  // Morning 2 [R20.10]: `?morning=2`.
  ...morningTwoShots(),
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  if (!existsSync(PAGE)) throw new Error('dist/index.html is missing: run `npm run build` first');
  mkdirSync(OUT, { recursive: true });
  const profile = mkdtempSync(join(tmpdir(), 'nightshift-shots-'));
  const chrome = spawn(CHROME, ['--headless=new', '--no-sandbox', '--mute-audio', `--user-data-dir=${profile}`,
    `--remote-debugging-port=${PORT}`, '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });
  try {
    const cdp = await connect();
    const only = process.env.ONLY;
    for (const shot of SHOTS.filter((x) => !only || x.name.includes(only))) {
      await take(cdp, shot);
      console.log(`wrote ${shot.name}.png`);
    }
    cdp.close();
  } finally {
    chrome.kill();
    await sleep(300);
    rmSync(profile, { recursive: true, force: true });
  }
}

async function connect() {
  let url;
  for (let i = 0; i < 75 && !url; i++) {
    try { url = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find((t) => t.type === 'page')?.webSocketDebuggerUrl; } catch { /* not up yet */ }
    if (!url) await sleep(200);
  }
  if (!url) throw new Error('Chrome did not start');
  const ws = new WebSocket(url);
  await new Promise((r, j) => { ws.addEventListener('open', r); ws.addEventListener('error', j); });
  let id = 0;
  const pending = new Map();
  ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); pending.get(m.id)?.(m); pending.delete(m.id); });
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const evalJs = async (expression) => {
    const r = (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result;
    if (r?.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? 'page error');
    return r?.result?.value;
  };
  return { send, evalJs, close: () => ws.close() };
}

async function take({ send, evalJs }, shot) {
  const { width = 1440, height = 900, query = '', setup = '', wait = 2000, freeze = 60000, judge = true, showJudge = false, key = '', pause = false } = shot;
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 600 });
  const search = judge ? `?judge=1&test=1${query}` : '?test=1';
  await send('Page.navigate', { url: `file://${PAGE}${search}` });
  await sleep(1200);
  await evalJs(`${showJudge ? '' : `document.head.insertAdjacentHTML('beforeend', '<style>${HIDE_JUDGE}</style>'); `}document.fonts.ready.then(() => true)`);
  const waitFor = setup ? await evalJs(`(() => { const r = (() => { ${setup} })(); return typeof r === 'string' ? r : null; })()`) : null;
  if (key) {
    // A key once the line is dead: straight to the notice.
    const end = Date.now() + 10000;
    while (Date.now() < end && !(await evalJs(`!!document.querySelector(${JSON.stringify(key)})`))) await sleep(100);
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter' });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter' });
  }
  if (waitFor) {
    const end = Date.now() + wait;
    while (Date.now() < end && !(await evalJs(`!!document.querySelector(${JSON.stringify(waitFor)})`))) await sleep(100);
  } else {
    await sleep(wait);
  }
  if (process.env.DEBUG) console.log(await evalJs(`JSON.stringify({ screen: ${g}.state.screen, layer: document.querySelector('.card-layer')?.className, hidden: document.querySelector('.card-layer')?.hidden, len: document.querySelector('.card-layer')?.innerHTML.length, disp: getComputedStyle(document.querySelector('.card-layer .card') ?? document.body).display, z: getComputedStyle(document.querySelector('.card-layer')).zIndex, anims: document.getAnimations().map((a) => a.animationName ?? a.transitionProperty).slice(0, 12) })`));
  // Freeze: a looping animation stops at the same moment every run; one that ends (a fade, a line
  // being written) jumps to its end, unless the shot wants it caught mid-way (`pause`).
  await evalJs(`document.getAnimations().forEach((a) => { try {
    if (a.effect?.getComputedTiming().iterations === Infinity) { a.pause(); a.currentTime = ${freeze}; } else if (${pause}) a.pause(); else a.finish();
  } catch {} }); true`);
  await sleep(100);
  const clip = process.env.CLIP ? (([x, y, w, h]) => ({ x, y, width: w, height: h, scale: 3 }))(process.env.CLIP.split(',').map(Number)) : undefined;
  const { data } = (await send('Page.captureScreenshot', { format: 'png', ...(clip ? { clip } : {}) })).result;
  writeFileSync(join(OUT, `${shot.name}.png`), Buffer.from(data, 'base64'));
}

main().catch((e) => { console.error(e.message); process.exit(1); });
