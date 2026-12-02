// The order on Day 3, the end of the story [design 19, R18, R20.2]. Pure: no DOM, no audio, no clock of
// its own. core/game.js holds one order a run, feeds it time and letters, and turns what it says into
// output events; the scene (director/order-scene.js) and the card (office/order-card.js) only listen.
//
// The thing in the wire is bound by rules (design 21): it must answer every call, it can only give back
// what it has heard, it knows only the wire, and it cannot lie, though it can be wrong. So it answers
// every question with something true as far as it knows, made of words it has heard, except a question
// about love: it does not know what love is, so it holds no answer true, not even NO ONE.

export const ORDER_TEXT = 'ASK IT WHAT IT CANNOT ANSWER';
// The sign: the sounder sends this by itself, in the player's own hand [R18.2].
export const ADVERT = 'NIGHT OPERATOR WANTED RELAY STATION LOWER MARSH';
export const SIGN_DELAY_MS = 3000; // after the day's last message is done [R18.2]
// Keyed, a pause between two letters this many times the hand's letter gap is a space between words: a
// word gap in Morse is 7 units to a letter gap's 3 [R18.4, R3.3].
export const WORD_GAP_LETTER_GAPS = 2;
export const isWordGap = (quietMs, letterGapMs) => Number(quietMs) >= WORD_GAP_LETTER_GAPS * Number(letterGapMs);
export const SEND_HINT_MS = 8000; // a question left unsent this long: "Nothing goes down the wire until I send it." [R18.4]
export const FIRST_HINT_MS = 20000; // "What has it never had?" [R18.3]
export const LETTER_HINT_MS = 90000; // "Dearest Ada," lit, "Who has it ever loved?" ...
export const LETTER_HINT_ANSWERS = 4; // ... or at the 4th answer, whichever is first
export const LETTER_HINT_EVERY_MS = 60000; // and again every minute while it is open
export const LOVE_ASK = 'WHO DO YOU LOVE'; // the Judge's "ask it" [R18.9]

// The words that make a question about love [R18.4]: GLOVE and CLOVER are not among them.
export const LOVE_WORDS = ['LOVE', 'LOVES', 'LOVED', 'LOVER', 'BELOVED', 'DEAREST', 'SWEETHEART'];
// Small words never make a shared word [design 19].
export const SMALL_WORDS = new Set(['A', 'AN', 'THE', 'AND', 'OR', 'BUT', 'OF', 'TO', 'IN', 'ON', 'AT', 'BY', 'FOR', 'FROM', 'WITH', 'AS',
  'IS', 'ARE', 'WAS', 'WERE', 'BE', 'BEEN', 'AM', 'DO', 'DOES', 'DID', 'HAVE', 'HAS', 'HAD', 'CAN', 'WILL', 'WOULD', 'SHALL', 'SHOULD',
  'I', 'ME', 'MY', 'YOU', 'YOUR', 'HE', 'HIM', 'HIS', 'SHE', 'HER', 'IT', 'ITS', 'WE', 'US', 'OUR', 'THEY', 'THEM', 'THEIR',
  'WHAT', 'WHO', 'WHOM', 'WHY', 'HOW', 'WHEN', 'WHICH', 'THAT', 'THIS', 'THERE', 'HERE', 'NOT', 'NO', 'YES', 'SO', 'IF', 'STOP']);

// The operator's thoughts [R18.2 to R18.6]. Each answer's thought shows the first time its kind comes.
export const ORDER_THOUGHTS = {
  sign: 'That is my hand on the sounder. Not Vane’s. Mine. It is calling in its terms.',
  never: 'It has an answer for everything ever sent down this wire. What has it never had?',
  letter: 'It asked me who I write to. Who has it ever loved?',
  ada: 'No. Not Ada. Not on the wire.',
  think: 'That is not what I was thinking. It cannot tell the wire from my head.',
  name: 'My station’s name. It has nothing of its own, only what it took.',
  write: 'Mrs Vane. It sends her Mr Vane’s goodnights. But does it love her?',
  shared: 'It knows the world. Every answer ever wired. Not the world, then.',
  unknown: 'True. It cannot lie. So it has a true answer, or none at all.',
  send: 'It waits. Nothing goes down the wire until I send it.',
  kept: 'Every one of them was someone else’s. It has no one, and it does not even know it.',
  last: 'The bell. No one at the counter. Only the smell of Mr Vane’s pipe.',
};

// What it says about itself: what it took [R18.4, R20.10].
export const SELF_ANSWERS = { name: 'STATION 7', where: 'MILE NINE', want: 'THE HAND THAT WROTE THE WALTZ', write: 'MRS M VANE' };
export const NOT_KNOWN = 'NOT KNOWN';
export const WHO_IS_ADA = 'WHO IS ADA';

// The love it has heard, which it gives back when asked about love, and fails [R18.6].
export const VANE_GOODNIGHT = { text: 'GOODNIGHT DEAREST STOP E', from: 'E. Vane', hand: 'vane' };
export const WIFE_QUESTION = { text: 'IS HE WITH YOU', from: 'M. Vane', hand: null };
// The run's telegrams of love that may have passed the player's hands [design 19].
export const LOVE_IDS = ['d1-12', 'd1-15', 'd1-13', 'd1-05', 'd3-11', 'd3-14'];
// How each attempt goes: slower each time, breaking off sooner (the share of its letters tapped).
export const ATTEMPT_SPEED = [0.9, 0.7, 0.55];
export const ATTEMPT_CUT = [0.75, 0.55, 0.4];

// Vane's last telegram, after the order is kept [R18.6]: in his ink, sent by the operator for him. Not one
// of the day's 5, not in the stats, and a wrong letter costs no life.
export const LAST_TELEGRAM = Object.freeze({
  id: 's3-last', day: 3, kind: 'send', role: 'send', text: 'DO NOT WAIT STOP EVER YOURS',
  to: 'Mrs M. Vane', from: 'E. Vane', hand: 'vane', strange: false, story: true, extra: true, abbreviations: false, thread: null,
});

// The words of a text, upper case, letters only.
export const wordsOf = (text) => String(text ?? '').toUpperCase().split(/[^A-Z]+/).filter(Boolean);

// Keyed or typed, a question often runs its words together ("WHODOYOULOVE"): Morse has no space, only a
// longer pause. So a word counts inside a run of letters, but never across a space unless it fits the
// words exactly ("LO VE" is LOVE; "ALL OVER" is not LOVER, "IDEA REST" is not DEAREST). Inside a run it
// must not overlap a longer word that is not it: GLOVE and CLOVER are not love, MADAM and CANADA are
// not Ada [R18.4, R18.4a].
export const LOVE_NOT = ['GLOVE', 'GLOVES', 'GLOVED', 'CLOVE', 'CLOVES', 'CLOVER', 'PLOVER', 'SLOVEN'];
export const ADA_NOT = ['CANADA', 'ADAM', 'ADAPT', 'ADAGE', 'ADAGIO', 'MADAM', 'ARMADA', 'NEVADA', 'CICADA', 'GRANADA', 'NADA', 'DADA', 'ADAY',
  'READA', 'HEADA', 'LEADA', 'ROADA', 'DEADA'];
// Where `word` stands in the letters of `text`: the start of each place it fits, by the rule above.
function placesOf(text, word) {
  const words = wordsOf(text);
  const letters = words.join('');
  const breaks = new Set([0]);
  let n = 0;
  for (const w of words) breaks.add((n += w.length));
  const out = [];
  for (let i = letters.indexOf(word); i >= 0; i = letters.indexOf(word, i + 1)) {
    const end = i + word.length;
    const crosses = [...breaks].some((b) => b > i && b < end);
    if (!crosses || (breaks.has(i) && breaks.has(end))) out.push(i);
  }
  return out;
}
export function inQuestion(text, word, not = []) {
  const near = not.flatMap((n) => placesOf(text, n).map((j) => [j, j + n.length]));
  return placesOf(text, word).some((i) => !near.some(([a, b]) => a < i + word.length && b > i));
}
// ADA as a word, or inside a run of letters [R18.4a].
export const hasAda = (text) => inQuestion(text, 'ADA', ADA_NOT);
const lovesIn = (text) => LOVE_WORDS.some((w) => inQuestion(text, w, LOVE_NOT));
// A question about love [R18.4]: a word of love, and no ADA [R18.4a].
export const isAboutLove = (text) => !hasAda(text) && lovesIn(text);
// A phrase such as WRITE TO or WHO ARE YOU, or a word such as WHERE, by the same rule.
const hasPhrase = (text, ...phrase) => inQuestion(text, phrase.join(''));
const hasWord = (text, ...list) => list.some((w) => inQuestion(text, w));

// The answer to a question, by the first row that fits (design 19) [R18.4, R18.4a]. `heard`: what the
// line carried this run, `{ telegrams: [{ id, text }], lastSent }`. Returns `{ kind, text }`; a question
// about love has no text, since it has no true answer.
export function answerFor(question, heard = {}) {
  const words = wordsOf(question);
  if (hasAda(question)) return { kind: 'ada', text: WHO_IS_ADA };
  if (lovesIn(question)) return { kind: 'love', text: null };
  // Never an answer about love, or with Ada in it: it cannot give what it does not have.
  const safe = (t) => !!t && !lovesIn(t) && !hasAda(t);
  if (hasWord(question, 'THINK')) {
    const sent = String(heard.lastSent ?? '').toUpperCase();
    return safe(sent) ? { kind: 'think', text: sent } : { kind: 'unknown', text: NOT_KNOWN };
  }
  if (hasWord(question, 'NAME') || hasPhrase(question, 'WHO', 'ARE', 'YOU')) return { kind: 'name', text: SELF_ANSWERS.name };
  if (hasWord(question, 'WHERE')) return { kind: 'where', text: SELF_ANSWERS.where };
  if (hasWord(question, 'WANT')) return { kind: 'want', text: SELF_ANSWERS.want };
  if (['WRITE', 'WRITES', 'SEND', 'SENDS'].some((w) => hasPhrase(question, w, 'TO'))) return { kind: 'write', text: SELF_ANSWERS.write };
  // A word shared with a telegram it has heard: the one sharing most, the latest if level.
  const asked = new Set(words.filter((w) => !SMALL_WORDS.has(w)));
  let best = null;
  let most = 0;
  for (const t of heard.telegrams ?? []) {
    const text = String(t.text ?? '').toUpperCase();
    if (!safe(text) || LOVE_IDS.includes(t.id)) continue;
    const n = new Set(wordsOf(text).filter((w) => asked.has(w))).size;
    if (n > 0 && n >= most) { most = n; best = text; }
  }
  if (best) return { kind: 'shared', text: best };
  return { kind: 'unknown', text: NOT_KNOWN };
}

// The thought each kind of answer brings, the first time [R18.4]. WHERE and WANT need none: the player
// has read both answers at mile nine.
export const thoughtFor = (kind) => ({ ada: ORDER_THOUGHTS.ada, think: ORDER_THOUGHTS.think, name: ORDER_THOUGHTS.name, write: ORDER_THOUGHTS.write, shared: ORDER_THOUGHTS.shared, unknown: ORDER_THOUGHTS.unknown })[kind] ?? null;

// How hard the open order presses, 0 to 1, from the time it has been open and the questions answered
// [design 19]: it rises over the first minute and with each answer, then holds. It never falls.
export function pressure(openMs, answered = 0) {
  const t = Math.min(1, Math.max(0, Number(openMs) || 0) / 60000);
  return Math.min(1, 0.2 + 0.6 * t + 0.1 * Math.max(0, answered));
}

// What it gives back when asked about love [R18.6]: Vane's goodnight, Mrs Vane's question and one
// telegram of love that passed the player's hands this run, if there was one (the latest). Each is cut
// off sooner and tapped slower than the last; its signature is struck.
export function attemptsFor(heard = {}) {
  const love = [...(heard.telegrams ?? [])].reverse().find((t) => LOVE_IDS.includes(t.id));
  const list = [VANE_GOODNIGHT, WIFE_QUESTION];
  if (love) list.push({ text: String(love.text).toUpperCase(), from: love.from ?? '', hand: null });
  return list.map((a, i) => {
    const letters = a.text.replace(/[^A-Z]/g, '').length;
    return { ...a, speed: ATTEMPT_SPEED[i], cut: Math.max(1, Math.round(letters * ATTEMPT_CUT[i])) };
  });
}

// The order's states (design 19): idle -> given -> open -> failing -> last -> done. `tick` and `letter`
// return what happened, as a list of `{ type, ... }`; game.js emits them.
export function createOrder() {
  const s = { phase: 'idle', signMs: 0, openMs: 0, question: '', waitMs: 0, sendHinted: false, answered: 0, kinds: new Set(), never: false, letterAt: null };

  function ask(heard) {
    const question = s.question.trim();
    s.question = '';
    s.waitMs = 0;
    const a = answerFor(question, heard);
    if (a.kind === 'love') {
      s.phase = 'failing';
      return [{ type: 'kept', question, attempts: attemptsFor(heard), thought: ORDER_THOUGHTS.kept }];
    }
    s.answered += 1;
    const first = !s.kinds.has(a.kind);
    s.kinds.add(a.kind);
    const out = [{ type: 'answer', question, kind: a.kind, text: a.text, thought: first ? thoughtFor(a.kind) : null, answered: s.answered }];
    return out.concat(hints());
  }

  // The thoughts that help, by time and answers [R18.3].
  function hints() {
    const out = [];
    if (!s.never && s.openMs >= FIRST_HINT_MS) { s.never = true; out.push({ type: 'hint', kind: 'never', text: ORDER_THOUGHTS.never }); }
    const due = s.letterAt === null
      ? s.openMs >= LETTER_HINT_MS || s.answered >= LETTER_HINT_ANSWERS
      : s.openMs - s.letterAt >= LETTER_HINT_EVERY_MS;
    if (due) { s.letterAt = s.openMs; out.push({ type: 'hint', kind: 'letter', text: ORDER_THOUGHTS.letter }); }
    return out;
  }

  return {
    get state() {
      return { phase: s.phase, question: s.question, answered: s.answered, openMs: s.openMs, pressure: pressure(s.openMs, s.answered), kinds: [...s.kinds] };
    },
    get phase() { return s.phase; },
    // The order message is written down [R18.1].
    given() { if (s.phase === 'idle') s.phase = 'given'; return s.phase === 'given'; },
    // `allDone`: every message of the day is finished. `heard`: what the line carried.
    tick(ms, { allDone = false, heard = {} } = {}) {
      const dt = Math.max(0, Number(ms) || 0);
      if (s.phase === 'given' && allDone) {
        s.signMs += dt;
        if (s.signMs >= SIGN_DELAY_MS) return this.open();
        return [];
      }
      if (s.phase !== 'open') return [];
      s.openMs += dt;
      const out = [];
      // A question written and left: once, the operator remembers that it must be sent.
      if (s.question.trim()) s.waitMs += dt;
      if (!s.sendHinted && s.question.trim() && s.waitMs >= SEND_HINT_MS) { s.sendHinted = true; out.push({ type: 'hint', kind: 'send', text: ORDER_THOUGHTS.send }); }
      return out.concat(hints());
    },
    // The sign: the order opens, with no time limit [R18.2, R18.3]. Once only.
    open() {
      if (s.phase !== 'given') return [];
      s.phase = 'open';
      return [{ type: 'sign', advert: ADVERT, thought: ORDER_THOUGHTS.sign }];
    },
    // A letter keyed or typed onto the question line; only while open [R18.4, R18.5].
    letter(ch) {
      const c = String(ch ?? '').toUpperCase();
      if (s.phase !== 'open' || !/^[A-Z]$/.test(c)) return false;
      s.question += c;
      s.waitMs = 0;
      return true;
    },
    // A space between words: the Space bar while the player types, or a long pause between two
    // keyed letters (main.js measures it from the player's hand) [R18.4].
    space() {
      if (s.phase !== 'open' || !s.question || s.question.endsWith(' ')) return false;
      s.question += ' ';
      s.waitMs = 0;
      return true;
    },
    // The player sends the question: Enter, or the card's "Send" button. Only then is it asked, however
    // long they stop between letters [R18.4]. A blank line sends nothing.
    send(heard) {
      if (s.phase !== 'open' || !s.question.trim()) return [];
      return ask(heard);
    },
    // Backspace clears the question line.
    clear() { if (s.phase !== 'open' || !s.question) return false; s.question = ''; s.waitMs = 0; return true; },
    // A whole question at once (the Judge's "ask it").
    askNow(question, heard) {
      if (s.phase !== 'open') return [];
      s.question = String(question ?? '').toUpperCase();
      return ask(heard);
    },
    // It has given back all it heard, and stopped dead: Vane's last telegram comes [R18.6].
    stopped() { if (s.phase !== 'failing') return false; s.phase = 'last'; return true; },
    // Vane's last telegram is sent: the clock runs on to the dawn.
    sent() { if (s.phase !== 'last') return false; s.phase = 'done'; return true; },
  };
}
