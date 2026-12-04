// The order on Day 3, the end of the story [design 19, R18, R20.2]. Pure: no DOM, no audio, no clock of
// its own. core/game.js holds one order a run, feeds it time and the player's choices, and turns what it
// says into output events; the scene (director/order-scene.js), the pile and the list (office/pile.js,
// office/order-list.js) and the card (office/order-card.js) only listen.
//
// The thing in the wire is bound by rules (design 21): it must answer every call, it can only give back
// what it has heard, it knows only the wire, and it cannot lie. The player does not ask what they like:
// from the sign on they read the day's forms, collect four words, pick one of four questions and type it.
// Three of the questions have an answer (its home, tomorrow, its feelings); then it keeps its terms and
// keeps the operator's hand, as it kept Vane's. The fourth, about love, has none: it does not know what
// love is, so it holds no answer true, not even NO ONE.
import { ORDER_WORDS, ORDER_RIGHT_WORD } from '../core/message-pool.js';
import { createRng, shuffle } from '../core/rng.js';

export const ORDER_TEXT = 'ASK IT WHAT IT CANNOT ANSWER';
// The sign: the sounder sends this by itself, in the player's own hand [R18.2]. First, once, its demand
// (ASK from Vane's order that night), so the player knows a question is wanted now; then, once, the
// advertisement: what the station will need if the question is wrong.
export const ORDER_DEMAND = 'ASK NOW';
export const ADVERT = 'NIGHT OPERATOR WANTED RELAY STATION LOWER MARSH';
export const SIGN_DELAY_MS = 3000; // after the day's last message is done [R18.2]
// What the thing writes after a wrong question, one telegram: no STOP after the last line [R18.7].
export const LOST_LINES = ['I TAKE YOU WITH ME', 'YOU ARE MINE NOW'];
export const LOST_TEXT = LOST_LINES.join(' STOP ');
export const LOST_SILENCE_MS = 2000; // after its answer, before it writes [R18.7]
export const LOST_PAUSE_MS = 1500; // between its two lines [R18.7]

// The operator's thoughts [R18.2, R18.3, R18.6]. None helps the player choose [R20.2a]: `forms`, as the
// forms on the nail catch the light, only says where to look, not which word.
export const ORDER_THOUGHTS = {
  sign: 'The sounder is tapping by itself, just the way I tap. Not like Mr Vane. Like me. It wants its question now.',
  forms: 'It has heard every word on those forms. Has it understood every one?',
  kept: 'Every goodnight it sends was someone else’s. It has no one of its own, and it does not even know it.',
  // It could not answer: the operator is free, and the night lets go [R18.6].
  free: 'It cannot answer. It is over. For the first time in three nights, I can breathe.',
  last: 'A message from Mr Vane to his wife. Was that here before? I will send it for him.',
};

// The love it has heard, which it gives back when asked who it loves, and fails [R18.6].
export const VANE_GOODNIGHT = { text: 'GOODNIGHT DEAREST STOP E', from: 'E. Vane', hand: 'vane' };
export const WIFE_QUESTION = { text: 'IS HE WITH YOU', from: 'M. Vane', hand: null };
// The telegram of love the player sent that night: the third it tries [R18.6, R20.5].
export const LOVE_IDS = ['s3-love'];
// How each attempt goes: slower each time, breaking off sooner (the share of its letters tapped).
export const ATTEMPT_SPEED = [0.9, 0.7, 0.55];
export const ATTEMPT_CUT = [0.75, 0.55, 0.4];

// Vane's last telegram, after the order is kept [R18.6]: in his ink, sent by the operator for him. Not one
// of the day's messages, not in the stats, and a wrong letter costs no life.
export const LAST_TELEGRAM = Object.freeze({
  id: 's3-last', day: 3, kind: 'send', role: 'send', text: 'DO NOT WAIT STOP EVER YOURS',
  to: 'Mrs M. Vane', from: 'E. Vane', hand: 'vane', strange: false, story: true, extra: true, abbreviations: false, thread: null,
});

// The question the player picked, as the message to send: typed through the usual send path [R18.4a].
// It is not one of the day's messages and not in the stats (`extra`), but a wrong letter costs a life
// (`question`).
export const questionMessage = (word) => {
  const w = ORDER_WORDS.find((x) => x.word === word);
  return w && Object.freeze({
    id: 's3-question', day: 3, kind: 'send', role: 'send', text: w.question, to: 'Station 7', from: 'Night Operator, Station 7',
    hand: 'operator', strange: false, story: true, extra: true, question: true, abbreviations: false, thread: null,
  });
};

// The words of a text, upper case, letters only.
export const wordsOf = (text) => String(text ?? '').toUpperCase().split(/[^A-Z]+/).filter(Boolean);

// How hard the open order presses, 0 to 1, from the time it has been open [design 19]: it rises over the
// first minute, then holds. It never falls, and nothing in it helps the player choose [R18.3, R20.2a].
export function pressure(openMs) {
  const t = Math.min(1, Math.max(0, Number(openMs) || 0) / 60000);
  return 0.2 + 0.8 * t;
}

// The rows of the list: each word with the question it suggests, in an order drawn from the run's seed,
// so the right row is not always last [R18.4b].
export function listRows(seed = 1) {
  return shuffle([...ORDER_WORDS], createRng(Number(seed) || 1)).map(({ word, question }) => ({ word, question }));
}

// What it gives back when asked who it loves [R18.6]: Vane's goodnight, Mrs Vane's question and the
// telegram of love the player sent that night. Each is cut off sooner and tapped slower than the last; its
// signature is struck.
export function attemptsFor(heard = {}) {
  const love = [...(heard.telegrams ?? [])].reverse().find((t) => LOVE_IDS.includes(t.id));
  const list = [VANE_GOODNIGHT, WIFE_QUESTION];
  if (love) list.push({ text: String(love.text).toUpperCase(), from: love.from ?? '', hand: null });
  return list.map((a, i) => {
    const letters = a.text.replace(/[^A-Z]/g, '').length;
    return { ...a, speed: ATTEMPT_SPEED[i], cut: Math.max(1, Math.round(letters * ATTEMPT_CUT[i])) };
  });
}

// The order's states (design 19). `phase`: idle -> given -> open -> failing -> last -> done, or
// open -> lost. While open, `step` says where the player is: sign (the pile waits), pile (the forms are
// laid out), list (the four questions), confirm ("Ask it ...?"), typing (the question is on the desk).
// Every method returns what happened, as a list of `{ type, ... }`; game.js emits them.
export function createOrder({ seed = 1 } = {}) {
  const s = { phase: 'idle', step: 'sign', signMs: 0, openMs: 0, found: [], pick: null, rows: listRows(seed), tries: 0 };
  const isKey = (w) => ORDER_WORDS.some((x) => x.word === w);

  return {
    get state() {
      return {
        phase: s.phase, step: s.phase === 'open' ? s.step : null, openMs: s.openMs, pressure: pressure(s.openMs),
        found: [...s.found], rows: s.rows.map((r) => ({ ...r })), pick: s.pick, tries: s.tries,
        question: s.pick ? ORDER_WORDS.find((x) => x.word === s.pick)?.question ?? '' : '',
      };
    },
    get phase() { return s.phase; },
    get step() { return s.phase === 'open' ? s.step : null; },
    // The order message is written down [R18.1].
    given() { if (s.phase === 'idle') s.phase = 'given'; return s.phase === 'given'; },
    // `allDone`: every message of the day is finished.
    tick(ms, { allDone = false } = {}) {
      const dt = Math.max(0, Number(ms) || 0);
      if (s.phase === 'given' && allDone) {
        s.signMs += dt;
        return s.signMs >= SIGN_DELAY_MS ? this.open() : [];
      }
      if (s.phase === 'open') s.openMs += dt;
      return [];
    },
    // The sign: the order opens, with no time limit [R18.2, R18.3]. Once only.
    open() {
      if (s.phase !== 'given') return [];
      s.phase = 'open';
      s.step = 'sign';
      return [{ type: 'sign', advert: ADVERT, thought: ORDER_THOUGHTS.sign }];
    },
    // The player opens the pile: the day's forms, or the list once all four words are found [R18.4].
    openPile() {
      if (s.phase !== 'open' || s.step !== 'sign') return [];
      s.step = s.found.length === ORDER_WORDS.length ? 'list' : 'pile';
      return [{ type: 'pile', open: true, step: s.step, found: [...s.found], rows: s.step === 'list' ? this.state.rows : null }];
    },
    // "Put them back": the forms or the list go away; the pile waits [R18.4].
    closePile() {
      if (s.phase !== 'open' || !['pile', 'list'].includes(s.step)) return [];
      s.step = 'sign';
      return [{ type: 'pile', open: false, step: 'sign', found: [...s.found] }];
    },
    // A word clicked in the forms: a key word is collected once; any other word does nothing [R18.4a].
    word(w) {
      const word = String(w ?? '').toUpperCase();
      if (s.phase !== 'open' || s.step !== 'pile') return [];
      if (!isKey(word)) return [{ type: 'word', word, key: false, found: [...s.found] }];
      if (!s.found.includes(word)) s.found.push(word);
      const out = [{ type: 'word', word, key: true, found: [...s.found] }];
      if (s.found.length === ORDER_WORDS.length) { s.step = 'list'; out.push({ type: 'list', rows: this.state.rows }); }
      return out;
    },
    // A row of the list is clicked: "Ask it ...?" [R18.4c].
    choose(w) {
      const word = String(w ?? '').toUpperCase();
      if (s.phase !== 'open' || s.step !== 'list' || !s.found.includes(word)) return [];
      s.pick = word;
      s.step = 'confirm';
      return [{ type: 'pick', word, question: this.state.question }];
    },
    // "No": back to the list, with nothing marked [R18.4c].
    back() {
      if (s.phase !== 'open' || s.step !== 'confirm') return [];
      s.step = 'list';
      s.pick = null;
      return [{ type: 'back', rows: this.state.rows }];
    },
    // "Yes": the question goes to the desk to be typed [R18.4a].
    confirm() {
      if (s.phase !== 'open' || s.step !== 'confirm') return [];
      s.step = 'typing';
      s.tries += 1;
      return [{ type: 'typing', word: s.pick, question: this.state.question }];
    },
    // The last letter is typed: the question is sent. LOVE has no answer, so it fails; any other has
    // one, and the thing keeps its terms [R18.5 to R18.7].
    asked(heard = {}) {
      if (s.phase !== 'open' || s.step !== 'typing') return [];
      const w = ORDER_WORDS.find((x) => x.word === s.pick);
      s.step = 'asked';
      if (s.pick === ORDER_RIGHT_WORD) {
        s.phase = 'failing';
        return [{ type: 'asked', word: s.pick, question: w.question }, { type: 'kept', question: w.question, attempts: attemptsFor(heard), thought: ORDER_THOUGHTS.kept }];
      }
      s.phase = 'lost';
      return [{ type: 'asked', word: s.pick, question: w.question }, { type: 'lost', word: s.pick, question: w.question, answer: w.answer, lines: LOST_LINES }];
    },
    // "Ask again" (Judge mode only): back to the list, the four words kept, nothing marked [R18.7].
    retry() {
      if (!['lost', 'open'].includes(s.phase) || !s.found.length) return [];
      s.phase = 'open';
      s.step = 'list';
      s.pick = null;
      return [{ type: 'retry', rows: this.state.rows, found: [...s.found] }];
    },
    // Judge: every word found at once, the list showing [R18.9].
    findAll() {
      if (s.phase !== 'open') return [];
      s.found = ORDER_WORDS.map((x) => x.word);
      s.step = 'list';
      s.pick = null;
      return [{ type: 'list', rows: this.state.rows }];
    },
    // It has given back all it heard, and stopped dead: Vane's last telegram comes [R18.6].
    stopped() { if (s.phase !== 'failing') return false; s.phase = 'last'; return true; },
    // Vane's last telegram is sent: the clock runs on to the dawn.
    sent() { if (s.phase !== 'last') return false; s.phase = 'done'; return true; },
  };
}
