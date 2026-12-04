// Boots the app and wires everything [design 3].
// The game rules (core/game.js) own the state. This file turns keys into game events and
// game events into pictures and sounds.
import { createBus } from './core/events.js';
import { createGame, CLOCK_SCREENS } from './core/game.js';
import { createSettingsStore, setSetting, setHand } from './core/settings.js';
import { createHand } from './core/hand.js';
import { createAudioEngine } from './audio/engine.js';
import { playLetter, armDownAt, VANE_HAND, VANE_LEVEL, VANE_LETTER_PAUSE_MS } from './audio/sequencer.js';
import { MORSE, meterFill } from './core/morse.js';
import { createNightSound, KEY_TONE_HZ } from './audio/office-sound.js';
import { createDayMusic } from './audio/music-day.js';
import { HORROR_SOUNDS } from './audio/horror-voices.js';
import { mountCaptions } from './audio/captions.js';
import { createHorrorDirector, intensityFor } from './director/horror.js';
import { createThoughts, SHOW_MS } from './director/thoughts.js';
import { createTutorial, HEARD_LETTER, TUTORIAL_LETTER } from './core/tutorial.js';
import { createReplayCounter, replayLabel, NEXT_LETTER_PAUSE_MS, IDLE_REPLAY_MS } from './core/receive.js';
import { playTone, playTick, playTock, playStatic, playBell, playChurchBell, playStamp, playRustle } from './audio/voices.js';
import { wallMinutes, startHourFor } from './core/day-clock.js';
import { createPressReader, attachKeyboard } from './input/keyboard.js';
import { attachPointer } from './input/pointer.js';
import { mountTouchKeys } from './ui/touch-keys.js';
import { mountMorseChart } from './office/codebook.js';
import { mountVaneNotes } from './office/vane-notes.js';
import { mountLetter } from './office/letter.js';
import { mountOffice, setKeyDown, setSounderDown, isPhoneUpright } from './office/room.js';
import { mountBird, mountRainbow } from './office/daylight.js';
import { mountForm, mountTape, wordStarts, formatTime } from './office/forms.js';
import { mountLight } from './office/light.js';
import { createOrderScene } from './director/order-scene.js';
import { ORDER_THOUGHTS } from './director/order.js';
import { ORDER_RIGHT_WORD } from './core/message-pool.js';
import { mountPile, mountPileSheet } from './office/pile.js';
import { mountOrderList, mountOrderConfirm } from './office/order-list.js';
import { playStory } from './story/intro.js';
import { MORNINGS, ARC_SLIDES, EPILOGUE_SLIDES } from './story/arc.js';
import { mountMorning } from './office/morning.js';
import { createStorySound } from './story/story-sound.js';
import { createFaults, strainLevel, CLOSING_DARK } from './director/faults.js';
import { createDread } from './director/dread.js';
import { robin, apparition, earRing, flameDrop, flickerBuzz, glassCrack, knock, lineFault, lineSnaps, phantomClick } from './audio/fault-sound.js';
import { mountStart, showCard, hudLabel } from './ui/screens.js';
import { mountOptions } from './ui/options.js';
import { mountEffects } from './ui/effects-fx.js';
import { mountJudge, SOLVE_SPEED } from './judge/judge.js';

const query = new URLSearchParams(window.location.search);
// A phone or tablet, or an upright phone-sized window: the tutorial talks about taps [R15], and Judge
// mode is left out, since its panel takes too much room [R15.8].
const phoneMode = () => window.matchMedia?.('(pointer: coarse), (max-width: 600px)').matches ?? false;
// read once at boot [design 13]; `?morning=N` opens a morning straight away, as a Judge page
const judge = (query.get('judge') === '1' && !phoneMode()) || query.has('morning');
const store = createSettingsStore({ saving: !judge }); // Judge mode never writes [R13.5]
let data = store.load();
// A judge starts with both tutorials on, whatever a player saved here; "Never" in Options turns one off
// for the visit, never saved [R13.5].
if (judge) data = { ...data, settings: { ...data.settings, tutorial: 'ask', tutorialReceive: 'ask' } };

const bus = createBus();
const audio = createAudioEngine({ music: data.settings.musicVol, sfx: data.settings.sfxVol, muted: data.settings.mute });
audio.attachUnlock(window);

// The game saves what it owns (best stats, the unlock, the tutorial choice); the Options settings and
// the learned hand are kept from main's copy, so neither side overwrites the other's changes.
const TUTORIAL_KEYS = ['tutorial', 'tutorialReceive'];
let lastGameTutorial = Object.fromEntries(TUTORIAL_KEYS.map((k) => [k, data.settings[k]]));
const saveFromGame = (d) => {
  // Each tutorial choice is the game's only when it changed it (Never, or that tutorial done).
  const tutorials = Object.fromEntries(TUTORIAL_KEYS.map((k) => [k, d.settings[k] !== lastGameTutorial[k] ? d.settings[k] : data.settings[k]]));
  lastGameTutorial = Object.fromEntries(TUTORIAL_KEYS.map((k) => [k, d.settings[k]]));
  data = { ...data, best: d.best, settings: { ...data.settings, ...tutorials } };
  store.save(data);
};
const game = createGame({ data, save: saveFromGame, seed: Date.now() >>> 0, bus, judge, timed: true, mustHear: true, story: true, tutorialSetting: (key) => data.settings[key] });
// The player's hand: learned from every press, saved after each letter (not in Judge mode) [R3.3, R3.3a].
const hand = createHand(data.hand);
const saveHand = () => { data = setHand(data, hand.saved); store.save(data); };
const handLine = () => `your hand · ${hand.wpm} words a minute`; // [R3.3b]

const app = document.getElementById('app');
// Captions follow the setting, and turn on by themselves when the browser blocks sound [R10.3].
let audioBlocked = false;
const captions = mountCaptions(document.body, { enabled: () => data.settings.captions || audioBlocked });
function checkAudioBlocked() {
  setTimeout(() => { audioBlocked = !audio.ready || audio.ctx.state !== 'running'; }, 800);
}
for (const ev of ['pointerdown', 'keydown']) window.addEventListener(ev, checkAudioBlocked, { once: true });
// The first click or key allows sound: the start screen's office starts to sound [R1.3].
for (const ev of ['pointerdown', 'keydown']) window.addEventListener(ev, () => setTimeout(() => { if (st().screen === 'start') updateNight(); }, 0), { once: true });
app.innerHTML = '<div class="view"></div>';
const view = app.querySelector('.view');
let desk = null; // { mode, stage, gauge, row, hud, layer } while a run is on screen
let office = null; // the office's parts (office/room.js): at night in Night Shift, by day in Day Shift
// The office at night: the lamp, the faults, the dread, the dying line and the dawn belong to it.
const nightRoom = () => !!office && desk?.mode === 'night';
let startOffice = null; // the empty office behind the start card
let tapeWords = new Set(); // letter indexes that start a new word, for gaps on the tape
let options = null;
let card = { role: 'send', stats: null, totals: null, best: null };

// "Reduce flashing" in Options, or the computer's own reduce-motion setting.
const reduceMotion = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const reduceFlashing = () => data.settings.reduceFlashing || !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function applySettings() {
  const s = data.settings;
  audio.setMusicVolume(s.musicVol);
  audio.setSfxVolume(s.sfxVol);
  audio.setMuted(s.mute);
  night?.setMusic(s.music && st().screen !== 'start'); // the "Music" switch turns the record off, not the room [R6.8]
  document.documentElement.classList.toggle('reduce-flashing', s.reduceFlashing);
  desk?.fx?.setReduce(reduceFlashing());
  desk?.gauge.showNumber(s.showLivesNumber);
}

// ---- input --------------------------------------------------------------

const now = () => performance.now();
const st = () => game.state;
const role = () => st().message?.role ?? 'send';
const canPlay = () => st().screen === 'playing' && !options?.isOpen;
const inTutorial = () => st().screen === 'tutorial' && !options?.isOpen;
let tone = null;
let lastInputAt = -Infinity; // the last Space press or typed letter
let tutor = null; // the tutorial sheets while the tutorial screen is open
let tutorHint = '';
let tutorReadyAt = 0; // the dial sheet takes a key only after the needle has moved
let meterRaf = 0;

const reader = createPressReader({
  hand,
  // The letter to send: the dot/dash line moves a little towards the symbol it needs [R3.3c].
  expected: () => {
    if (inTutorial()) return tutor?.sheet?.id === 'letter' ? TUTORIAL_LETTER : null;
    return canPlay() && role() === 'send' ? st().message?.letters?.[st().pos] ?? null : null;
  },
  onPressStart: () => {
    lastInputAt = now();
    audio.unlock();
    tone = playTone(audio, nightRoom() ? { freq: KEY_TONE_HZ } : {}); // in the office, tuned to the waltz's Eb
    if (desk) setKeyDown(desk.stage, true);
    startMeter();
    game.dispatch({ type: 'INPUT', t: now() });
  },
  onPressEnd: ({ ms, symbol }) => {
    tone?.stop();
    tone = null;
    if (desk) setKeyDown(desk.stage, false);
    stopMeter(symbol ? ms : null);
  },
  onSymbol: ({ symbol }) => {
    office?.tape.symbol(symbol);
    if (inTutorial() && tutor) tutorResult(tutor.symbol(symbol));
  },
  // A pattern that is no letter counts as a wrong letter.
  onLetter: (r) => {
    office?.tape.letter(r.letter);
    lastPattern = r.pattern; // for the line repeating a wrong letter
    saveHand();
    showHand();
    if (inTutorial() && tutor) { tutorResult(tutor.letter(r.letter)); return; }
    if (canPlay() && role() === 'send') game.dispatch({ type: 'LETTER', letter: r.letter ?? '?', t: now() });
  },
});
const keyEnabled = () => (canPlay() && role() === 'send') || (inTutorial() && tutor?.sheet?.kind === 'press');
attachKeyboard(window, reader, { enabled: keyEnabled });

// Tutorial keys: any key on the dial sheet, a typed letter on the listening sheet.
window.addEventListener('keydown', (e) => {
  if (!inTutorial() || !tutor || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  const kind = tutor.sheet?.kind;
  if (kind === 'key') {
    if (['Tab', 'Escape', 'Shift'].includes(e.key) || now() < tutorReadyAt) return;
    e.preventDefault();
    tutorResult(tutor.key());
  } else if (kind === 'type' && /^[a-z]$/i.test(e.key)) {
    e.preventDefault();
    tutorResult(tutor.typed(e.key));
  } else if (kind === 'type' && e.key === ' ') {
    e.preventDefault();
  }
});

// On a touch screen a long press never starts a text selection, wherever it lands [R15.4].
document.addEventListener('selectstart', (e) => {
  if (window.matchMedia?.('(pointer: coarse)').matches && !e.target.closest?.('input, textarea')) e.preventDefault();
});
// Safari on iPhone only lets a page cancel a touch where it knows of a listener, and it looks for them
// on boxes. The desk's `.station` is `display: contents` on a phone and has no box, so its own listener
// came too late to stop the selection. A listener on the whole page is always known [R15.4].
document.addEventListener('touchstart', (e) => {
  if (e.cancelable && e.target.closest?.('.station, .touch-keys')) e.preventDefault();
}, { passive: false });
// Safari on iPhone zooms on a quick second tap, whatever the CSS says. Cancelling the second tap's
// touchend stops it; a button still gets its click, sent here by hand [R15.4].
let lastTouchEnd = 0;
document.addEventListener('touchend', (e) => {
  const t = e.timeStamp;
  const quick = t - lastTouchEnd < 350;
  lastTouchEnd = t;
  if (!quick || !e.cancelable || e.target.closest?.('input, textarea, select')) return;
  e.preventDefault();
  // The Morse key and the A to Z keys work on pointer events, so they need no click.
  if (e.target.closest?.('.station, .touch-keys')) return;
  const p = e.changedTouches?.[0];
  e.target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, clientX: p?.clientX ?? 0, clientY: p?.clientY ?? 0 }));
}, { passive: false });
// On a phone the dial sheet goes on with a tap anywhere but a button, as any key does [R15.1].
window.addEventListener('pointerdown', (e) => {
  if (!inTutorial() || tutor?.sheet?.kind !== 'key' || now() < tutorReadyAt) return;
  if (e.target.closest?.('button, a, .options-dialog, .options-backdrop')) return;
  tutorResult(tutor.key());
});

// The codebook card: a click holds it up close, a click or Esc puts it back [R3.1a]. No letter key,
// since the letters are needed for typing received messages. Vane's notes beside it are held up the
// same way (`card`) [R20.9].
let codebookZoom = null;
function toggleCodebook(open = !codebookZoom, card = office?.codebookSpot.querySelector('.morse-chart')) {
  codebookZoom?.remove();
  codebookZoom = null;
  if (!open || !card) return;
  codebookZoom = document.createElement('div');
  codebookZoom.className = 'codebook-zoom';
  codebookZoom.setAttribute('aria-hidden', 'true'); // the card on the wall stays the readable copy
  codebookZoom.append(card.cloneNode(true));
  codebookZoom.addEventListener('click', () => toggleCodebook(false));
  document.body.append(codebookZoom);
}
// Esc puts the card back before it reaches the Options menu.
window.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || !codebookZoom) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  toggleCodebook(false);
}, true);

// Backspace tears off the paper tape, and drops a half-keyed letter with it [R3.4a].
// Ignored while a received letter is awaited.
window.addEventListener('keydown', (e) => {
  if (e.key !== 'Backspace' || !office || options?.isOpen) return;
  if (role() === 'receive' || (!canPlay() && !inTutorial())) return;
  e.preventDefault();
  reader.reset();
  office.tape.tear();
});

// Keyboard safety net for cards: if nothing has focus while a card is up (focus can drop to the
// page when the card is redrawn), Enter presses the card's first button [R10.1].
window.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' || e.repeat || options?.isOpen) return;
  const a = document.activeElement;
  if (a && a !== document.body && a !== document.documentElement) return;
  const first = desk?.layer && !desk.layer.hidden ? desk.layer.querySelector('[data-action]') : null;
  if (!first || st().screen === 'playing' || st().screen === 'tutorial') return;
  e.preventDefault();
  first.click();
});

// Receiving: type the letter you heard. No Enter needed, not case-sensitive [R4.3].
window.addEventListener('keydown', (e) => {
  // Space never scrolls the page during play, also on receive messages where it sends nothing.
  if (canPlay() && (e.code === 'Space' || e.key === ' ') && !(e.target instanceof HTMLButtonElement)) e.preventDefault();
  if (!canPlay() || role() !== 'receive' || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  if (!/^[a-z]$/i.test(e.key)) return;
  if (e.defaultPrevented) return;
  e.preventDefault();
  lastInputAt = now();
  recv.clearIdle();
  game.dispatch({ type: 'INPUT', t: now() });
  game.dispatch({ type: 'LETTER', letter: e.key.toUpperCase(), t: now() });
});

// ---- receiving: play one letter, wait for the typed letter -----------------

const recv = {
  counter: createReplayCounter('night'),
  idleUsed: false, // the 15 s replay happens once per letter
  busyUntil: 0, // audio-clock time when the current letter stops sounding
  timer: null,
  idle: null,
  raf: 0,
  clearIdle() { clearTimeout(recv.idle); recv.idle = null; },
  stop() {
    clearTimeout(recv.timer);
    recv.timer = null;
    recv.clearIdle();
    cancelAnimationFrame(recv.raf);
    if (desk) setSounderDown(desk.stage, false);
    recv.busyUntil = 0;
  },
};
const receiving = () => canPlay() && role() === 'receive';
const playingNow = () => audio.ready && audio.ctx.currentTime < recv.busyUntil;

function animateArm(schedule, end) {
  cancelAnimationFrame(recv.raf);
  const step = () => {
    if (!desk || !audio.ready) return;
    const t = audio.ctx.currentTime; // the arm reads the audio clock, so it moves with the tones
    setSounderDown(desk.stage, armDownAt(schedule, t));
    if (t < end + 0.05) recv.raf = requestAnimationFrame(step);
    else setSounderDown(desk.stage, false);
  };
  recv.raf = requestAnimationFrame(step);
}

// Plays one received letter with the sounder arm. Returns the schedule, or null with no sound.
// Whose hand a received telegram is in [R20.5a]: Vane's slower, heavier one, or the line's own. A
// telegram the thing sends "in the player's hand" is in their ink on the form, but keyed at the line's
// speed: a slow learner's own timing made it crawl, and no one knows their own rhythm by ear. (The
// dead line and the faint echo of a wrong letter keep the player's own hand.)
const LINE_HAND = { dot: 0.12, dash: 0.36, gap: 0.12 }; // seconds, as every received telegram [R4.1]
const LINE_LETTER_GAP_MS = 360;
function receivedHand(message) {
  if (message?.hand === 'vane') return { hand: VANE_HAND, level: VANE_LEVEL };
  return {};
}

// Vane leaves longer between his letters than the stations do [R20.5a].
const nextLetterPause = () => (st().mode !== 'day' && st().message?.hand === 'vane' ? VANE_LETTER_PAUSE_MS : NEXT_LETTER_PAUSE_MS);

function playReceived(letter, speed = 1) {
  audio.unlock();
  const own = st().mode !== 'day' ? receivedHand(st().message) : {};
  const h = playLetter(audio, letter, nightRoom() ? { speed, freq: KEY_TONE_HZ, ...own } : { speed, ...own });
  if (h) {
    recv.busyUntil = h.end;
    animateArm(h.schedule, h.end);
  }
  return h;
}

// ---- tutorial -------------------------------------------------------------

// The hold meter: full at twice the player's threshold, so the mark (where a dot becomes a dash, from
// the learned hand) sits in the middle [R2.3].
const meterScale = () => hand.threshold * 2;
const meterBars = () => [...document.querySelectorAll('.press-meter')];
function placeMeterMarks() {
  for (const m of meterBars()) m.querySelector('.press-mark').style.left = `${(hand.threshold / meterScale()) * 100}%`;
}
function showHand() {
  for (const el of document.querySelectorAll('.hand-line')) el.textContent = handLine();
  placeMeterMarks();
}

let meterLine = 0; // this press's dot/dash line, as the reader reads it [R3.3c]
let meterTh = 0; // the hand's threshold when the press began (the hand learns as it ends)
function drawMeter(ms) {
  const dash = ms >= meterLine;
  for (const m of meterBars()) {
    const bar = m.querySelector('.press-bar');
    bar.style.width = `${meterFill(ms, meterLine, meterTh) * 100}%`; // against this press's line [R3.3c]
    bar.classList.toggle('dash', dash);
    const label = m.querySelector('.press-label');
    if (label) label.textContent = dash ? 'dash' : 'dot';
  }
}

function startMeter() {
  const t0 = now();
  meterLine = reader.line;
  meterTh = hand.threshold;
  cancelAnimationFrame(meterRaf);
  const step = () => {
    if (!reader.pressing) return;
    drawMeter(now() - t0);
    meterRaf = requestAnimationFrame(step);
  };
  meterRaf = requestAnimationFrame(step);
}

// The bar keeps its last length for a moment so the player can see what the press was: drawn once more
// at the press's real length, so it always agrees with the symbol read, even between frames.
function stopMeter(ms = null) {
  cancelAnimationFrame(meterRaf);
  if (ms !== null) drawMeter(ms);
}

function drawSheet() {
  if (!desk || !tutor?.sheet) return;
  showCard(desk.layer, 'tutorial', { sheet: tutor.sheet, index: tutor.index, total: tutor.total, hint: tutorHint, touch: phoneMode() }, onAction);
  placeMeterMarks();
  document.activeElement?.blur?.();
  updateReplay(); // the A to Z keys show on the typing sheet [R15.2]
  const slot = desk.stage.querySelector('#galvanometer-slot');
  const dial = tutor.sheet.id === 'dial';
  slot.classList.toggle('pulse', dial);
  if (dial) {
    // Show the needle swing down one step and back, the way a mistake and a refill look.
    tutorReadyAt = now() + 1500;
    const max = st().maxLives;
    setTimeout(() => desk?.gauge.set(max - 1), 300);
    setTimeout(() => desk?.gauge.set(max), 1200);
  }
  if (listeningSheet()) playTutorLetter(800);
}

// The receiving sheets play their letter (E, T, then A); the Replay sheet plays A, the last one.
// `then(ms)` gets how long it sounds.
const listening = () => tutor?.kind === 'receive';
const listeningSheet = () => listening() && tutor.sheet?.kind === 'type';
function playTutorLetter(delayMs, then = null) {
  clearTimeout(recv.timer);
  recv.timer = setTimeout(() => {
    if (!inTutorial() || !listening() || playingNow()) return;
    const h = playReceived(tutor.sheet?.letter ?? HEARD_LETTER);
    then?.(h ? (h.end - audio.ctx.currentTime) * 1000 : 0);
  }, delayMs);
}

// "Replay" on a receiving sheet: its letter again; on the Replay sheet that is its check, and the
// tutorial ends once A has sounded [R2.2].
function tutorReplay() {
  if (tutor?.sheet?.id !== 'replay') { playTutorLetter(0); return; }
  if (playingNow()) return;
  playTutorLetter(0, (ms) => setTimeout(() => { if (inTutorial()) tutorResult(tutor?.replay()); }, ms + 300));
}

// A sheet check finished. Pass: next sheet, or the tutorial ends. Fail: same sheet with a hint, no life lost.
function tutorResult(r) {
  if (!r || !tutor) return;
  if (r === 'fail') {
    tutorHint = tutor.sheet.hint;
    const hint = desk?.layer.querySelector('.sheet-hint');
    if (hint) hint.textContent = tutorHint;
    if (listeningSheet()) playTutorLetter(500);
    return;
  }
  tutorHint = '';
  reader.reset();
  if (tutor.done) { game.dispatch({ type: 'TUTORIAL_DONE' }); return; }
  // Leave the finished sheet up a moment before the next one.
  setTimeout(() => { if (inTutorial()) drawSheet(); }, 450);
}

// Plays the letter the player has to type, after `delayMs` (and after any letter still sounding).
function playCurrent(delayMs = 0) {
  clearTimeout(recv.timer);
  recv.clearIdle();
  const left = playingNow() ? (recv.busyUntil - audio.ctx.currentTime) * 1000 + 150 : 0;
  recv.timer = setTimeout(() => {
    recv.timer = null;
    if (!receiving() || solving) return;
    const s = st();
    const letter = s.message.letters[s.pos];
    if (!letter) return;
    const h = playReceived(letter);
    const soundMs = h ? (h.end - audio.ctx.currentTime) * 1000 : 0;
    heardAfter(soundMs);
    // No input for 15 s: play it once more, free [R4.5a].
    recv.idle = setTimeout(() => {
      if (!receiving() || recv.idleUsed) return;
      recv.idleUsed = true;
      playCurrent(0);
    }, soundMs + IDLE_REPLAY_MS);
    updateReplay();
  }, Math.max(delayMs, left));
}

// Typed letters count once the letter's signal has played; with no sound, at once [R4.2].
function heardAfter(ms) {
  const { msgIndex, pos } = st();
  clearTimeout(recv.heardTimer);
  recv.heardTimer = setTimeout(() => game.dispatch({ type: 'HEARD', msgIndex, index: pos }), Math.max(0, ms));
}

function updateReplay() {
  const b = desk?.replay;
  if (!b) return;
  const show = st().screen === 'playing' && role() === 'receive';
  const typing = show || (inTutorial() && tutor?.sheet?.kind === 'type');
  if (office && office.office.classList.contains('typing') !== typing) {
    office.office.classList.toggle('typing', typing);
    office.fit(); // the phone office fits the screen again [R15.3]
  }
  b.parentElement.hidden = !show;
  b.textContent = replayLabel(recv.counter);
  b.disabled = !recv.counter.canUse();
}

function onReplay() {
  if (!receiving() || playingNow()) return;
  if (!recv.counter.use()) return; // 3 per message in Night Shift, unlimited in Day Shift [R4.5]
  playCurrent(0);
  updateReplay();
}

// ---- screens ------------------------------------------------------------

const ACTIONS = {
  'tutorial-start': { type: 'TUTORIAL_CHOICE', choice: 'start' },
  'tutorial-notnow': { type: 'TUTORIAL_CHOICE', choice: 'notnow' },
  'tutorial-never': { type: 'TUTORIAL_CHOICE', choice: 'never' },
  'story-read': { type: 'STORY_CHOICE', choice: 'read' },
  'story-skip': { type: 'STORY_CHOICE', choice: 'skip' },
  'tutorial-done': { type: 'TUTORIAL_DONE' },
  continue: { type: 'CONTINUE' },
  'next-message': { type: 'NEXT_MESSAGE' },
  'next-day': { type: 'NEXT_DAY' },
  'restart-day': { type: 'RESTART_DAY' },
  'order-retry': { type: 'ORDER_RETRY' },
  'main-menu': { type: 'MAIN_MENU' },
};

function onAction(action) {
  audio.unlock();
  if (action === 'tutorial-replay') { tutorReplay(); return; }
  const s = st().screen;
  // The closing screen leaves with CONTINUE; the game-over screen with MAIN_MENU.
  if (action === 'main-menu' && s === 'closing') game.dispatch({ type: 'CONTINUE' });
  else if (ACTIONS[action]) game.dispatch(ACTIONS[action]);
}

// ---- the faults and the dread, in the office [R6.4 to R6.7] ---------------------------
let lastPattern = '';
let strainNow = 0;
let dreadWarp = 0;
let relieved = false; // the order failed to be answered: the night has let go, until the next day [R18.6]
const quietNow = () => !reader.pressing && !playingNow() && !reader.pattern;
const setWarp = () => night.setWarpFloor(Math.max(strainNow, dreadWarp));

function runFaults(actions) {
  const light = office?.light;
  if (!light || st().mode !== 'night') return;
  for (const a of actions) {
    if (a.type === 'spit') lineFault(audio, a.severity);
    else if (a.type === 'gaze') light.gaze(a.severity, a.holdMs);
    else if (a.type === 'stutter') {
      const ms = light.flicker(a.strength, { blackout: a.blackout, onBlackout: a.knock ? () => knock(audio) : null });
      flickerBuzz(audio, ms / 1000);
      if (a.knock) captions.show('knockNear');
    } else if (a.type === 'echo') {
      // The line repeats the wrong letter back, faintly, in the operator's own hand [R6.4].
      const pattern = lastPattern;
      setTimeout(() => {
        const letter = Object.keys(MORSE).find((k) => MORSE[k] === pattern);
        if (letter && quietNow()) playLetter(audio, letter, { hand: { dot: hand.dot / 1000, dash: hand.dash / 1000, gap: hand.unit / 1000 }, level: 0.07, freq: KEY_TONE_HZ, clicks: false });
      }, a.delayMs);
    } else if (a.type === 'strain') { night.setStrain(a.level); strainNow = a.level; setWarp(); }
    else if (a.type === 'closing') light.closing(a.level);
    else if (a.type === 'omen') setTimeout(() => omen(), a.delayMs);
    else if (a.type === 'lastWarning') lastWarning();
  }
}

// Clean messages bring lives back, and the room eases with them.
function easeFaults(lives) {
  if (!office || st().mode !== 'night') return;
  const max = st().maxLives ?? 10;
  strainNow = strainLevel(lives, max);
  night.setStrain(strainNow);
  office.light.closing(strainNow * CLOSING_DARK);
  setWarp();
}

// One omen not yet seen today, in a quiet moment [R6.4a].
function omen() {
  if (!nightRoom() || st().screen !== 'playing') return;
  playOmen(office.faults.nextOmen({ music: data.settings.music }));
}

function playOmen(name) {
  if (name === 'blueFlame') { office.light.blueFlame(5000); flameDrop(audio); captions.show('flame'); }
  else if (name === 'heavyAir') { night.heavyAir(1.4, 1.2, 2.6); earRing(audio, 5.2); captions.show('heavy'); }
  else if (name === 'recordSticks') { night.record.stick(4); captions.show('sticks'); }
}

// The last warning, at one life left [R6.4b]: the glass cracks, the light goes, three knocks behind,
// a swell in the dark, and as the light snaps back someone is reflected in the window.
function lastWarning() {
  const light = office.light;
  glassCrack(audio);
  light.crack(true);
  setTimeout(() => {
    if (!office || st().screen !== 'playing') return;
    const ms = light.flicker(0.8, {
      blackout: true,
      blackoutMs: 2700,
      onBlackout: () => {
        knock(audio);
        captions.show('knockNear');
        setTimeout(() => apparition(audio, 1.3), 1400);
      },
      onLight: () => {
        light.watched(true);
        setTimeout(() => { light.flicker(0.25); light.watched(false); }, 1900);
      },
    });
    flickerBuzz(audio, ms / 1000);
  }, 1300);
}

// The dread follows the game clock [R6.7].
let lastDreadAt = 0;
function runDread(progress) {
  const t = now();
  const seconds = (t - lastDreadAt) / 1000;
  lastDreadAt = t;
  if (!office || st().mode !== 'night' || !office.dread) return;
  // Once it is over the night is as calm as at its start, and nothing more happens in it.
  const lv = office.dread.levels(relieved ? 0 : progress);
  night.setWind(lv.wind);
  night.setHum(lv.hum);
  dreadWarp = relieved ? 0 : lv.warp;
  setWarp();
  if (relieved || (st().screen !== 'playing' && st().screen !== 'waiting')) return;
  for (const e of office.dread.tick(seconds, progress, { quiet: quietNow() })) {
    if (e.type === 'flicker' && !office.light.flickering) flickerBuzz(audio, office.light.flicker(e.strength) / 1000);
    else if (e.type === 'phantom') { phantomClick(audio); office.gauge.twitch?.(); }
  }
}

// The line dies (Night Shift) [R5.5]: it snaps with a crack and a flash, the room jolts,
// the needle is flung down, the sounder jams into one long tone while the light stutters out, and in
// the last flash someone stands in the room. Then dark and silence, and the dead line speaks.
function lineDies() {
  const layer = desk.layer;
  layer.hidden = true;
  tone?.stop(); tone = null;
  director.stop(); recv.stop(); reader.reset();
  lineSnaps(audio, { jam: 1.9, freq: KEY_TONE_HZ });
  office.light.snap();
  office.light.lightsOut(() => {
    night.cutDead();
    office.light.reset();
    layer.hidden = false;
    deadLine();
  });
}

// ---- the endings [R5.5, R9.9] ------------------------------------------------
// The line dies (Night Shift): darkness and silence, then the sounder taps out
// "THE LINE IS DEAD" by itself in the player's own hand, its Morse showing as it is tapped and each letter surfacing as it ends, and then
// the dismissal notice. A key or a click skips to the notice.
const DEAD_MESSAGE = 'THE LINE IS DEAD';
const DARKNESS_MS = 2600;
const NOTICE_DELAY_MS = 2500;
let deadTimers = [];
function deadLine() {
  const layer = desk.layer;
  deadTimers.forEach(clearTimeout);
  deadTimers = [];
  tone?.stop(); tone = null;
  night.stop(); director.stop(); recv.stop(); reader.reset();
  layer.classList.add('dead-line');
  layer.insertAdjacentHTML('afterbegin', '<p class="dead-words" aria-live="assertive"></p>');
  const words = layer.querySelector('.dead-words');
  const notice = () => {
    deadTimers.forEach(clearTimeout);
    deadTimers = [];
    window.removeEventListener('keydown', skip, { capture: true });
    if (layer.classList.contains('noticed')) return;
    // Skipped: the whole message and its Morse stand there at once.
    words.classList.add('all');
    layer.classList.add('noticed');
    layer.querySelector('[data-action]')?.focus();
  };
  const skip = (e) => {
    if (!layer.classList.contains('dead-line') || layer.classList.contains('noticed')) return;
    if (e.type === 'keydown' && ['Tab', 'Shift', 'Escape'].includes(e.key)) return;
    e.preventDefault?.();
    notice();
  };
  window.addEventListener('keydown', skip, { capture: true });
  layer.addEventListener('pointerdown', skip);
  // The whole line is laid out at once but hidden, so nothing moves while it is typed. Under each
  // letter its dots and dashes show as the sounder taps them; the letter surfaces as it ends [R5.5].
  words.innerHTML = DEAD_MESSAGE.split(' ').map((word) => `<span class="dead-word">${[...word].map((c) =>
    `<span class="dead-letter" style="--tilt: ${(Math.random() * 8 - 4).toFixed(1)}deg; --drop: ${(Math.random() * 10 - 5).toFixed(1)}px">`
    + `<span class="glyph">${c}</span><span class="code" aria-hidden="true">${[...MORSE[c]].map((s) => `<i class="${s === '.' ? 'dot' : 'dash'}"></i>`).join('')}</span></span>`,
  ).join('')}</span>`).join('<span class="space"> </span>');
  const handS = { dot: hand.dot / 1000, dash: hand.dash / 1000, gap: hand.unit / 1000 };
  const letters = [...words.querySelectorAll('.dead-letter')];
  let at = DARKNESS_MS;
  let n = 0;
  for (const c of DEAD_MESSAGE) {
    if (c === ' ') { at += hand.letterGap * 1.4; continue; }
    const letter = letters[n++];
    deadTimers.push(setTimeout(() => playLetter(audio, c, { hand: handS, lead: 0.01 }), at));
    for (const sym of letter.querySelectorAll('.code i')) {
      const ms = sym.classList.contains('dot') ? hand.dot : hand.dash;
      sym.style.setProperty('--hold', `${ms}ms`);
      deadTimers.push(setTimeout(() => sym.classList.add('on'), at + 10));
      at += ms + hand.unit;
    }
    deadTimers.push(setTimeout(() => letter.querySelector('.glyph').classList.add('on'), at));
    at += hand.letterGap;
  }
  deadTimers.push(setTimeout(notice, at + NOTICE_DELAY_MS));
}

// The dawn (Night Shift): the window's sky goes pale, the lamp gutters out, the light
// comes in through the window, and a church bell strikes six; then the notice [R9.9].
const DAWN_NOTICE_MS = 6000;
let dawnUntil = 0;
let dawnTimer = null;
bus.on('DAWN', () => {
  if (!nightRoom()) return;
  dawnUntil = now() + DAWN_NOTICE_MS;
  office.office.classList.add('at-dawn');
  director.stop();
  for (let i = 0; i < 6; i++) setTimeout(() => playChurchBell(audio), 1200 + i * 1400);
  captions.show('church');
  // When the bell has finished, a robin sings outside, and again a little later.
  for (const at of [10500, 14000]) setTimeout(() => { if (st().screen === 'dayStats') { robin(audio); captions.show('robin'); } }, at);
  night.setMusic(false); // the music fades
});
bus.on('DAY_STARTED', ({ max }) => {
  office?.office.classList.remove('at-dawn');
  deadTimers.forEach(clearTimeout);
  if (!nightRoom()) return;
  office.faults = createFaults({ max });
  office.dread = createDread({ day: st().day });
  office.light.reset({ newDay: true });
  night.setStrain(0);
  night.setWind(0);
  night.setHum(0);
  night.setWarpFloor(0);
  night.setMusic(data.settings.music);
});

// A finished message: after a moment to see the stamp (or the card), the next one starts by itself.
// It waits while the Options menu is open.
const NEXT_MESSAGE_MS = 1600;
let nextTimer = null;
function scheduleNextMessage(screen) {
  clearTimeout(nextTimer);
  nextTimer = null;
  if (screen !== 'messageDone') return;
  const fire = () => {
    if (st().screen !== 'messageDone') return;
    if (options?.isOpen) { nextTimer = setTimeout(fire, 500); return; }
    game.dispatch({ type: 'NEXT_MESSAGE' });
  };
  nextTimer = setTimeout(fire, NEXT_MESSAGE_MS);
}

// The desk and the office come down, and the start card's office with them. A screen that empties
// `view` must call this first: a `desk` left pointing at the removed nodes keeps renderRun from
// building a new one, and the night comes up black (a Judge jump from the story).
function leaveDesk() {
  startOffice?.unmount();
  startOffice = null;
  scheduleNextMessage(null);
  toggleCodebook(false);
  recv.stop();
  clearTimeout(thoughtTimer);
  desk = null;
  // The order's cards are over everything, on the page itself: they go with the desk (a Judge jump
  // from Night 3 to a morning or the story, or "End game" with the forms open on a phone).
  clearTimeout(formsTimer);
  closeOrderCards();
  office?.order?.stop();
  office?.bird?.stop();
  office?.rainbow?.stop();
  office?.unmount();
  office = null;
  reader.reset();
}

function renderStart() {
  leaveDesk();
  document.documentElement.dataset.mode = 'night';
  mountStart(view, {
    onPick: (mode) => { audio.unlock(); game.dispatch({ type: 'PICK_MODE', mode }); },
    judge: !phoneMode(), // no Judge button on a phone [R15.8]
    onJudge: () => { window.location.search = '?judge=1'; },
    // The empty office behind the card, at one minute to ten [R1.1].
    backdrop: (el) => { startOffice = mountOffice(el, { max: 10, minutes: 21 * 60 + 59 }); },
  });
}

function buildDesk(s) {
  document.documentElement.dataset.mode = s.mode === 'day' ? 'day' : 'night';
  toggleCodebook(false);
  startOffice?.unmount();
  startOffice = null;
  office?.order?.stop();
  office?.bird?.stop();
  office?.rainbow?.stop();
  office?.unmount();
  office = null;
  view.innerHTML = '<div class="play"><div class="stage"></div></div><div class="card-layer" hidden></div>';
  const stage = view.querySelector('.stage');
  const lives = s.lives ?? s.maxLives;
  const hud = document.createElement('p');
  hud.className = 'hud-label';
  // Night Shift is played in the office at night, Day Shift in the same office by day [R11.4, R7.2].
  const daylight = s.mode === 'day';
  office = mountOffice(stage, { max: s.maxLives, lives, day: s.day, daylight, mode: s.mode, minutes: wallMinutes(s.clock?.minutes ?? 0, startHourFor(s.mode)) });
  // A touch or click on the key and the sounder is a press of Space [R15.1].
  attachPointer(office.office.querySelector('.station'), reader, { enabled: keyEnabled });
  // On a phone, the A to Z keys take the key's place while a message is received [R15.2].
  mountTouchKeys(office.office.querySelector('.station'), (letter) =>
    window.dispatchEvent(new KeyboardEvent('keydown', { key: letter.toLowerCase(), cancelable: true })));
  const chart = mountMorseChart(office.codebookSpot);
  chart.addEventListener('click', () => toggleCodebook());
  // Night Shift: Vane's notes beside the codebook from Day 2 [R20.9, R20.12], and the letter to Ada
  // on the desk from Day 1 [R20.15]. Day Shift has neither.
  office.notes = daylight ? null : mountVaneNotes(office.codebookSpot, { mode: s.mode });
  // Once the thing has answered the question, the clues on the wall have done their work: they stay up,
  // but are no longer held up close (the codebook still is: Vane's last telegram is to be sent) [R18.4].
  office.notes?.el.addEventListener('click', () => { if (!cluesDone()) toggleCodebook(true, office.notes.el); });
  office.notes?.page.addEventListener('click', () => { if (!cluesDone()) toggleCodebook(true, office.notes.page); }); // the page from mile nine, on Night 3
  office.letter = mountLetter(office.office.querySelector('.centre'), { mode: s.mode });
  // The message is a telegram form on the desk, and each press goes onto the paper tape [R3.1, R3.4a].
  office.tape = mountTape(office.work);
  if (daylight) {
    // Now and then a bird flies past the window; never while a letter is keyed or sounding [design 8].
    office.bird = mountBird(office.office.querySelector('.room-window'), {
      busy: () => reader.pressing || playingNow() || !!reader.pattern || options?.isOpen || document.hidden,
      still: () => reduceMotion(),
    });
    // And now and then a rainbow [R19].
    office.rainbow = mountRainbow(office.office.querySelector('.room-window'), { still: () => reduceMotion() });
  } else {
    office.light = mountLight(stage, office.office, { calm: () => reduceFlashing() });
    office.faults = createFaults({ max: s.maxLives });
    office.dread = createDread({ day: s.day });
  }
  const row = mountForm(office.formSpot);
  // The finished forms on their nail beside Vane's notes: every night, inert until the sign [R18.1a].
  if (!daylight) office.pile = mountPile(office.codebookSpot, { onOpen: () => game.dispatch({ type: 'ORDER_PILE_OPEN' }) });
  // The order on Day 3 (Night Shift) [R18.3]: what it does to the room, the sound and the card.
  if (!daylight) office.order = createOrderScene(orderDeps(row.el));
  office.hud.append(hud);
  const gauge = office.gauge;
  office.work.insertAdjacentHTML('afterend', '<p class="replay-row" hidden><button type="button" class="replay-btn">Replay</button></p>');
  // The hold meter with the learned dot/dash mark, and the player's speed, under the message [R2.3, R3.3b].
  office.work.insertAdjacentHTML('beforeend',
    '<div class="press-meter play-meter" aria-hidden="true"><div class="press-bar"></div><span class="press-mark"></span></div><p class="hand-line"></p>');
  const replay = stage.querySelector('.replay-btn');
  replay.addEventListener('click', () => { onReplay(); replay.blur(); });
  recv.counter = createReplayCounter(s.mode);
  // Screen effects exist only in Night Shift; Day Shift never loads them [R7.1].
  const fx = s.mode === 'day' ? null : mountEffects(stage, { reduce: reduceFlashing() });
  fx?.setIntensity(nightTension(s));
  // Thoughts: a line at the bottom of the desk. A status region, so it never takes focus [R12.3].
  stage.insertAdjacentHTML('beforeend', '<p class="thought-line" role="status" aria-live="polite"></p>');
  const thought = stage.querySelector('.thought-line');
  desk = { mode: s.mode, stage, gauge, row, hud, replay, fx, thought, layer: view.querySelector('.card-layer') };
  applySettings();
  showHand();
}

function renderRun(s) {
  if (!desk || desk.mode !== s.mode) buildDesk(s);
  const day = s.tutorial?.day ?? s.day; // a tutorial, and its question, belong to the day after it [R2.1]
  office?.setDay(day);
  office?.notes?.setDay(day);
  desk.hud.textContent = hudLabel(s.mode, day) + (s.clock && !s.tutorial ? ` · ${s.clock.time}` : '');
  if (s.screen === 'tutorial') {
    if (tutor?.kind !== s.tutorial?.kind) tutor = createTutorial(s.tutorial?.kind);
    reader.reset();
    drawSheet();
    updateReplay();
    return;
  }
  tutor = null;
  desk.stage.querySelector('#galvanometer-slot')?.classList.remove('pulse');
  const notice = { time: s.clock?.time, total: s.messageCount, stats: s.screen === 'gameOver' ? s.dayStats : card.stats };
  if (s.screen === 'dayStats' && office && now() < dawnUntil) {
    // The dawn plays first; the notice comes up while the bell is still striking [R9.9].
    desk.layer.hidden = true;
    clearTimeout(dawnTimer);
    dawnTimer = setTimeout(() => { if (st().screen === 'dayStats') renderRun(st()); }, dawnUntil - now());
    return;
  }
  showCard(desk.layer, s.screen, { ...card, ...notice, day: s.day, mode: s.mode, office: !!office, judge, asking: s.order?.phase === 'open', tutorial: s.tutorial?.kind, morningNext: s.mode === 'night' && !!MORNINGS[s.day] }, onAction);
  desk.layer.classList.remove('dead-line', 'noticed');
  // After a wrong question the notice comes up in the dark, the lamp out [R18.7].
  if (s.screen === 'orderLost') { office?.light?.reset(); director.stop(); recv.stop(); desk.layer.hidden = false; desk.layer.classList.add('dead-line', 'noticed'); }
  if (s.screen === 'gameOver' && nightRoom()) lineDies();
  scheduleNextMessage(s.screen);
  if (s.screen === 'playing') {
    // No button keeps focus, so Space and letters go to the game.
    document.activeElement?.blur?.();
  } else {
    reader.reset();
    recv.stop();
  }
  updateReplay();
}

// ---- Night Shift sound bed and the horror director ---------------------------

const night = createNightSound(audio, { music: data.settings.music }); // the office's sound and the record [R6.1, R6.2]
const dayMusic = createDayMusic(audio);
// The tutorials have the room and the record too; the horror director runs only on a telegram [R2.6].
const NIGHT_SCREENS = ['tutorialDialog', 'tutorial', 'dayIntro', 'playing', 'messageDone', 'waiting', 'order', 'dayStats', 'gameOver'];
const director = createHorrorDirector({
  // Never while Space is down or a received letter is sounding [R6.5].
  isBusy: () => reader.pressing || playingNow(),
  onEffect: (name, info) => bus.emit('HORROR_EFFECT', { name, ...info }), // sounds and pictures come in T22
});
const directorState = (s) => ({ day: s.day || 1, mode: s.mode, lives: s.lives ?? s.maxLives ?? 10, max: s.maxLives ?? 10 });
// Music tension and the vignette follow the director's intensity [design 10].
function nightTension(s) {
  if (judgeScare !== null) return judgeScare; // Judge `?dread=` wins [design 13]
  if (relieved) return 0; // it is over [R18.6]
  return intensityFor(directorState(s)) + (st().message?.strange ? 0.15 : 0);
}
function updateNight() {
  const s = st();
  const nightMode = s.mode === 'night';
  // The dead line is silent: no night sound under it [R5.5].
  // The start screen has the office's sound too, once a click allows sound; the record stays silent
  // until the operator sits down at the desk [R1.3].
  const onStart = (s.screen === 'start' || s.screen === 'storyOffer') && audio.ready;
  const want = onStart || (nightMode && NIGHT_SCREENS.includes(s.screen) && s.screen !== 'gameOver');
  if (want && !night.running) { audio.unlock(); night.start(); }
  night.setMusic(['start', 'storyOffer'].includes(s.screen) ? false : data.settings.music);
  if (!want && night.running) night.stop();
  // Day Shift has its own calm music on the same screens [R7.3].
  const wantDay = s.mode === 'day' && NIGHT_SCREENS.includes(s.screen);
  if (wantDay && !dayMusic.running) { audio.unlock(); dayMusic.start(); }
  if (!wantDay && dayMusic.running) dayMusic.stop();
  // Random effects only while a message is being worked on, never in Day Shift [R7.1], never in the
  // open order or on Vane's last telegram: the order has its own [R18.3].
  if (nightMode && s.screen === 'playing' && !s.message?.extra) {
    if (!director.running) director.start(directorState(s));
    else director.update(directorState(s));
    if (options?.isOpen) director.pause(); else director.resume();
  } else if (nightMode && (s.screen === 'messageDone' || s.screen === 'waiting')) {
    director.pause();
  } else if (director.running) {
    director.stop();
  }
  if (night.running) night.setTension(nightTension(s));
  desk?.fx?.setIntensity(nightTension(s));
}

function render() {
  const s = st();
  updateNight();
  if (s.screen !== 'morning') leaveMorning();
  if (s.screen !== 'epilogue') leaveEpilogue();
  if (s.screen !== 'story') leaveStory();
  if (s.screen === 'start') renderStart();
  else if (s.screen === 'storyOffer') renderStoryOffer();
  else if (s.screen === 'story') renderStory();
  else if (s.screen === 'morning') renderMorning(s);
  else if (s.screen === 'epilogue') renderEpilogue();
  else renderRun(s);
}

// The epilogue [R20.11]: the end of the letter to Ada as three lantern slides over the office at dawn,
// with the nocturne; at their end, or on Esc, the closing notice.
let epilogue = null;
function renderEpilogue() {
  if (epilogue) return;
  audio.unlock();
  // Nothing of the desk goes on under the slides, even after a Judge jump from mid-day.
  scheduleNextMessage(null);
  recv.stop();
  reader.reset();
  clearTimeout(thoughtTimer);
  if (desk) desk.layer.hidden = true; // the dawn notice goes; the closing notice comes after
  const sound = createStorySound(audio, { music: data.settings.music });
  const handle = playStory(document.body, sound, {
    slides: EPILOGUE_SLIDES,
    breakOff: false,
    cadence: true, // the nocturne plays to its close, and the show fades out with its last chord
    label: 'The epilogue',
    onDone: () => {
      if (epilogue !== handle) return;
      epilogue = null;
      if (st().screen === 'epilogue') game.dispatch({ type: 'STORY_DONE' });
    },
  });
  epilogue = handle;
}
function leaveEpilogue() {
  const e = epilogue;
  epilogue = null;
  e?.skip();
}

// The story is offered on the start card's office [R17.6].
function renderStoryOffer() {
  if (!view.querySelector('.start-screen')) renderStart();
  view.querySelector('.story-offer')?.remove();
  view.insertAdjacentHTML('beforeend', '<div class="card-layer story-offer"></div>');
  const layer = view.querySelector('.story-offer');
  showCard(layer, 'storyOffer', { mode: st().mode }, onAction);
}

// The lantern show, over everything; it leads into Day 1 (or the tutorial question) [R17].
let story = null;
let storyFrom = 0; // the slide to start on (Judge `?story=N` only)
function renderStory() {
  if (story) return; // already on screen
  leaveDesk();
  view.innerHTML = '';
  audio.unlock();
  const sound = createStorySound(audio, { music: data.settings.music });
  const from = storyFrom;
  storyFrom = 0;
  const handle = playStory(document.body, sound, {
    from,
    day: st().mode === 'day', // Day Shift has its own, happy story [R19]
    // Only this show's own end moves on; one taken down by leaveStory does nothing.
    onDone: () => {
      if (story !== handle) return;
      story = null;
      if (st().screen === 'story') game.dispatch({ type: 'STORY_DONE' });
    },
  });
  story = handle;
}
// The game left the story screen while the show was on (a Judge jump): take the show down.
function leaveStory() {
  const h = story;
  story = null;
  h?.skip();
}

// ---- the mornings between the nights [design 21, R20.6 to R20.8] ------------------------------
// The office by morning light: no clock, lives, music or horror; only the room's quiet sound. Then the
// cutscene through the story's slide player, and the next night.
let morningUi = null;
let morningSound = null;
let cutscene = null;
let cutsceneTimer = null;

// While a slide show plays (the story, a morning's cutscene, the epilogue) nothing is touched, and a phone
// would dim and lock its screen in the middle of it: the screen is kept awake, and let go after [R15].
// The browser drops the lock when the page is hidden, so it is asked for again on the next check.
let wakeLock = null;
let wakeAsking = false;
async function keepAwake(on) {
  if (!on) { wakeLock?.release().catch(() => {}); wakeLock = null; return; }
  if (wakeLock && !wakeLock.released) return;
  if (wakeAsking || !navigator.wakeLock || document.visibilityState !== 'visible') return;
  wakeAsking = true;
  try { wakeLock = await navigator.wakeLock.request('screen'); } catch { wakeLock = null; } finally { wakeAsking = false; }
}
setInterval(() => keepAwake(!!(story || epilogue || cutscene)), 1000);
document.addEventListener('visibilitychange', () => keepAwake(!!(story || epilogue || cutscene)));
// Out on the marsh [R20.10]: the curlew, and now and then the wire humming the waltz (more readily at the
// test set); hushed once the tape is read.
let marshTimers = [];
let marshHushed = false;
const marshLater = (ms, f) => marshTimers.push(setTimeout(f, ms));
function clearMarsh() { marshTimers.forEach(clearTimeout); marshTimers = []; marshHushed = false; }
function wireHums() { if (!marshHushed && morningUi) morningSound?.ambience.wireWaltz(); }
function keepHumming(first) { marshLater(first ?? 22000 + Math.random() * 18000, () => { wireHums(); keepHumming(); }); }
function renderMorning(s) {
  if (morningUi || cutscene) return;
  leaveDesk();
  view.innerHTML = '';
  document.documentElement.dataset.mode = 'night';
  const n = s.morning.n;
  // Rain on the glass, a little wind, the clock ticking and the room's hum, all quiet [design 9].
  if (audio.ready) {
    morningSound = createStorySound(audio, { music: data.settings.music });
    const { ambience } = morningSound;
    ambience.newScene(0.5);
    ambience.setIndoors(true);
    ambience.setRain(0.25);
    ambience.setDrips(0.3, 'office');
    ambience.setTicking(0.7);
    ambience.fadeIn(3);
    morningSound.setWind(0.12, 3);
    morningSound.setRoomTone(0.5, 2);
  }
  morningUi = mountMorning(view, MORNINGS[n], {
    onLook: (id) => {
      game.dispatch({ type: 'MORNING_LOOK', id });
      if (id === 'testset' && st().morning?.n === 2 && !st().morning.solved) marshLater(2500, wireHums);
    },
    onTake: (item) => game.dispatch({ type: 'MORNING_TAKE', item }),
    onUnlock: (id) => game.dispatch({ type: 'MORNING_UNLOCK', id }),
    onKeyTurn: () => morningSound?.ambience.keyTurn(),
    onAnswer: (value) => game.dispatch({ type: 'MORNING_ANSWER', value }),
    onCutscene: () => game.dispatch({ type: 'MORNING_CUTSCENE' }),
    onSound: (name) => morningSound?.ambience.handle(name),
    onPencil: () => morningSound?.ambience.pencilScratch(0.22),
    // An ear to the ninth pole: the hum swells into the waltz's first three notes, then one click [R20.10].
    onListen: () => { if (!marshHushed) morningSound?.ambience.wireWaltz({ near: true }); },
    // Out of the office onto the marsh [R20.10]: no rain on the glass, no clock or room; the wind in
    // the open, the wire singing, and a curlew far off.
    onScene: (name) => {
      if (name !== 'marsh' || !morningSound) return;
      const { ambience } = morningSound;
      ambience.setIndoors(false);
      ambience.setRain(0);
      ambience.setDrips(0);
      ambience.setTicking(0);
      ambience.setWires(0.7);
      morningSound.setWind(0.4, 3);
      morningSound.setRoomTone(0, 2);
      clearMarsh();
      marshLater(6000, () => morningSound?.ambience.curlew());
      keepHumming(14000);
    },
    // The tape read and taken: the heron lifts off, and the wind comes back as it goes.
    onLinger: () => {
      marshLater(900, () => morningSound?.ambience.heronTakesOff());
      marshLater(1800, () => { morningSound?.setWind(0.3, 3); morningSound?.ambience.setWires(0.4); });
    },
  });
}
// The cutscene: two or three slides with the letter going on under them; Space and Esc as in the
// story [R20.8]. The nocturne plays again from its start.
// Unsolved (`?morning=1&cutscene`), the drawer is still locked, so the logbook slide shows it shut.
function playCutscene(n, { skipped = false } = {}) {
  audio.unlock();
  clearMarsh();
  const sound = morningSound ?? createStorySound(audio, { music: data.settings.music });
  morningSound = null;
  const slides = MORNINGS[n].cutscene.map((id) => (skipped && id === 'logbook' ? { ...ARC_SLIDES.logbook, scene: 'logbookShut' } : ARC_SLIDES[id]));
  const handle = playStory(document.body, sound, {
    slides,
    breakOff: false,
    label: 'The morning',
    // Only this cutscene's own end moves on; one cleared away by leaveMorning does nothing.
    onDone: () => {
      if (cutscene !== handle) return;
      cutscene = null;
      if (st().screen === 'morning') game.dispatch({ type: 'MORNING_DONE' });
    },
  });
  cutscene = handle;
  // The room goes once the first slide is up.
  clearTimeout(cutsceneTimer);
  cutsceneTimer = setTimeout(() => { morningUi?.unmount(); morningUi = null; }, 2400);
}
function leaveMorning() {
  clearTimeout(cutsceneTimer);
  clearMarsh();
  morningUi?.unmount();
  morningUi = null;
  morningSound?.dispose(0.5);
  morningSound = null;
  const c = cutscene;
  cutscene = null;
  c?.skip();
}
bus.on('MORNING_WRONG', ({ tries, value, missing }) => morningUi?.wrong(tries, value, missing));
bus.on('MORNING_TAKEN', ({ item }) => morningUi?.taken(item));
bus.on('MORNING_UNLOCKED', ({ id }) => morningUi?.unlocked(id));
bus.on('MORNING_SOLVED', ({ n }) => {
  morningUi?.solved();
  // At mile nine the world goes quiet for a while: the wind drops and the wire stops singing [R20.10].
  if (MORNINGS[n]?.scene === 'marsh' && morningSound) {
    marshHushed = true;
    morningSound.setWind(0.03, 1.5);
    morningSound.ambience.setWires(0);
  }
});
bus.on('MORNING_CUTSCENE', ({ n, skipped }) => playCutscene(n, { skipped }));
// A morning started while another is on screen (a Judge jump) begins from a clean slate.
bus.on('MORNING_STARTED', () => leaveMorning());

// ---- game events to pictures and sounds ----------------------------------

// ---- thoughts -----------------------------------------------------------------

let thoughts = createThoughts();
let thoughtTimer = null;
let storyPending = false; // a story thought is waiting: a reaction never takes its place
const THOUGHT_DELAY_MS = 700; // shortly after the message appears
const THOUGHT_GIVE_UP_MS = 6000; // still busy after this: drop it, it was never shown
const STORY_GIVE_UP_MS = 30000; // a story thought waits longer for a quiet moment [R20.4, R20.5]
// Never while Space is down or the player is typing [R12.2].
const thoughtBlocked = () => reader.pressing || now() - lastInputAt < 1200 || !!options?.isOpen;

function showThought(th) {
  if (!desk?.thought) return;
  if (!th.judge) thoughts.shown(th); // Judge thoughts do not use up the day's two
  const el = desk.thought;
  el.textContent = th.text;
  el.classList.remove('on');
  void el.offsetWidth;
  el.classList.add('on'); // CSS fades it out over 8 s
  clearTimeout(el.__clear);
  el.__clear = setTimeout(() => { el.classList.remove('on'); el.textContent = ''; }, SHOW_MS);
}

function queueThought(th) {
  const story = th.kind === 'story';
  if (storyPending && !story) return;
  clearTimeout(thoughtTimer);
  storyPending = story;
  const until = now() + (story ? STORY_GIVE_UP_MS : THOUGHT_GIVE_UP_MS);
  const attempt = () => {
    const sc = st().screen;
    if (sc !== 'playing' && sc !== 'messageDone' && !(story && sc === 'waiting')) { storyPending = false; return; }
    if (!thoughtBlocked()) { storyPending = false; showThought(th); return; }
    if (now() < until) thoughtTimer = setTimeout(attempt, 300);
    else storyPending = false;
  };
  thoughtTimer = setTimeout(attempt, THOUGHT_DELAY_MS);
}

bus.on('RUN_STARTED', () => { thoughts = createThoughts(); });
bus.on('DAY_STARTED', ({ lives, max }) => {
  thoughts.newDay(st().messages); // at most 2 thoughts a day, the story's kept a place [R12.2]
  clearTimeout(thoughtTimer);
  storyPending = false;
  if (!desk) return;
  desk.gauge.setMax(max, lives);
  applySettings();
  desk.row.clear();
});
bus.on('MESSAGE_STARTED', ({ message }) => {
  card.role = message.role;
  const th = message.extra ? null : thoughts.pick(message); // Vane's last telegram has its own thought [R18.6]
  if (th) queueThought(th);
  // A form in the operator's own hand is seen at once: their thought comes with it [R20.5].
  if (message.role === 'send' && st().mode !== 'day' && !message.extra) { const story = thoughts.story(message); if (story) queueThought(story); }
  desk?.row.show(message.text, message.role, message);
  tapeWords = wordStarts(message.text);
  if (office) playRustle(audio); // the new form slides across the desk
  office?.tape.gap();
  // A strange message looks wrong on the row and makes the night worse while it lasts [R6.3].
  desk?.row.setStrange(!!message.strange && st().mode !== 'day');
  director.message(message);
  if (message.strange && st().mode !== 'day') bus.emit('HORROR_EFFECT', { name: 'strange', intensity: director.intensity });
  updateNight();
  recv.stop();
  recv.counter.reset();
  recv.idleUsed = false;
  if (message.role === 'receive') playCurrent(700);
});
// A letter onto the paper tape as if keyed: its dots and dashes, then the letter pencilled under them.
function tapeLetter(letter) {
  if (!office || !MORSE[letter]) return;
  for (const sym of MORSE[letter]) office.tape.symbol(sym);
  office.tape.letter(letter);
}
bus.on('LETTER_OK', ({ next, letter }) => {
  desk?.row.setPos(next);
  if (role() === 'send' && office && tapeWords.has(next)) office.tape.gap();
  if (role() !== 'receive') return;
  // A received letter goes onto the tape only once it is decoded, so the tape never gives it away.
  if (office && MORSE[letter]) {
    tapeLetter(letter);
    if (tapeWords.has(next)) office.tape.gap();
  }
  recv.idleUsed = false;
  if (next < (st().message?.letters.length ?? 0)) playCurrent(nextLetterPause()); // R4.3
});
bus.on('LETTER_WRONG', ({ got }) => {
  if (role() === 'receive' && MORSE[got]) lastPattern = MORSE[got];
  desk?.row.wrong();
  if (role() === 'send') office?.tape.wrong();
  // A mistake in Night Shift: static and flicker, or a slow fade with "Reduce flashing" [R6.4, R6.6].
  // In the office a mistake is felt through the faults (see LIFE_LOST) [R6.4].
  if (role() === 'receive') playCurrent(NEXT_LETTER_PAUSE_MS); // same letter again, free [R4.4]
});
// In the office the needle jolts with a dull tock; the Day Shift dial ticks [R5.2].
bus.on('LIFE_LOST', ({ lives, kind }) => {
  desk?.gauge.set(lives);
  (office ? playTock : playTick)(audio);
  if (nightRoom()) runFaults(office.faults.lifeLost(lives, { kind: kind ?? 'letter', now: now() }));
  updateNight();
});
bus.on('LIFE_REFILLED', ({ lives }) => { desk?.gauge.set(lives); easeFaults(lives); updateNight(); });
bus.on('LIVES_SET', ({ lives, max }) => { if (desk && desk.gauge.state.max !== max) desk.gauge.setMax(max, lives); else desk?.gauge.set(lives); easeFaults(lives); updateNight(); });
// A finished form is stamped SENT or RECEIVED with the office's time [R3.7, R4.5b].
bus.on('MESSAGE_DONE', ({ index }) => {
  // A received story telegram is only read once it is all written down: the thought comes then [R20.4, R20.5].
  const done = st().messages[index];
  if (done?.role === 'receive' && st().mode !== 'day') { const story = thoughts.story(done); if (story) queueThought(story); }
  if (!office) return;
  desk?.row.stamp?.(st().clock?.time ?? formatTime(office.minutes));
  playStamp(audio);
});
// ---- the game clock [R9.7] ---------------------------------------------------
// Real time goes to the game in small steps while a day runs. It stops while the game is held:
// Options open, or the tab hidden [R10.1b]. Judge speed runs it faster.
const TICK_MS = 200;
let lastTick = now();
setInterval(() => {
  const t = now();
  const ms = t - lastTick;
  lastTick = t;
  if (options?.isOpen || document.hidden || !CLOCK_SCREENS.includes(st().screen)) return;
  game.dispatch({ type: 'TICK', ms });
}, TICK_MS);
document.addEventListener('visibilitychange', () => {
  lastTick = now();
  // Leaving the tab holds the line too, during a run [R10.1b].
  if (st().screen !== 'start' && !options?.isOpen) audio.hold(document.hidden);
});

// The wall clock, the window's sky toward dawn (from 60% of the night), the HUD time [R9.7, R9.9].
const DAWN_FROM = 0.6;
bus.on('CLOCK', ({ minutes, time, progress, waiting }) => {
  runDread(progress);
  office?.setTime(wallMinutes(minutes, startHourFor(st().mode)));
  office?.office.querySelector('.room-window')?.style.setProperty('--dawn', Math.max(0, (progress - DAWN_FROM) / (1 - DAWN_FROM)).toFixed(3));
  if (desk) desk.hud.textContent = hudLabel(st().mode, st().day) + ` · ${time}`;
  desk?.row.setWaiting?.(waiting);
});
// A telegram is handed in: the counter bell; it waits on the spike if the desk is busy [R9.7b, R9.7c].
bus.on('ARRIVED', ({ waiting }) => {
  playBell(audio);
  captions.show('bell');
  desk?.row.setWaiting?.(waiting);
});
bus.on('DESK_EMPTY', () => { desk?.row.clear(); updateReplay(); });

bus.on('DAY_ENDED', ({ stats }) => { card.stats = stats; });
bus.on('GAME_OVER', ({ reason }) => { card.reason = reason; });
bus.on('RUN_FINISHED', ({ totals, best }) => {
  card.totals = totals;
  card.best = best;
});
bus.on('STOP_SOUND', () => { tone?.stop(); tone = null; night.stop(); dayMusic.stop(); director.stop(); });
// Horror effects from the director: the sound and its caption [R6.1, R10.3]. Never in Day Shift.
function playHorror(name) {
  if (st().mode === 'day') return false;
  const play = HORROR_SOUNDS[name];
  if (!play) return false;
  audio.unlock();
  const v = play(audio);
  if (v) captions.show(name);
  return !!v;
}
bus.on('HORROR_EFFECT', ({ name }) => playHorror(name));
bus.on('SCREEN', render);

// The question asked and answered, right or wrong: the order's clues on the wall are done with [R18.4].
const cluesDone = () => ['failing', 'lost', 'last', 'done'].includes(st().order?.phase);
const markClues = () => office?.office.classList.toggle('clues-done', cluesDone());
// The night over (the dawn, a game over, the lost notice, a morning, the start): whatever is held up
// close (the codebook, the notes, the page) is put back on the wall.
const NIGHT_OVER = ['dayStats', 'gameOver', 'orderLost', 'closing', 'epilogue', 'morning', 'start', 'story', 'tutorial', 'tutorialDialog'];
bus.on('SCREEN', ({ screen }) => {
  markClues();
  if (NIGHT_OVER.includes(screen)) toggleCodebook(false);
});

// ---- The order on Day 3 [R18, design 19] -------------------------------------
// core/game.js runs it; director/order-scene.js plays it in the office. Its thoughts are the story's:
// they do not use up the day's two, and they wait for a quiet moment (never while keying) [R12.2].
// Thoughts about what has just been skipped past go: the one on screen and any still waiting for a quiet
// moment. When a question goes on the desk, or a Judge skips ahead, only what comes next is thought.
let thoughtGen = 0;
function clearThoughts() {
  thoughtGen += 1;
  clearTimeout(thoughtTimer);
  storyPending = false;
  const el = desk?.thought;
  if (el) { clearTimeout(el.__clear); el.classList.remove('on'); el.textContent = ''; }
}
function orderThought(text, giveUpMs = 9000) {
  if (!text) return;
  const until = now() + giveUpMs;
  const gen = thoughtGen;
  const attempt = () => {
    if (!desk || gen !== thoughtGen) return;
    if (!thoughtBlocked()) { showThought({ text, judge: true }); return; }
    if (now() < until) setTimeout(attempt, 300);
  };
  attempt();
}
// An upright phone [R15.3]: the order's card covers the wall, so the forms open by themselves there.
const PHONE_FORMS_MS = 4000; // time to read the thought about the forms first
let formsTimer = null;
const uprightPhone = () => isPhoneUpright(window.innerWidth, window.innerHeight);
function orderDeps(form) {
  return {
    engine: audio,
    spot: office.formSpot,
    form,
    work: office.work,
    light: office.light,
    // The pools of light: the key, the codebook, Vane's notes and the letter to Ada [R18.3].
    holes: () => [office?.office.querySelector('.station'), office?.codebookSpot.querySelector('.morse-chart'), office?.notes?.el, office?.notes?.page, office?.letter?.el, office?.pile?.el],
    record: night.record,
    warp: (v) => night.setWarpFloor(Math.max(v, strainNow, dreadWarp)),
    letter: office.letter,
    tap: (letter, { hand: h, speed = 1, level } = {}) => {
      if (!audio.ready) return null;
      const r = playLetter(audio, letter, { speed, freq: KEY_TONE_HZ, ...(h ? { hand: h } : {}), ...(level ? { level } : {}) });
      if (r && desk) animateArm(r.schedule, r.end);
      return r;
    },
    nowS: () => (audio.ready ? audio.ctx.currentTime : 0),
    lineHand: () => LINE_HAND,
    letterGapMs: () => LINE_LETTER_GAP_MS,
    busy: () => reader.pressing || !!reader.pattern || now() - lastInputAt < 1500,
    paused: () => !!options?.isOpen || document.hidden,
    thought: (text) => orderThought(text),
    caption: (name) => captions.show(name),
    calm: () => reduceFlashing(),
    music: () => data.settings.music,
    still: () => reduceMotion(),
    muffle: (on) => audio.muffle(on),
    onStopped: () => game.dispatch({ type: 'ORDER_STOPPED' }),
    onRelief: () => game.dispatch({ type: 'ORDER_RELIEF' }),
    onLost: () => game.dispatch({ type: 'ORDER_LOST_DONE' }),
    // The sign has been read (ASK NOW): the forms on the wall catch the light and take clicks, and the
    // operator looks at them. On an upright phone the card covers them, so they come up by themselves
    // once the thought has been read [R18.3, R18.4].
    onSignRead: () => {
      // Only while the forms can still be opened: not once a question is on the desk.
      if (!['sign', 'pile', 'list'].includes(st().order?.step)) return;
      office?.pile?.setLive(true);
      orderThought(ORDER_THOUGHTS.forms);
      if (!uprightPhone()) return;
      clearTimeout(formsTimer);
      formsTimer = setTimeout(() => { if (st().order?.step === 'sign') game.dispatch({ type: 'ORDER_PILE_OPEN' }); }, PHONE_FORMS_MS);
    },
  };
}
// The pile, the forms laid out, the list and "Ask it ...?" are cards over the desk; the game decides which
// one is up (`ORDER_PILE`, `ORDER_LIST`, `ORDER_PICK`) and the scene muffles the room behind them [R18.4].
let pileSheet = null;
let orderList = null;
let orderConfirm = null;
function closeOrderCards() {
  pileSheet?.close();
  orderList?.remove();
  orderConfirm?.remove();
  pileSheet = orderList = orderConfirm = null;
  office?.order?.muffle(false);
}
const dayForms = () => st().messages.filter((m) => !m.extra);
function showOrderList(rows) {
  closeOrderCards();
  orderList = mountOrderList(document.body, rows, {
    closable: !uprightPhone(), // on a phone the forms could not be found again under the card
    onPick: (word) => game.dispatch({ type: 'ORDER_PICK', word }),
    onClose: () => { orderList = null; game.dispatch({ type: 'ORDER_PILE_CLOSE' }); },
  });
  office?.order?.muffle(true);
}
function showOrderForms(found) {
  closeOrderCards();
  pileSheet = mountPileSheet(document.body, dayForms(), {
    found,
    closable: !uprightPhone(),
    onWord: (word) => game.dispatch({ type: 'ORDER_WORD', word }),
    onClose: () => { pileSheet = null; game.dispatch({ type: 'ORDER_PILE_CLOSE' }); },
  });
  office?.order?.muffle(true);
}
bus.on('PILE_ADD', (m) => office?.pile?.add(m));
// The forms on the wall catch the light only once ASK NOW has been tapped out (`onSignRead`).
bus.on('ORDER_SIGN', ({ thought }) => office?.order?.open({ thought }));
bus.on('ORDER_TICK', ({ pressure }) => office?.order?.pressure(pressure));
bus.on('ORDER_PILE', ({ open, step, found, rows }) => {
  if (!open) { closeOrderCards(); return; }
  if (step === 'list') showOrderList(rows); else showOrderForms(found);
});
bus.on('ORDER_LIST', ({ rows }) => showOrderList(rows));
bus.on('ORDER_PICK', ({ word, question }) => {
  orderConfirm?.remove();
  orderConfirm = mountOrderConfirm(document.body, { word, question }, {
    onYes: () => { orderConfirm = null; game.dispatch({ type: 'ORDER_CONFIRM' }); },
    onNo: () => { orderConfirm = null; game.dispatch({ type: 'ORDER_BACK' }); },
  });
});
// "Yes": the cards go, the card steps aside, and the question is on the form to key [R18.4a]. The forms
// on the nail have done their work: their light goes out and they take no more clicks.
bus.on('ORDER_TYPING', () => { closeOrderCards(); clearThoughts(); office?.pile?.setLive(false); office?.order?.typing(true); });
// The last letter is typed: the room zooms onto the card [R18.5]. Whatever else is open goes first, the
// codebook or Vane's notes held up close, the forms or the list, so nothing stands between the player and
// what it writes.
bus.on('ORDER_ASKED', ({ question }) => {
  reader.reset();
  toggleCodebook(false);
  closeOrderCards();
  office?.order?.asked({ question });
});
bus.on('ORDER_ANSWER', (a) => { office?.order?.lost(a); toggleCodebook(false); markClues(); });
bus.on('ORDER_KEPT', (k) => { office?.order?.kept(k); toggleCodebook(false); markClues(); });
// It could not answer: the needle has swung back to full (LIVES_SET eases the faults), the crack in the
// glass goes, and the dread lifts for the rest of the night; the waltz plays true [R18.6].
bus.on('ORDER_RELIEF', () => {
  relieved = true;
  office?.light?.crack(false);
  dreadWarp = 0;
  setWarp();
  if (office?.dread) { const lv = office.dread.levels(0); night.setWind(lv.wind); night.setHum(lv.hum); }
  updateNight();
});
bus.on('DAY_STARTED', () => { relieved = false; });
// "Ask again" (Judge mode): the scene and the pile start again, at the list [R18.7].
bus.on('ORDER_RETRIED', ({ rows }) => {
  closeOrderCards();
  office?.order?.open({});
  office?.pile?.setLive(true);
  showOrderList(rows);
});
// Vane's last telegram is handed in: the counter bell, no one there, and his pipe smoke [R18.6].
bus.on('ORDER_LAST', () => {
  playBell(audio);
  captions.show('bell');
  office?.order?.last({ thought: ORDER_THOUGHTS.last });
});
bus.on('DAY_STARTED', () => { closeOrderCards(); office?.order?.stop(); office?.pile?.clear(); office?.pile?.setLive(false); });
// The run is over (the epilogue or the closing notice, also by a Judge jump): no order goes on [R18].
bus.on('RUN_FINISHED', () => { closeOrderCards(); office?.order?.stop(); });
// The line dies with the order open (the last life lost while the question is typed): the order dies
// with it, so no heartbeat or stuttering lamp goes on under the dead line and its notice [R5.5].
bus.on('GAME_OVER', () => { clearTimeout(formsTimer); closeOrderCards(); office?.order?.stop(); });

// ---- Kiroween Judge mode [R13] ------------------------------------------------

let solving = false; // the Judge is typing a letter or a message right now
let judgeScare = null; // 0..1 from `?dread=`, or null for the director's own value
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let keyRaf = 0;

// A sent letter played by the Judge: the telegraph tone with the key lever, no sounder clicks.
function playSent(letter, speed) {
  audio.unlock();
  const h = playLetter(audio, letter, { speed, clicks: false });
  if (!h || !desk) return h;
  cancelAnimationFrame(keyRaf);
  const step = () => {
    if (!desk || !audio.ready) return;
    const t = audio.ctx.currentTime;
    setKeyDown(desk.stage, armDownAt(h.schedule, t));
    if (t < h.end + 0.05) keyRaf = requestAnimationFrame(step);
    else setKeyDown(desk.stage, false);
  };
  keyRaf = requestAnimationFrame(step);
  return h;
}

// "Send it for me" / "Receive it for me" [R13.3b]: plays each letter with the same sequencer as the game, then counts it.
async function autoSolve(scope = 'message') {
  if (st().screen === 'morning') { game.dispatch({ type: 'JUDGE_SKIP' }); return; } // solves the riddle
  if (solving || st().screen !== 'playing') return;
  solving = true;
  recv.stop();
  reader.reset();
  try {
    do {
      const s = st();
      if (s.screen !== 'playing') break;
      const l = s.message?.letters[s.pos];
      if (!l) break;
      const speed = SOLVE_SPEED;
      const h = s.message.role === 'receive' ? playReceived(l, speed) : playSent(l, speed);
      const soundMs = h ? Math.max(0, (h.end - audio.ctx.currentTime) * 1000) : 200;
      await sleep(soundMs + (s.message.role === 'receive' ? 380 : 260) / speed);
      const after = st();
      if (after.screen !== 'playing' || after.pos !== s.pos || after.msgIndex !== s.msgIndex) break;
      lastInputAt = now();
      if (s.message.role === 'send') tapeLetter(l); // as if keyed; a received letter goes on with LETTER_OK
      game.dispatch({ type: 'HEARD', msgIndex: s.msgIndex, index: s.pos });
      game.dispatch({ type: 'INPUT', t: now() });
      game.dispatch({ type: 'LETTER', letter: l, t: now() });
    } while (scope === 'message');
  } finally {
    solving = false;
    if (receiving()) playCurrent(NEXT_LETTER_PAUSE_MS);
  }
}

// "Make a mistake" [R13.3e]: one wrong letter on the telegram in hand, so a judge sees a life go
// (the needle, the static, the faults by lives left). A received letter counts as heard first.
function judgeMistake() {
  const s = st();
  const expected = s.message?.letters[s.pos];
  if (solving || s.screen !== 'playing' || !expected) return;
  audio.unlock();
  if (s.message.role === 'receive') game.dispatch({ type: 'HEARD', msgIndex: s.msgIndex, index: s.pos });
  game.dispatch({ type: 'LETTER', letter: expected === 'E' ? 'T' : 'E', t: now() });
}
function judgeSetScare(v) { judgeScare = v === null ? null : Math.min(1, Math.max(0, v)); director.setOverride(judgeScare); updateNight(); }

// What the panel's desk tools need to know about the screen [R13.3].
function judgeView() {
  const s = st();
  const show = story ? 'story' : epilogue ? 'epilogue' : cutscene ? 'cutscene' : null;
  return {
    screen: s.screen, mode: s.mode, day: s.day, morningN: s.morning?.n, tutorialDay: s.tutorial?.day, role: s.message?.role, letterLeft: !!s.message?.letters[s.pos],
    solving, show, riddleOpen: !!s.morning && !s.morning.solved && !s.morning.cutscene,
    moreToCome: !!s.clock && s.msgIndex < s.messages.length,
    dawnNext: !!s.clock && s.msgIndex >= s.messages.length && !s.order,
    pileReady: s.screen === 'order' && s.order?.phase === 'open' && s.order.step === 'sign' && !pointing,
    beforeSign: s.mode === 'night' && s.day === 3 && (!s.order || ['idle', 'given'].includes(s.order.phase)),
    forgiving: !!s.message?.extra && !s.message.question,
    choosing: s.screen === 'order' && s.order?.phase === 'open' && s.order.step !== 'typing',
    keeping: s.screen === 'order' && s.order?.phase === 'failing' && !!office?.order?.keeping,
    losing: s.screen === 'order' && s.order?.phase === 'lost' && !!office?.order?.losing,
  };
}

// "Skip to the last telegram" [R13.3k]: the failing loves break off, the night lets go, and Vane's last
// telegram is handed in at once, with only its own thought.
function judgeSkipToEnd() {
  audio.unlock();
  clearThoughts();
  if (office?.order?.losing) { office.order.skipLost(); return; } // "Skip to the notice" [R18.7]
  office?.order?.skipToEnd();
}

// "Ask again" while the wrong question's end plays [R18.7]: it breaks off, and the order opens again at
// the list, as from the notice's own "Ask again".
function judgeAskAgain() {
  audio.unlock();
  clearThoughts();
  office?.order?.skipLost();
  if (st().screen === 'orderLost') game.dispatch({ type: 'ORDER_RETRY' });
}

// "Ask the right question" [R13.3, R18.9]: from the sign, the forms or the list, the question the thing
// cannot answer goes on the desk to be sent, with "Send it for me" or "Mark as done" as any telegram.
function judgeRightQuestion() {
  audio.unlock();
  clearTimeout(formsTimer); // a phone's forms, still to come up by themselves, need not
  game.dispatch({ type: 'JUDGE_ORDER', step: 'ask', word: ORDER_RIGHT_WORD });
}

// "Skip to the last puzzle" [R13.3, R18.9]: Day 3's work counts as done, all its forms hang on the nail,
// and the sign comes at once.
function judgeLastPuzzle() {
  audio.unlock();
  recv.stop();
  reader.reset();
  clearThoughts(); // the telegrams skipped past have nothing more to say
  game.dispatch({ type: 'JUDGE_ORDER', step: 'sign' });
}

// "Open the forms" [R13.3, R18.9]: the pile in the corner lights up for a moment, so a judge sees where
// the forms lie and what a player clicks, then it opens as on a click.
const JUDGE_POINT_MS = 1300;
let pointing = null;
function judgeOpenForms() {
  const pile = office?.pile?.el;
  if (pointing || !pile) return;
  audio.unlock();
  pile.classList.add('judge-point');
  pointing = setTimeout(() => {
    pointing = null;
    pile.classList.remove('judge-point');
    game.dispatch({ type: 'ORDER_PILE_OPEN' });
  }, JUDGE_POINT_MS);
}

// The forms on the nail glow only while they can still be opened: the order open, no question on the
// desk yet. Left by any other way (a Judge jump to another chapter, the game over, the epilogue), their
// light, a Judge's flare and the open they were about to do all go, so nothing shines that does nothing.
bus.on('SCREEN', () => {
  const s = st();
  if (s.screen === 'order' && s.order?.phase === 'open' && s.order.step !== 'typing') return;
  office?.pile?.setLive(false);
  office?.pile?.el.classList.remove('judge-point');
  clearTimeout(pointing);
  pointing = null;
});

// The dawn of the night on the desk (`?dawn`, for checks): a Night Shift day on the desk first, then the
// dawn and its notice [design 13].
function judgeDawn() {
  audio.unlock();
  if (st().mode !== 'night') game.dispatch({ type: 'JUDGE_SET_MODE', mode: 'night' });
  if (['playing', 'messageDone', 'waiting'].includes(st().screen) && office) { game.dispatch({ type: 'JUDGE_DAWN' }); return; }
  game.dispatch({ type: 'JUDGE_JUMP_DAY', day: st().day || 1 });
  setTimeout(() => game.dispatch({ type: 'JUDGE_DAWN' }), 400);
}

// Before any Judge chapter: whatever is on screen goes at once, with no fade, so the jump is
// immediate from anywhere: the story, a morning or its cutscene, or the epilogue [R13.3a].
function judgeCut() {
  const shows = [story, epilogue, cutscene];
  story = null; // cleared first: a show's own end moves the game on only while it is the current one
  epilogue = null;
  cutscene = null;
  for (const h of shows) h?.cut();
  leaveMorning();
}

// "Skip" [R13.3c]: a slide show (the story, a cutscene, the epilogue) ends as with Esc, and the game
// goes on from its end; on a telegram, "Mark as done" writes it out and stamps it; anywhere else, the next
// message (or a morning's riddle solved).
function judgeSkip() {
  const show = story ?? epilogue ?? cutscene;
  if (show) show.skip();
  else if (st().screen === 'playing') {
    recv.stop();
    reader.reset();
    game.dispatch({ type: 'JUDGE_FINISH' });
  } else game.dispatch({ type: 'JUDGE_SKIP' });
}
// "Mark as done" fills in the rest of the form, and the rest of the tape, before its stamp comes down.
bus.on('JUDGE_FILLED', ({ from, next }) => {
  desk?.row.setPos(next);
  const letters = st().message?.letters ?? '';
  for (let i = from; i < next; i++) {
    tapeLetter(letters[i]);
    if (tapeWords.has(i + 1)) office?.tape.gap();
  }
});

// "Game over" [R13.3f]: from anywhere. Off a night desk (a slide show, a morning, the epilogue), the
// night comes first, as for "Dawn".
function judgeGameOver() {
  audio.unlock();
  if (['playing', 'messageDone', 'waiting', 'dayIntro', 'dayStats', 'gameOver'].includes(st().screen) && office) {
    game.dispatch({ type: 'JUDGE_FORCE_GAMEOVER' });
    return;
  }
  game.dispatch({ type: 'JUDGE_JUMP_DAY', day: st().day || 1, mode: 'night' });
  setTimeout(() => game.dispatch({ type: 'JUDGE_FORCE_GAMEOVER' }), 400);
}

// "Play the story" [R13.3g]: from slide 1, or from slide N with `?story=N`.
function judgeStory(from = 0) {
  if (story) return; // already playing
  audio.unlock();
  storyFrom = from;
  game.dispatch({ type: 'JUDGE_STORY' });
}

if (judge) {
  mountJudge(document.body, {
    dispatch: (e) => { audio.unlock(); return game.dispatch(e); },
    audioReady: () => audio.ready,
    view: judgeView,
    autoSolve: () => autoSolve('message'),
    mistake: judgeMistake,
    openForms: judgeOpenForms,
    lastPuzzle: judgeLastPuzzle,
    rightQuestion: judgeRightQuestion,
    skipToEnd: judgeSkipToEnd,
    askAgain: judgeAskAgain,
    cut: judgeCut,
    skip: judgeSkip,
    gameOver: judgeGameOver,
    story: () => judgeStory(0),
    morning: (n) => { audio.unlock(); game.dispatch({ type: 'JUDGE_MORNING', n }); },
    epilogue: () => { audio.unlock(); game.dispatch({ type: 'JUDGE_JUMP_DAY', day: 'epilogue' }); }, // [R20.11]
    order: (step) => { audio.unlock(); game.dispatch({ type: 'JUDGE_ORDER', step }); }, // [R18.9]
    exit: () => { window.location.href = window.location.pathname; }, // back to the start screen, no Judge
  }, { welcome: !query.has('story') && !query.has('dawn') && !query.has('morning') && !query.has('epilogue') });
  // Lives always fall in Judge mode, but the last one holds: game over only from "Game over" [R13.3d].
  game.dispatch({ type: 'JUDGE_INFINITE', on: true });
  // Dev query strings for checks, Judge mode only [design 13]: `?story=5` the story from slide 5,
  // `?dawn` the dawn of Day 1, `?dread=0.9` the late-night room at once, `?mode=day` Day Shift first
  // (with `?story=N`, the Day Shift story).
  if (query.get('mode') === 'day') game.dispatch({ type: 'JUDGE_SET_MODE', mode: 'day' });
  if (query.has('dread')) judgeSetScare(Number(query.get('dread')) || 0);
  if (query.has('story')) judgeStory(Math.max(0, (Number(query.get('story')) || 1) - 1));
  else if (query.has('dawn')) judgeDawn();
  // `?epilogue` plays the epilogue at once [R20.11].
  else if (query.has('epilogue')) game.dispatch({ type: 'JUDGE_JUMP_DAY', day: 'epilogue' });
  // `?morning=1` opens Morning 1; `&cutscene` goes straight on to its cutscene [R20].
  else if (query.has('morning')) {
    game.dispatch({ type: 'JUDGE_MORNING', n: Number(query.get('morning')) || 1 });
    if (query.has('cutscene')) game.dispatch({ type: 'MORNING_CUTSCENE' });
  }
}

// A mode picked, but nothing played yet (the story offer, or the first tutorial question): Esc goes back to
// the start card, as there is no run to lose, instead of "Line Held" and its End game [R1.4].
const beforeFirstDay = () => st().screen === 'storyOffer' || (st().screen === 'tutorialDialog' && !st().day);
window.addEventListener('keydown', (e) => {
  // `defaultPrevented`: this Esc closed Options, which listens first; that is all it does.
  if (e.key !== 'Escape' || e.defaultPrevented || options?.isOpen || !beforeFirstDay()) return;
  e.preventDefault();
  game.dispatch({ type: 'END_GAME' });
});

options = mountOptions(document.body, {
  getData: () => data,
  setValue: (key, value) => {
    data = setSetting(data, key, value);
    store.save(data);
    applySettings();
  },
  inRun: () => st().screen !== 'start' && !beforeFirstDay(), // no End game while there is nothing to end
  // Esc puts a morning's close-up away, or skips the story or a cutscene, without opening Options [R20.7, R17.5].
  // The order's cards take it too: it puts them back, or on a phone, where they stay, does nothing [R18.4].
  // Before the first day it goes back to the start card (beforeFirstDay). On the Judge welcome card it leaves
  // Judge mode (judge.js), and does not open Options behind it [R13.6].
  escapeTaken: () => !!morningUi?.open || !!cutscene || !!story || !!epilogue || !!pileSheet || !!orderList || !!orderConfirm || beforeFirstDay()
    || !!document.querySelector('.judge-welcome'),
  handLine,
  onForgetHand: () => { hand.forget(); data = setHand(data, null); store.save(data); showHand(); return handLine(); },
  onEndGame: () => game.dispatch({ type: 'END_GAME' }),
  onOpenChange: (open) => {
    updateNight(); // the director holds its clock while Options is open
    if (open) { reader.cancel(); reader.reset(); recv.stop(); } else if (inTutorial() && listeningSheet()) playTutorLetter(400); else if (receiving()) playCurrent(NEXT_LETTER_PAUSE_MS);
    bus.emit(open ? 'PAUSE' : 'RESUME'); // game time pauses while open [design 11]
    audio.hold(open && st().screen !== 'start'); // Line Held: every sound stops where it is [R10.1b]
  },
});

applySettings();
render();
if (query.get('test') === '1') window.__nightShift = { game, bus, audio, night, dayMusic, director, playHorror, captions, lastWarning: () => lastWarning(), office: () => office, store, audioBlocked: () => audioBlocked }; // hook for the browser check only
export { bus, game, options };
