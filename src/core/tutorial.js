// The tutorials: handwritten sheets left by the operator before you [design 12, R2.2 to R2.4]. Sending
// comes before Day 1, receiving before Day 2, its first day of receiving [R2.1].
// Each sheet has one check. A failed check keeps the sheet and shows a hint. Nothing costs a life.

export const TUTORIAL_LETTER = 'A'; // sending sheet 3: send this
export const HEARD_LETTER = 'A'; // the last receiving sheet's letter, and the one Replay plays

export const SHEETS = [
  {
    id: 'dot',
    kind: 'press',
    text: 'Welcome to the station. First things first: give the key a quick tap with Space. A short tap is a dot.',
    hint: 'That one was long. Try a quicker tap.',
  },
  {
    id: 'dash',
    kind: 'press',
    text: 'Good. Now hold Space down a little longer before you let go. That is a dash.',
    hint: 'That was a short one. Hold it a bit longer.',
  },
  {
    id: 'letter',
    kind: 'press',
    text: `Letters are dots and dashes put together. Send ${TUTORIAL_LETTER}, which is a dot and then a dash, and then stop for a moment. The pause tells the other end that the letter is done.`,
    hint: `That was not ${TUTORIAL_LETTER}. A dot, a dash, then wait.`,
  },
  {
    id: 'dial',
    kind: 'key',
    text: 'See the dial on the wall? The needle shows how many mistakes you can still afford. Every mistake knocks it down a step, and three clean messages in a row bring one back. Press any key when you have had a look.',
    hint: '',
  },
];

// The receiving sheets build up as the sending ones do: a dot, a dash, then a letter of both. Each plays
// its `letter` on the sounder; the Replay sheet plays the last of them, HEARD_LETTER.
export const RECEIVE_SHEETS = [
  {
    id: 'heard-e',
    kind: 'type',
    letter: 'E',
    text: 'Your turn to listen. The other station sends to you now. First a single short click: a dot. That is E. Type the letter you hear.',
    hint: 'Not quite. One short click: E.',
  },
  {
    id: 'heard-t',
    kind: 'type',
    letter: 'T',
    text: 'Now a single long one: a dash. That is T.',
    hint: 'Not quite. One long click: T.',
  },
  {
    id: 'heard-a',
    kind: 'type',
    letter: HEARD_LETTER,
    text: `Now both: a short one, then a long one. A dot and a dash, that is ${HEARD_LETTER}.`,
    hint: `Not quite. A dot, then a dash: ${HEARD_LETTER}.`,
  },
  {
    id: 'replay',
    kind: 'replay',
    text: 'Missed a letter? Replay plays it again. At night you have three for each message, and a wrong letter or a long silence plays it again for free. Press Replay to hear it once more.',
    hint: '',
  },
];

export const TUTORIALS = { send: SHEETS, receive: RECEIVE_SHEETS };

// On a phone there is no Space and no keyboard: the sheets talk about the key and a tap [R15.1].
const TOUCH_WORDS = [
  ['See the dial on the wall?', 'See the dial on the desk, by the key?'], // on a phone it stands on the desk
  ['give the key a quick tap with Space', 'give the key a quick tap'],
  ['hold Space down', 'hold the key down'],
  ['Press any key when you have had a look', 'Tap anywhere when you have had a look'],
  ['Type the letter you hear', 'Tap the letter you hear on the keys'],
  ['Press Replay', 'Tap Replay'],
];
export const touchText = (text) => TOUCH_WORDS.reduce((t, [from, to]) => t.replace(from, to), text);

// The state of one tutorial, 'send' or 'receive'. Every method returns 'pass', 'fail' or null (not for
// this sheet).
export function createTutorial(kind = 'send') {
  const sheets = TUTORIALS[kind] ?? SHEETS;
  let index = 0;
  const step = (ok) => {
    if (index >= sheets.length) return null;
    if (!ok) return 'fail';
    index += 1;
    return 'pass';
  };
  const is = (id) => sheets[index]?.id === id;
  return {
    kind,
    total: sheets.length,
    get index() { return index; },
    get sheet() { return sheets[index] ?? null; },
    get done() { return index >= sheets.length; },
    // A finished press, '.' or '-'.
    symbol(sym) {
      if (is('dot')) return step(sym === '.');
      if (is('dash')) return step(sym === '-');
      return null;
    },
    // A finished letter from the press reader (null when the pattern is no letter).
    letter(letter) {
      if (!is('letter')) return null;
      return step(letter === TUTORIAL_LETTER);
    },
    // Any key on the dial sheet.
    key() {
      if (!is('dial')) return null;
      return step(true);
    },
    // A typed letter on a listening sheet: the one it plays. Not case-sensitive.
    typed(letter) {
      const sheet = sheets[index];
      if (sheet?.kind !== 'type') return null;
      return step(String(letter).toUpperCase() === sheet.letter);
    },
    // "Replay" pressed: on the Replay sheet that is the check.
    replay() {
      if (!is('replay')) return null;
      return step(true);
    },
  };
}
