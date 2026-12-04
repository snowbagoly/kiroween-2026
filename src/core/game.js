// Game rules: one state object and one function, dispatch(event) [design 3, design 4].
// Input events change the state; output events go to the bus for UI, audio and the director.
// No browser calls here. The run lives in memory only, so a page reload drops it [R5.6b].
import { buildDay, messagesPerDay, lettersOf, lengthClass } from './messages.js';
import { createLives } from './lives.js';
import { createStats, accuracyOf, wpmOf, updateBest } from './stats.js';
import { createRng } from './rng.js';
import { defaultData } from './settings.js';
import { createDayClock, arrivalTimes, clockTime, startHourFor, NIGHT_MINUTES, realMinutesFor } from './day-clock.js';
import { createLifeDrain, drainsLives } from './idle.js';
import { createMorning } from './morning.js';
import { morningAfter } from '../story/arc.js';
import { createOrder, LAST_TELEGRAM, ORDER_THOUGHTS, questionMessage } from '../director/order.js';

// `waiting`: the desk is empty, the next telegram has not been handed in yet, or the day's work is done
// and the clock runs on to 06:00 [R9.7].
// After a mistake that costs a life, faults in a row within this time are free [R5.4a, design 7].
export const FAULT_GRACE_MS = 3000;

// `order`: the open order on Day 3, after the sign; the clock is held [R18.3]. `orderLost`: the notice after a
// wrong question [R18.7].
export const SCREENS = ['start', 'storyOffer', 'story', 'tutorialDialog', 'tutorial', 'dayIntro', 'playing', 'messageDone', 'waiting', 'order', 'orderLost', 'dayStats', 'morning', 'epilogue', 'gameOver', 'closing'];
export const MODES = ['night', 'day'];
export const LAST_DAY = 3;
const RUN_SCREENS = ['storyOffer', 'story', 'tutorialDialog', 'tutorial', 'dayIntro', 'playing', 'messageDone', 'waiting', 'order', 'orderLost', 'dayStats', 'morning', 'epilogue', 'gameOver'];
// The screens that get TICK events. In `order` they run the order, not the clock.
export const CLOCK_SCREENS = ['playing', 'messageDone', 'waiting', 'order'];
// The tutorial before a day, and its setting: sending before Day 1, receiving before Day 2 [R2.1].
export const TUTORIAL_DAYS = { 1: 'send', 2: 'receive' };
export const TUTORIAL_SETTINGS = { send: 'tutorial', receive: 'tutorialReceive' };

// Sample numbers for Judge jumps (the dawn, the nights before a morning or the epilogue): a good, believable day [R13.3f].
export const SAMPLE_STATS = Object.freeze({
  messages: 5, lettersCorrect: 96, mistakes: 3, longestStreak: 41, activeMs: 4 * 60000, livesLeft: 8,
  accuracy: (96 / 99) * 100, wpm: 96 / 5 / 4,
});

// Adds up the day summaries of a run for the closing screen and best stats.
export function runTotals(days, livesLeft = 0) {
  const sum = (k) => days.reduce((n, d) => n + d[k], 0);
  const lettersCorrect = sum('lettersCorrect');
  const mistakes = sum('mistakes');
  const activeMs = sum('activeMs');
  const accuracy = accuracyOf(lettersCorrect, mistakes);
  const wpm = wpmOf(lettersCorrect, activeMs);
  return {
    messages: sum('messages'), lettersCorrect, mistakes, activeMs, livesLeft,
    longestStreak: days.reduce((n, d) => Math.max(n, d.longestStreak), 0),
    accuracy, wpm,
  };
}

// `data` is the saved data from settings.js. `save(data)` writes it (it does nothing in Judge mode).
// `seed` makes the messages repeatable. `bus` gets every output event.
// `timed`: the game clock runs (TICK events), telegrams arrive at set times and the day ends at 06:00
// [R9.7]. The game always plays timed; without it the messages simply follow each other.
// `mustHear`: a received letter counts only once its signal has played (a HEARD event), so the player
// cannot type ahead by guessing the word.
// `story`: offer the story before a run [R17.6].
export function createGame({ data = defaultData(), save = () => {}, seed = 1, bus = null, judge = false, timed = false, mustHear = false, story = false, tutorialSetting = null } = {}) {
  const rng = createRng(seed);
  // The time on the clock: 22:00 to 06:00 at night, 10:00 to 18:00 in Day Shift.
  const shiftTime = (minutes) => clockTime(minutes, startHourFor(s.mode));
  let saved = data;
  const s = {
    screen: 'start', mode: null, day: 0, messages: [], msgIndex: 0, pos: 0, msgMistakes: 0,
    graceUntil: -Infinity, // faults in a row before this time cost nothing [R5.4a]
    lives: null, stats: null, days: [], checkpoint: null, judge, clock: null, drain: null, done: 0, arrivals: [],
    morning: null, // { n, rules } between two nights [R20.6]
    order: null, // the order on Day 3 (director/order.js), once it is written down [R18]
    orderLives: null, // the lives the player had when the sign came, for Judge's "Ask again" [R18.7]
    carried: [], // what the line carried this run, `{ id, text, from, role, day }`, for the order's answers [R18.4]
    lesson: null, // the tutorial asked about or open, `{ kind, day }`: `day` follows it [R2.1]
  };

  const out = [];
  const emit = (type, payload = {}) => { const e = { type, ...payload }; out.push(e); bus?.emit(type, e); };
  // Leaving the morning screen, by any way (its end, End game, a Judge jump), leaves the morning behind.
  const go = (screen) => { s.screen = screen; if (screen !== 'morning') s.morning = null; emit('SCREEN', { screen }); };
  const setSaved = (next) => { if (next !== saved) { saved = next; save(saved); } };
  const setTutorial = (kind, value) => setSaved({ ...saved, settings: { ...saved.settings, [TUTORIAL_SETTINGS[kind]]: value } });

  const message = () => s.messages[s.msgIndex] ?? null;

  function clearRun() {
    Object.assign(s, { mode: null, day: 0, messages: [], msgIndex: 0, pos: 0, msgMistakes: 0, lives: null, stats: null, days: [], checkpoint: null, morning: null, order: null, carried: [], lesson: null });
  }

  // Day start is the checkpoint [R5.6a]: earlier days are copied; this day starts fresh.
  function startDay(day) {
    s.day = day;
    s.messages = buildDay(day, s.mode, rng);
    s.arrivals = arrivalTimes(s.messages.length, rng);
    s.checkpoint = { day, days: s.days.map((d) => ({ ...d })), messages: s.messages, arrivals: s.arrivals };
    beginDay();
  }

  function beginDay() {
    s.msgIndex = 0;
    s.pos = 0;
    s.msgMistakes = 0;
    s.graceUntil = -Infinity;
    s.order = null;
    s.lesson = null;
    s.carried = s.carried.filter((t) => t.day < s.day); // a jump or a restart never hears a day twice
    s.lives.reset();
    s.stats = createStats();
    s.done = 0;
    s.clock = timed ? createDayClock({ day: s.day, arrivals: s.arrivals, realMinutes: realMinutesFor(s.day, s.mode) }) : null;
    s.drain = timed ? createLifeDrain() : null;
    emit('DAY_STARTED', { day: s.day, lives: s.lives.lives, max: s.lives.max });
    go('dayIntro');
  }

  function startRun(mode) {
    clearRun();
    s.mode = mode;
    s.lives = createLives();
    emit('RUN_STARTED', { mode });
    // The story first; never in Judge mode [R17.6, R13.5].
    if (story && !judge) go('storyOffer');
    else afterStory();
  }

  const afterStory = () => toDay(1);

  // Day 1 and Day 2 may start with their tutorial [R2.1]: the dialog, while its setting asks. In Judge
  // mode it never asks: it plays every time the judge comes to its day, unless they set it to "Never" in
  // Options [R13.5]. `jump`: a Judge chapter, which lands on the first message, not the day's card; after
  // a tutorial the card comes all the same (afterLesson).
  function toDay(day, jump = false) {
    const kind = TUTORIAL_DAYS[day];
    // The Options menu can change the setting during the session, so read it fresh [R2.1, R2.1d].
    const key = TUTORIAL_SETTINGS[kind];
    const on = kind && (tutorialSetting ? tutorialSetting(key) : saved.settings[key]) !== 'never';
    if (on) {
      s.lesson = { kind, day };
      go(judge ? 'tutorial' : 'tutorialDialog');
      return;
    }
    startDay(day);
    if (jump) startMessage();
  }

  // The tutorial is over (or not taken): on to its day's card, as in normal play, even after a Judge
  // chapter, so the day's card still says what the night asks [R9.8, R13.5].
  function afterLesson() {
    startDay(s.lesson.day);
  }

  function endRunToStart() {
    clearRun();
    emit('STOP_SOUND');
    go('start');
  }

  function letter(e) {
    const m = message();
    if (!m || typeof e.letter !== 'string') return;
    // Not heard yet: the letter is ignored, and costs nothing.
    if (mustHear && m.role === 'receive' && s.heard !== s.pos) { emit('LETTER_IGNORED', { index: s.pos }); return; }
    const t = Number(e.t) || 0;
    const expected = m.letters[s.pos];
    if (e.letter.toUpperCase() === expected) {
      if (!m.extra) s.stats.letterOk(t); // Vane's last telegram and the question are not in the stats [R18.6, R18.4a]
      s.graceUntil = -Infinity; // a right letter ends a run of faults
      s.pos += 1; // move on first, so listeners see the new position
      emit('LETTER_OK', { index: s.pos - 1, next: s.pos, letter: expected });
      if (s.pos >= m.letters.length) finishMessage();
      return;
    }
    // Faults in a row are forgiven for a moment [R5.4a]: within FAULT_GRACE_MS of a mistake that cost a
    // life, and with no right letter between, a fault still shows (and a received letter plays again),
    // but costs nothing and is not counted again. After that the next fault costs, and starts a new grace.
    if (t < s.graceUntil) { emit('LETTER_WRONG', { index: s.pos, expected, got: e.letter, free: true }); return; }
    // Vane's last telegram: a wrong letter is simply not taken, with no mark, no fault and no life lost:
    // the night is over [R18.6]. The order's question is another matter: a wrong letter costs a life,
    // and is not in the stats [R18.4a].
    if (m.extra && !m.question) { emit('LETTER_IGNORED', { index: s.pos }); return; }
    s.graceUntil = t + FAULT_GRACE_MS;
    if (!m.question) s.stats.mistake(t);
    s.msgMistakes += 1;
    const { lives, dead } = s.lives.loseLife();
    emit('LETTER_WRONG', { index: s.pos, expected, got: e.letter });
    emit('LIFE_LOST', { lives, max: s.lives.max });
    if (dead && s.infinite) {
      // Judge "Infinite lives": the needle stops at the last step, never game over [R13.3d].
      emit('LIVES_SET', { lives: s.lives.set(1), max: s.lives.max });
      return;
    }
    if (dead) {
      emit('GAME_OVER', { day: s.day });
      go('gameOver');
    }
  }

  // What the order knows of the line: every telegram it carried this run, and the last one sent [R18.4].
  const heard = () => ({ telegrams: s.carried, lastSent: s.carried.findLast((t) => t.role === 'send')?.text ?? '' });
  const carry = (m) => s.carried.push({ id: m.id, text: m.text, from: m.from ?? '', role: m.role, day: s.day });
  // The day's work: the messages that count, not Vane's last telegram.
  const workCount = () => s.messages.filter((m) => !m.extra).length;

  function finishMessage() {
    const m = message();
    if (m?.question) { askQuestion(); return; }
    if (m?.extra) {
      // Vane's last telegram is sent: not one of the 5, no stats, no lives [R18.6]. The dawn follows.
      s.order?.sent();
      emit('MESSAGE_DONE', { index: s.msgIndex, mistakes: s.msgMistakes, extra: true });
      emit('ORDER_DONE');
      go('messageDone');
      return;
    }
    carry(m);
    s.done += 1;
    s.stats.messageDone();
    const { lives, refilled } = s.lives.messageDone(s.msgMistakes === 0);
    emit('MESSAGE_DONE', { index: s.msgIndex, mistakes: s.msgMistakes });
    if (refilled) emit('LIFE_REFILLED', { lives, max: s.lives.max });
    // The finished form goes on the pile on the desk, every night [R18.1a].
    if (s.mode === 'night') emit('PILE_ADD', { id: m.id, text: m.text, role: m.role, to: m.to, from: m.from });
    // The order is written down: its sign comes once the day's work is done [R18.1, R18.2].
    if (m.order && s.mode === 'night' && !s.order) {
      s.order = createOrder({ seed: Math.floor(rng() * 2 ** 31) });
      s.order.given();
      emit('ORDER_GIVEN', { index: s.msgIndex });
    }
    go('messageDone');
  }

  function nextMessage() {
    s.msgIndex += 1;
    s.heard = -1;
    s.pos = 0;
    s.msgMistakes = 0;
    s.graceUntil = -Infinity;
    if (s.clock) {
      // The next telegram is on the spike, or not handed in yet, or the work is done [R9.7c].
      if (s.msgIndex < s.clock.arrived) { emit('MESSAGE_STARTED', { index: s.msgIndex, message: message() }); go('playing'); }
      else { emit('DESK_EMPTY', { allDone: s.done >= workCount() }); go('waiting'); }
      return;
    }
    if (s.msgIndex < s.messages.length) {
      emit('MESSAGE_STARTED', { index: s.msgIndex, message: message() });
      go('playing');
      return;
    }
    endDay();
  }

  function endDay() {
    const summary = s.stats.summary(s.lives.lives);
    s.days.push({ day: s.day, ...summary });
    emit('DAY_ENDED', { day: s.day, stats: summary });
    go('dayStats');
  }

  // Lives lost with no mistake: idling, or the late drain [R9.7f, R9.7h]. They break the clean streak,
  // but are not counted as mistakes in the statistics.
  function drainLife(kind) {
    if (s.screen === 'playing') s.msgMistakes += 1;
    const { lives, dead } = s.lives.loseLife();
    emit(kind === 'idle' ? 'IDLE_LIFE_LOST' : 'LATE_LIFE_LOST', { lives, max: s.lives.max });
    emit('LIFE_LOST', { lives, max: s.lives.max, kind });
    if (dead && s.infinite) { emit('LIVES_SET', { lives: s.lives.set(1), max: s.lives.max }); return false; }
    if (dead) { emit('GAME_OVER', { day: s.day, reason: 'lives' }); go('gameOver'); return true; }
    return false;
  }

  function arrived(e) {
    emit('ARRIVED', { index: e.index, at: shiftTime(e.at), waiting: Math.max(0, s.clock.arrived - s.done - (s.screen === 'waiting' ? 0 : 1)) });
    if (s.screen === 'waiting' && s.msgIndex === e.index) startMessage();
  }

  // The order holds the clock, idling and the late drain from the moment the day's work is done until
  // Vane's last telegram is sent [R18.3, R18.6].
  const orderHolds = () => {
    const p = s.order?.phase;
    return p === 'open' || p === 'failing' || p === 'lost' || p === 'last' || (p === 'given' && s.done >= workCount());
  };

  // What the order says, as output events [design 19].
  function emitOrder(ev) {
    if (ev.type === 'sign') { s.orderLives = s.lives.lives; emit('ORDER_SIGN', { advert: ev.advert, thought: ev.thought }); go('order'); }
    else if (ev.type === 'pile') emit('ORDER_PILE', { open: ev.open, step: ev.step, found: ev.found, rows: ev.rows ?? null });
    else if (ev.type === 'word') emit('ORDER_WORD', { word: ev.word, key: ev.key, found: ev.found });
    else if (ev.type === 'list') emit('ORDER_LIST', { rows: ev.rows });
    else if (ev.type === 'pick') emit('ORDER_PICK', { word: ev.word, question: ev.question });
    else if (ev.type === 'back') emit('ORDER_BACK', { rows: ev.rows });
    else if (ev.type === 'typing') toTyping(ev);
    else if (ev.type === 'asked') emit('ORDER_ASKED', { word: ev.word, question: ev.question });
    else if (ev.type === 'kept') emit('ORDER_KEPT', { question: ev.question, attempts: ev.attempts, thought: ev.thought, relief: ORDER_THOUGHTS.free });
    else if (ev.type === 'lost') emit('ORDER_ANSWER', { word: ev.word, question: ev.question, text: ev.answer, lines: ev.lines });
    else if (ev.type === 'retry') emit('ORDER_RETRIED', { rows: ev.rows, found: ev.found });
  }

  function orderTick(ms) {
    for (const ev of s.order.tick(ms, { allDone: s.done >= workCount() })) emitOrder(ev);
    if (s.order.phase === 'open') emit('ORDER_TICK', { openMs: s.order.state.openMs, pressure: s.order.state.pressure });
  }

  // "Yes": the question is the message in hand, typed through the usual send path [R18.4a, design 19].
  function toTyping(ev) {
    const q = questionMessage(ev.word);
    const m = { ...q, letters: lettersOf(q.text), length: lengthClass(q.text) };
    s.messages = [...s.messages.filter((x) => !x.question), m];
    s.msgIndex = s.messages.length - 1;
    emit('ORDER_TYPING', { word: ev.word, question: ev.question });
    startMessage();
  }

  // The last letter of the question is typed: it is sent, and the thing answers [R18.5].
  function askQuestion() {
    if (!s.order) return;
    for (const ev of s.order.asked(heard())) emitOrder(ev);
    go('order');
  }

  // Judge mode only: "Ask again" goes back to the list, the lives as they were at the sign [R18.7].
  function retryOrder() {
    if (!judge || !s.order || !['lost', 'open'].includes(s.order.phase)) return;
    s.messages = s.messages.filter((m) => !m.question);
    s.msgIndex = s.messages.length - 1;
    s.pos = 0;
    s.msgMistakes = 0;
    if (s.orderLives !== null) emit('LIVES_SET', { lives: s.lives.set(s.orderLives), max: s.lives.max });
    for (const ev of s.order.retry()) emitOrder(ev);
    go('order');
  }

  // It has given back all it heard and stopped dead: Vane's last telegram is handed in [R18.6].
  function lastTelegram() {
    const m = { ...LAST_TELEGRAM, letters: lettersOf(LAST_TELEGRAM.text), length: lengthClass(LAST_TELEGRAM.text) };
    s.messages = [...s.messages, m];
    s.msgIndex = s.messages.length - 1;
    emit('ORDER_LAST', { message: m });
    startMessage();
  }

  // One step of real time while a day runs.
  function tick(e) {
    const c = s.clock;
    if (!c) return;
    if (s.order && orderHolds()) { orderTick(e.ms); return; }
    const inHand = s.screen === 'playing' || s.screen === 'messageDone';
    for (const ev of c.tick(e.ms, { inHand, done: s.done, hold: !!s.infinite })) {
      if (ev.type === 'ARRIVED') arrived(ev);
      else if (ev.type === 'DAWN') { emit('DAWN', { at: shiftTime(c.minutes) }); endDay(); return; }
      else if (ev.type === 'TIME_UP') {
        emit('GAME_OVER', { day: s.day, reason: 'time' });
        go('gameOver');
        return;
      }
    }
    const waiting = Math.max(0, c.arrived - s.done - (inHand ? 1 : 0));
    emit('CLOCK', { minutes: c.minutes, time: shiftTime(c.minutes), progress: c.progress, waiting });
    const lost = s.drain.tick(e.ms, {
      on: drainsLives(s.mode) && c.started,
      // Listening takes the time it takes: idling only counts on messages to send [R9.7f].
      waiting: s.screen === 'playing' && message()?.role !== 'receive',
      minutes: c.minutes,
      allDone: s.done >= workCount(),
    });
    for (const kind of lost) if (drainLife(kind)) return;
  }

  // The story between the nights and after the last: Night Shift only [R20.1, R20.12, R20.11]. Judge
  // mode keeps it too, so a judge who plays on from a night goes into its morning, and from Night 3 into
  // the epilogue [R13.5]. A morning is played only once it is built (story/arc.js).
  const storyOn = () => story && s.mode === 'night';

  // The morning after night `n` [R20.6]. The next day's checkpoint is taken after it, so "Restart this
  // day" never plays it again [R20.13].
  function startMorning(n) {
    s.morning = { n, rules: createMorning(morningAfter(n)) };
    emit('MORNING_STARTED', { n });
    go('morning');
  }

  function nextDay() {
    if (s.day < LAST_DAY) {
      if (storyOn() && morningAfter(s.day)) startMorning(s.day);
      else toDay(s.day + 1);
      return;
    }
    const totals = runTotals(s.days, s.lives.lives);
    setSaved(updateBest(saved, s.mode, totals));
    emit('RUN_FINISHED', { mode: s.mode, totals, best: saved.best[s.mode] });
    // Night Shift ends the story with the epilogue, then the closing notice [R20.11, R8.3].
    go(storyOn() ? 'epilogue' : 'closing');
  }

  // ---- Kiroween Judge mode [design 13, R13.3] ----------------------------
  // Cheats are extra events. They work on any screen, but only when the game was made with
  // `judge: true`; normal play ignores them [R13.8]. Nothing here saves [R13.5].

  // Judge cheats may need a run that does not exist yet (from the start screen or the welcome card).
  function ensureRun(mode = 'night') {
    if (s.mode) return;
    s.mode = MODES.includes(mode) ? mode : 'night';
    s.lives = createLives();
    s.stats = createStats();
    emit('RUN_STARTED', { mode: s.mode, judge: true });
  }

  function startMessage() {
    s.heard = -1;
    s.pos = 0;
    s.msgMistakes = 0;
    s.graceUntil = -Infinity;
    emit('MESSAGE_STARTED', { index: s.msgIndex, message: message() });
    go('playing');
  }

  function restartDay() {
    if (!s.checkpoint) return;
    s.days = s.checkpoint.days.map((d) => ({ ...d }));
    s.messages = s.checkpoint.messages;
    s.arrivals = s.checkpoint.arrivals ?? s.arrivals;
    emit('DAY_RESTARTED', { day: s.day });
    beginDay();
  }

  const inRun = () => s.mode !== null && RUN_SCREENS.concat('closing').includes(s.screen);

  const judgeHandlers = {
    // Day 1, 2, 3, 'epilogue' or 'closing', in one click. Lands on the first message, not the intro card.
    // The epilogue is Night Shift's alone [R20.11].
    JUDGE_JUMP_DAY(e) {
      if (e.day === 'epilogue') e = { ...e, mode: 'night' };
      ensureRun(e.mode ?? s.mode ?? 'night');
      if ((e.mode === 'night' || e.mode === 'day') && s.mode !== e.mode) {
        s.mode = e.mode; // the demo starts in Day Shift even if a Night Shift run is open
        s.lives = createLives();
        s.days = []; // the other mode's days never count in this one's totals
        emit('MODE_CHANGED', { mode: s.mode, day: s.day });
      }
      if (e.day === 'closing' || e.day === 'epilogue') {
        s.order = null; // a run that is over has no order open [R18]
        if (!s.days.length) s.days = [1, 2, 3].map((day) => ({ day, ...SAMPLE_STATS }));
        const totals = runTotals(s.days, s.lives.lives);
        emit('RUN_FINISHED', { mode: s.mode, totals, best: totals });
        s.day = LAST_DAY;
        go(e.day);
        return;
      }
      const day = Math.min(LAST_DAY, Math.max(1, Math.round(Number(e.day) || 1)));
      s.days = s.days.filter((d) => d.day < day);
      // `teach`: the panel's chapters, where Night 1 and Night 2 start with their tutorial once a visit [R13.5].
      if (e.teach) { toDay(day, true); return; }
      startDay(day);
      startMessage();
    },
    // Night Shift and Day Shift switch, keeping the day (no panel button: tests and `?mode=day`) [design 13]. The day's messages are rebuilt,
    // so Day Shift never keeps a strange one. Lives stay as they are.
    JUDGE_SET_MODE(e) {
      if (e.mode !== 'night' && e.mode !== 'day') return;
      if (!s.mode) { ensureRun(e.mode); startDay(1); startMessage(); return; }
      if (s.mode === e.mode) return;
      // The order is Night Shift's alone: switching drops it, and the open order goes back to the desk [R18.8].
      const ordering = s.screen === 'order' || !!message()?.extra;
      s.order = null;
      s.mode = e.mode;
      const keep = s.msgIndex;
      s.messages = buildDay(s.day || 1, s.mode, rng);
      s.msgIndex = Math.min(keep, s.messages.length - 1);
      emit('MODE_CHANGED', { mode: s.mode, day: s.day });
      emit('LIVES_SET', { lives: s.lives.lives, max: s.lives.max });
      if (ordering) { s.msgIndex = s.messages.length - 1; nextMessage(); } // the day's work is done: on to the dawn
      else if (s.screen === 'playing' || s.screen === 'messageDone') startMessage();
      else go(s.screen);
    },
    // Puts a chosen message on the desk now (demo reel, "strange message" button).
    JUDGE_SET_MESSAGE(e) {
      ensureRun(s.mode ?? 'night');
      if (!s.day) { startDay(1); }
      const text = String(e.text ?? '').toUpperCase().replace(/[^A-Z ]/g, '').trim();
      if (!lettersOf(text)) return;
      const strange = !!e.strange && s.mode !== 'day';
      const m = {
        id: `judge-${s.msgIndex}`, day: s.day, kind: 'either', text, strange, abbreviations: false,
        role: e.role === 'receive' || e.role === 'send' ? e.role : message()?.role ?? 'send',
        letters: lettersOf(text), length: lengthClass(text),
      };
      // In place of the message in hand, or as one, where there is none (after the closing notice).
      s.messages = [...s.messages];
      s.messages[s.msgIndex] = m;
      startMessage();
    },
    JUDGE_SKIP() {
      // "Skip the tutorial": on to its night [R13.5].
      if (s.screen === 'tutorial') { afterLesson(); return; }
      // A desk tool starts the night as a first press does, or a night worked only with the panel would
      // never run on to the dawn [R9.7a].
      if (['playing', 'messageDone', 'waiting'].includes(s.screen)) s.clock?.start();
      // In a morning, "Type it correctly" and "Skip" solve the riddle [R13.3a, R20].
      if (s.screen === 'morning') { if (s.morning.rules.solve()) emit('MORNING_SOLVED', { n: s.morning.n, judge: true }); return; }
      // Vane's last telegram is sent, not skipped past: the order must end for the dawn to come [R18.6].
      if (s.screen === 'playing' && message()?.extra) finishMessage();
      else if (s.screen === 'playing') {
        // A skipped message counts as done, in the stats, on the pile and for the order's sign [R13.3c, R18.9].
        s.pos = message().letters.length;
        finishMessage();
        if (s.screen === 'messageDone') nextMessage();
      } else if (s.screen === 'messageDone') nextMessage();
      else if (s.screen === 'waiting' && s.clock && s.msgIndex < s.messages.length) for (const ev of s.clock.bring(s.msgIndex)) arrived(ev);
      // "Skip to dawn": the work is done, so the clock goes to 06:00 and the dawn comes now, with the
      // night's own numbers. Not on Night 3, where the order comes instead [R13.3c, R9.9].
      else if (s.screen === 'waiting' && s.clock && s.done >= workCount() && !s.order) {
        s.clock.toDawn();
        emit('CLOCK', { minutes: NIGHT_MINUTES, time: shiftTime(NIGHT_MINUTES), progress: 1, waiting: 0 });
        emit('DAWN', { at: shiftTime(NIGHT_MINUTES) });
        endDay();
      }
    },
    // "Mark as done" [R13.3c]: the message in hand is written out in full and stamped, as if keyed or typed to
    // the end, and stays on the desk for its stamp; the next one comes by itself, as in play. It counts as
    // done, in the stats, on the pile and for the order's sign [R18.9].
    JUDGE_FINISH() {
      if (s.screen !== 'playing' || !message()) return;
      s.clock?.start(); // as JUDGE_SKIP [R9.7a]
      const from = s.pos;
      s.pos = message().letters.length;
      if (!message().extra) s.stats.written(s.pos - from); // in the numbers, as typed [R13.3c]
      emit('JUDGE_FILLED', { from, next: s.pos });
      finishMessage();
    },
    JUDGE_LIVES(e) {
      if (!s.lives || s.screen === 'morning' || s.screen === 'epilogue') return; // no lives in a morning or the epilogue [R20.6, R20.11]
      if (e.op === '-1') {
        const { lives, dead } = s.lives.loseLife();
        emit('LIFE_LOST', { lives, max: s.lives.max });
        if (dead && s.infinite) emit('LIVES_SET', { lives: s.lives.set(1), max: s.lives.max });
        else if (dead && inRun()) { emit('GAME_OVER', { day: s.day }); go('gameOver'); }
        return;
      }
      const n = e.op === 'full' ? s.lives.max : s.lives.lives + 1;
      emit('LIVES_SET', { lives: s.lives.set(n), max: s.lives.max });
    },
    JUDGE_INFINITE(e) { s.infinite = !!e.on; },
    JUDGE_FORCE_GAMEOVER() {
      if (s.screen === 'morning' || s.screen === 'epilogue') return; // no game over in a morning or the epilogue: the run is over [R20.6, R20.11]
      ensureRun(s.mode ?? 'night');
      if (!s.day) startDay(1);
      emit('GAME_OVER', { day: s.day });
      go('gameOver');
    },
    // The dawn at once [R13.3a, R9.9]: the day's work counts as done, the clock reads 06:00, the dawn
    // plays, then the notice with sample numbers. Only while a day is on the desk.
    JUDGE_DAWN() {
      if (!['playing', 'messageDone', 'waiting'].includes(s.screen)) return;
      s.done = s.messages.length;
      s.clock?.toDawn();
      emit('DESK_EMPTY', { allDone: true });
      emit('CLOCK', { minutes: NIGHT_MINUTES, time: shiftTime(NIGHT_MINUTES), progress: 1, waiting: 0 });
      emit('DAWN', { at: shiftTime(NIGHT_MINUTES) });
      const stats = { ...SAMPLE_STATS, livesLeft: s.lives.lives };
      s.days = s.days.filter((d) => d.day !== s.day).concat({ day: s.day, ...stats });
      emit('DAY_ENDED', { day: s.day, stats, sample: true });
      go('dayStats');
    },
    // The order in one click [R18.9]: `receive` starts Day 3 on its first message, `sign` opens it
    // at once with the day's work done and the six forms on the pile, `list` finds all four words, `ask`
    // picks the question of `word` (LOVE if none) and puts it on the desk to be typed.
    JUDGE_ORDER(e) {
      const toDay3 = () => {
        ensureRun('night');
        if (s.mode !== 'night') { s.mode = 'night'; s.lives = createLives(); emit('MODE_CHANGED', { mode: s.mode, day: s.day }); }
        s.days = s.days.filter((d) => d.day < 3);
        startDay(3);
      };
      // The messages before `i` count as done and carried, and lie on the pile.
      const doneTo = (i) => {
        s.clock?.start();
        if (i > 0) s.clock?.bring(Math.min(i, s.clock ? s.messages.length - 1 : i));
        for (let k = s.done; k < i; k++) {
          const m = s.messages[k];
          carry(m);
          emit('PILE_ADD', { id: m.id, text: m.text, role: m.role, to: m.to, from: m.from });
        }
        s.done = i;
        s.msgIndex = i;
      };
      // Day 3 from its first message: nothing is skipped behind the judge's back. "Skip" counts a message as
      // done and puts its form on the pile, so the pile only holds what the judge went through [R18.9].
      if (e.step === 'receive') {
        toDay3();
        startMessage();
        return;
      }
      if (!['sign', 'list', 'ask'].includes(e.step)) return;
      if (s.order?.phase !== 'open') {
        if (s.order && s.order.phase !== 'given') return; // already kept or lost: once a run [R18.8]
        if (!(s.mode === 'night' && s.day === 3 && s.messages.some((m) => m.order))) toDay3();
        doneTo(workCount());
        emit('DESK_EMPTY', { allDone: true });
        s.order ??= createOrder({ seed: Math.floor(rng() * 2 ** 31) });
        s.order.given();
        for (const ev of s.order.open()) emitOrder(ev);
      }
      if (e.step === 'sign' || s.order.step === 'typing') return;
      if (s.screen !== 'order') go('order');
      for (const ev of s.order.findAll()) emitOrder(ev);
      if (e.step === 'ask') {
        for (const ev of s.order.choose(String(e.word ?? 'LOVE').toUpperCase())) emitOrder(ev);
        for (const ev of s.order.confirm()) emitOrder(ev);
      }
    },
    // A morning in one click [R13.3a, R20]: the nights before it count as played, with sample numbers.
    JUDGE_MORNING(e) {
      const n = Math.round(Number(e.n) || 1);
      if (!morningAfter(n)) return;
      ensureRun('night');
      if (s.mode !== 'night') { s.mode = 'night'; s.lives = createLives(); emit('MODE_CHANGED', { mode: s.mode, day: s.day }); }
      const played = s.days.filter((d) => d.day <= n);
      s.days = Array.from({ length: n }, (_, i) => played.find((d) => d.day === i + 1) ?? { day: i + 1, ...SAMPLE_STATS });
      s.day = n;
      startMorning(n);
    },
    // The story from its first slide [R13.3g]; at its end Day 1 starts, as in a new run.
    JUDGE_STORY() {
      ensureRun(s.mode ?? 'night');
      go('story');
    },
    // The statistics screen with sample numbers (no panel button: tests only) [design 13].
    JUDGE_SHOW_STATS() {
      ensureRun(s.mode ?? 'night');
      if (!s.day) startDay(1);
      const stats = { ...SAMPLE_STATS, livesLeft: s.lives.lives };
      s.days = s.days.filter((d) => d.day !== s.day).concat({ day: s.day, ...stats });
      emit('DAY_ENDED', { day: s.day, stats, sample: true });
      go('dayStats');
    },
  };

  const handlers = {
    start: {
      PICK_MODE(e) {
        if (!MODES.includes(e.mode)) return;
        startRun(e.mode);
      },
    },
    storyOffer: {
      STORY_CHOICE(e) { if (e.choice === 'read') go('story'); else afterStory(); },
    },
    story: { STORY_DONE: afterStory },
    tutorialDialog: {
      TUTORIAL_CHOICE(e) {
        if (e.choice === 'start') go('tutorial');
        else if (e.choice === 'notnow') afterLesson();
        else if (e.choice === 'never') { setTutorial(s.lesson.kind, 'never'); afterLesson(); }
      },
    },
    tutorial: {
      // Finished or "Put the sheets away": only this tutorial's setting [R2.1d]. Judge mode keeps no setting.
      TUTORIAL_DONE() { if (!judge) setTutorial(s.lesson.kind, 'never'); afterLesson(); },
    },
    dayIntro: {
      CONTINUE() {
        emit('MESSAGE_STARTED', { index: s.msgIndex, message: message() });
        go('playing');
      },
    },
    playing: {
      INPUT(e) {
        if (!message()?.question) s.stats.input(Number(e.t) || 0); // the order's question is not in the stats [R18.4a]
        s.clock?.start(); // the first press or typed letter starts the clock [R9.7a]
        s.drain?.input();
      },
      LETTER: letter,
      TICK: tick,
      // The current received letter has been played once [R4.2].
      HEARD(e) { if (e.msgIndex === s.msgIndex && e.index === s.pos) s.heard = s.pos; },
    },
    messageDone: { NEXT_MESSAGE: nextMessage, TICK: tick },
    waiting: { TICK: tick },
    // The open order [R18.3, R18.4]: the pile, the words, the list, "Ask it ...?" Nothing here costs a life,
    // and nothing is typed until "Yes" puts the question on the desk (the `playing` screen).
    order: {
      TICK: tick,
      ORDER_PILE_OPEN() { for (const ev of s.order.openPile()) emitOrder(ev); },
      ORDER_PILE_CLOSE() { for (const ev of s.order.closePile()) emitOrder(ev); },
      ORDER_WORD(e) { for (const ev of s.order.word(e.word)) emitOrder(ev); },
      ORDER_PICK(e) { for (const ev of s.order.choose(e.word)) emitOrder(ev); },
      ORDER_BACK() { for (const ev of s.order.back()) emitOrder(ev); },
      ORDER_CONFIRM() { for (const ev of s.order.confirm()) emitOrder(ev); },
      // It could not answer, and the room has come back: the operator is free. The needle swings back
      // to full and the night lets go, before Vane's last telegram [R18.6].
      ORDER_RELIEF() {
        if (s.order.phase !== 'failing') return;
        emit('LIVES_SET', { lives: s.lives.set(s.lives.max), max: s.lives.max });
        emit('ORDER_RELIEF');
      },
      // The scene has played the failed answer to the end [R18.6].
      ORDER_STOPPED() { if (s.order.stopped()) lastTelegram(); },
      // The scene has played the wrong question's end: the notice comes [R18.7].
      ORDER_LOST_DONE() { if (s.order.phase === 'lost') { emit('ORDER_LOST'); go('orderLost'); } },
    },
    dayStats: { NEXT_DAY: nextDay },
    // Looking around, the riddle, then the cutscene; at its end, the next night [R20.7, R20.8].
    morning: {
      MORNING_LOOK(e) { if (s.morning.rules.look(e.id)) emit('MORNING_LOOKED', { id: e.id }); },
      // Taking a thing found in a close-up, such as the clock key in the logbook [R20.9].
      MORNING_TAKE(e) { if (s.morning.rules.take(e.item)) emit('MORNING_TAKEN', { item: e.item }); },
      // Unlocking a thing with an item taken, such as the clock's case with its key [R20.9].
      MORNING_UNLOCK(e) { if (s.morning.rules.unlock(e.id)) emit('MORNING_UNLOCKED', { id: e.id }); },
      MORNING_ANSWER(e) {
        const r = s.morning.rules.answer(e.value);
        if (r === 'solved') emit('MORNING_SOLVED', { n: s.morning.n });
        else if (r === 'wrong') emit('MORNING_WRONG', { n: s.morning.n, tries: s.morning.rules.state.wrong, value: String(e.value ?? '') });
        else if (r === 'missing') emit('MORNING_WRONG', { n: s.morning.n, tries: s.morning.rules.state.wrong, value: String(e.value ?? ''), missing: true });
      },
      // After the riddle (unsolved only from `?morning=N&cutscene`).
      MORNING_CUTSCENE() {
        const { solved } = s.morning.rules.state;
        if (s.morning.rules.toCutscene()) emit('MORNING_CUTSCENE', { n: s.morning.n, skipped: !solved });
      },
      // The cutscene ended, or Esc in it.
      MORNING_DONE() {
        if (!s.morning.rules.state.cutscene) return;
        const { n } = s.morning;
        s.morning = null;
        toDay(n + 1);
      },
    },
    gameOver: { RESTART_DAY: restartDay, MAIN_MENU: endRunToStart, ORDER_RETRY: retryOrder },
    // The company notice after a wrong question: the day again, or the start; and in Judge mode "Ask again" [R18.7].
    orderLost: { RESTART_DAY: restartDay, MAIN_MENU: endRunToStart, ORDER_RETRY: retryOrder },
    // The epilogue's lantern slides; at their end, or on Esc, the closing notice [R20.11].
    epilogue: { STORY_DONE() { go('closing'); } },
    closing: { CONTINUE: endRunToStart },
  };

  return {
    // Returns the output events of this one call.
    dispatch(event) {
      out.length = 0;
      if (!event || typeof event.type !== 'string') return [];
      if (event.type === 'END_GAME') {
        // Already confirmed by the Options dialog [R1.4]. Only during a run.
        if (RUN_SCREENS.includes(s.screen)) endRunToStart();
        return [...out];
      }
      if (event.type.startsWith('JUDGE_')) {
        if (judge) judgeHandlers[event.type]?.(event);
        return [...out];
      }
      const h = handlers[s.screen]?.[event.type];
      if (h) h(event);
      return [...out];
    },
    get state() {
      return {
        screen: s.screen, mode: s.mode, day: s.day, msgIndex: s.msgIndex, pos: s.pos,
        message: message(), messages: s.messages, messageCount: messagesPerDay(s.day, s.mode),
        lives: s.lives?.lives ?? null, maxLives: s.lives?.max ?? null,
        dayStats: s.stats?.summary(s.lives?.lives ?? 0) ?? null,
        days: s.days.map((d) => ({ ...d })), judge, infinite: !!s.infinite,
        clock: s.clock ? { minutes: s.clock.minutes, time: shiftTime(s.clock.minutes), progress: s.clock.progress, started: s.clock.started,
          arrived: s.clock.arrived, waiting: Math.max(0, s.clock.arrived - s.done - (['playing', 'messageDone'].includes(s.screen) ? 1 : 0)) } : null,
        done: s.done,
        morning: s.morning ? { n: s.morning.n, ...s.morning.rules.state } : null,
        order: s.order ? s.order.state : null,
        carried: s.carried.map((t) => t.id), // what the order has heard this run, by id [R18.4]
        tutorial: s.lesson ? { kind: s.lesson.kind, day: s.lesson.day } : null, // the tutorial asked about or open [R2.1]
      };
    },
    get saved() { return saved; },
  };
}
