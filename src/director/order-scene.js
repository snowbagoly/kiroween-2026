// The open order, seen and heard [design 19, R18.2 to R18.7]. It only listens: core/game.js runs the
// order (director/order.js), and main.js hands this scene the events and what it needs to play them.
// No clock to beat: the pressure (0 to 1, from the order) drives it all, and then holds. The pile, the
// forms and the list (office/pile.js, office/order-list.js) are main.js's; the scene only muffles the
// room while they are open, steps the card aside while the question is typed, and plays what the thing
// writes once it is asked: zoomed in on the card, with the player's hands off the key.
//
// `deps`: { engine, spot (the desk's form spot), form (the telegram form, faded out while it is open),
//   work (the tape strip and its meter: lit, with the form, while the question is typed),
//   light (office/light.js), holes() (what stays lit), record (the phonograph), warp(v) (the record's
//   warp floor), letter (the letter to
//   Ada), tap(letter, { hand, speed, level }) -> { end } | null (plays a letter on the sounder, end on the
//   audio clock), nowS() (the audio clock), lineHand() ({ dot, dash, gap } in seconds: what it keys "in
//   the player's hand" is in their ink, at the line's speed), letterGapMs(),
//   busy() (the player is keying or typing), paused() (Options open, or the tab hidden), thought(text),
//   caption(name), calm() ("Reduce flashing"), still() (reduced motion), muffle(on), music() (the Music
//   setting), onStopped(), onLost(), onSignRead() (ASK NOW has been tapped out), onRelief() (it could not
//   answer: the operator is free) }
import { heartbeat } from '../audio/fault-sound.js';
import { VANE_HAND } from '../audio/sequencer.js';
import { ADVERT, ORDER_DEMAND, LOST_SILENCE_MS, LOST_PAUSE_MS } from './order.js';
import { mountOrderCard } from '../office/order-card.js';

export const ORDER_HEART_BPM = { from: 50, to: 115, race: 130 }; // design 19
export const ORDER_RACE_MS = 3000; // each answer races the heart for this long
export const ORDER_DIM_STEPS = 5; // the room darkens in steps towards 85 % [design 19]
export const ORDER_DIM_MAX = 0.85;
export const ORDER_WALTZ = { speed: 0.8, cents: 50 }; // a quarter tone flat
export const SMOKE_MS = 6000;
export const ZOOM_MS = 2400; // the room eases onto the card, and back [R18.5]
export const ZOOM_DIM = 0.94; // the rest falls into the dark while zoomed
// The loves it gives back are tapped this much faster than their own speed (each still slower than the
// last), so the failing takes about half a minute, not a whole one.
export const ATTEMPT_PACE = 1.5;
export const DEMAND_PAUSE_MS = 2500; // after ASK NOW, before the advertisement starts [R18.2]
// Everything the thing keys in the order goes this much faster than the line's speed: the player only
// listens and reads here, and at 10 words a minute the scene dragged. Each tap's own speed is on top.
export const ORDER_TAP_SPEED = 2;
// How dark the room is at a pressure: in steps, never quite black.
export const orderDim = (p) => (Math.floor(Math.min(1, Math.max(0, p)) * ORDER_DIM_STEPS) / ORDER_DIM_STEPS) * ORDER_DIM_MAX;
// The advertisement's letters, and which ones end a word.
const ADVERT_LETTERS = ADVERT.replace(/ /g, '');
const ADVERT_WORD_ENDS = new Set(ADVERT.split(' ').reduce((ends, w) => ends.concat((ends.at(-1) ?? -1) + w.length), []));

export function createOrderScene(deps) {
  let card = null;
  let running = false;
  let p = 0; // the pressure
  let zoomed = false;
  let zoomRaf = 0;
  let advIdx = 0;
  let advTimer = null;
  let heartTimer = null;
  let raceUntil = 0;
  let talking = false; // it is answering, or failing: the advert waits
  let hushed = false; // the question is on the desk: the advert is silent until it is asked [R18.4a]
  let keeping = false; // it is failing to answer the right question, up to Vane's last telegram [R18.6]
  let losing = false; // it is answering a wrong question, up to the lamp going out [R18.7]
  let relief = ''; // the operator's thought once it is over, for a Judge skip as much as for the end
  let attemptsKept = []; // the loves it tries, so a Judge skip can write them all on the card
  let released = false; // it is over: the order's dark lets go of the room [R18.6]
  let timers = [];
  let stutterTimer = null;
  let captioned = false;
  // Answers play one after another, never over each other; a new epoch (the failing, or a stop) drops
  // whatever is still queued or tapping.
  let epoch = 0;
  let queue = Promise.resolve();
  let failing = false;
  const onMove = () => { if (running && !failing) requestAnimationFrame(dim); }; // the pools of light follow the room
  const later = (ms, f) => { const t = setTimeout(() => { timers = timers.filter((x) => x !== t); f(); }, ms); timers.push(t); return t; };
  const wait = (ms) => new Promise((r) => later(ms, r));
  // Holds while Options is open, then goes on [R18.8].
  const whenFree = async () => { while (running && deps.paused()) await wait(300); };
  const tapMs = (h, fallback = 500) => (h ? Math.max(0, (h.end - deps.nowS()) * 1000) : fallback);

  // The sign opens with its demand, tapped once in the player's own hand. Then the sign has been read
  // (`onSignRead`: the forms on the wall catch the light), and a moment later the advertisement begins.
  // A question already on the desk (a quick pick, or a Judge's "Ask the right question") ends it there.
  async function demandStep() {
    const my = epoch;
    const alive = () => running && epoch === my && !talking && !hushed;
    await tapOut(ORDER_DEMAND, { write: (t) => card?.demand(t) }, { hand: deps.lineHand(), speed: 1, alive });
    if (!alive()) return;
    deps.onSignRead?.();
    advTimer = setTimeout(advertStep, DEMAND_PAUSE_MS);
  }

  // The sounder taps the advertisement in the player's own hand, once, louder and faster with the
  // pressure; it waits while the player keys or types, or while it answers.
  function advertStep() {
    advTimer = null;
    if (!running || talking || hushed) return;
    if (deps.paused() || deps.busy()) { advTimer = setTimeout(advertStep, 300); return; }
    // Once, all the way through; then it stays written on the card and the sounder falls quiet, the
    // heartbeat and the waltz keeping the pressure [R18.3].
    if (advIdx >= ADVERT_LETTERS.length) return;
    const speed = (1 + 0.7 * p) * ORDER_TAP_SPEED;
    const h = deps.tap(ADVERT_LETTERS[advIdx], { hand: deps.lineHand(), speed, level: 0.16 + 0.2 * p });
    const ms = tapMs(h);
    const i = advIdx;
    advIdx += 1;
    later(ms, () => card?.advert(i + 1));
    const gap = deps.letterGapMs() / speed;
    advTimer = setTimeout(advertStep, ms + gap + (ADVERT_WORD_ENDS.has(i) ? gap * 1.4 : 0));
  }

  // A heartbeat that starts slowly and quickens with the pressure, racing for a moment at each answer.
  function heartStep() {
    heartTimer = null;
    if (!running) return;
    if (!deps.paused()) {
      heartbeat(deps.engine, { level: 0.35 + 0.45 * p });
      if (!captioned) { captioned = true; deps.caption('heartbeat'); }
    }
    const bpm = performance.now() < raceUntil ? ORDER_HEART_BPM.race : ORDER_HEART_BPM.from + (ORDER_HEART_BPM.to - ORDER_HEART_BPM.from) * p;
    heartTimer = setTimeout(heartStep, 60000 / bpm);
  }

  // Now and then the lamp stutters, harder with the pressure; never with "Reduce flashing" [R18.8].
  function stutterStep() {
    stutterTimer = null;
    if (!running) return;
    if (!deps.calm() && !deps.paused() && !talking) deps.light.flicker(0.2 + 0.4 * p);
    stutterTimer = setTimeout(stutterStep, 9000 + Math.random() * 9000 - p * 4000);
  }

  function dim() {
    if (released) { deps.light.dimAround(0, []); return; }
    if (zoomed && card) deps.light.dimAround(ZOOM_DIM, [card.el]); // only the card stays lit [R18.5]
    // While the question is typed, the form and the tape it goes onto stay lit too, or on a phone, where
    // they fill the screen, the player cannot see what they type [R18.4a].
    else deps.light.dimAround(orderDim(p), [...deps.holes(), card?.el, ...(hushed ? [deps.form, deps.work] : [])]);
  }
  // The room eases onto the card: its pool of light follows it all the way [R18.5]. With reduced motion, a cut.
  function followCard(ms) {
    cancelAnimationFrame(zoomRaf);
    const end = performance.now() + ms + 150;
    const frame = () => { dim(); if (running && performance.now() < end) zoomRaf = requestAnimationFrame(frame); };
    frame();
  }
  function zoomIn() {
    if (!card || zoomed) return;
    const el = card.el;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) { zoomed = true; dim(); return; }
    const s = Math.min(2.1, (window.innerWidth * 0.8) / r.width, (window.innerHeight * 0.7) / r.height);
    const dx = window.innerWidth / 2 - (r.left + r.width / 2);
    const dy = window.innerHeight * 0.46 - (r.top + r.height / 2);
    const ms = deps.still() ? 0 : ZOOM_MS;
    el.style.animation = 'none';
    el.style.zIndex = '40';
    el.style.transition = ms ? `transform ${ms}ms ease-in-out` : 'none';
    el.style.transform = `translate(${dx.toFixed(0)}px, ${dy.toFixed(0)}px) scale(${s.toFixed(3)})`;
    zoomed = true;
    followCard(ms);
  }
  function zoomOut() {
    if (!card || !zoomed) return;
    const el = card.el;
    const ms = deps.still() ? 0 : ZOOM_MS;
    el.style.transition = ms ? `transform ${ms}ms ease-in-out` : 'none';
    el.style.transform = '';
    zoomed = false;
    followCard(ms);
    later(ms + 100, () => { el.style.zIndex = ''; });
  }

  // Taps `text` on the sounder letter by letter, writing it onto `line` as it goes. `upTo` letters only.
  // What tapOut would have written of `text` by its end: its letters up to `upTo`, the spaces between.
  const writtenOf = (text, upTo = Infinity) => {
    let shown = '';
    let n = 0;
    for (const c of text) {
      if (c === ' ') { shown += ' '; continue; }
      if (n >= upTo) break;
      shown += c;
      n += 1;
    }
    return shown.trimEnd();
  };

  async function tapOut(text, line, { hand, speed: own, upTo = Infinity, alive = () => running }) {
    const speed = own * ORDER_TAP_SPEED;
    let shown = '';
    let n = 0;
    for (const c of text) {
      if (!alive()) return;
      if (c === ' ') { shown += ' '; await wait(deps.letterGapMs() * 1.2 / speed); continue; }
      if (n >= upTo) break;
      await whenFree();
      if (!alive()) return;
      const h = deps.tap(c, { hand, speed, level: 0.3 });
      await wait(tapMs(h));
      shown += c;
      n += 1;
      line.write(shown);
      await wait(deps.letterGapMs() / speed);
    }
  }

  const api = {
    get running() { return running; },
    // The sign: the form fades out, the card takes its place, and it all begins [R18.2, R18.3].
    open({ thought } = {}) {
      api.stop();
      running = true;
      p = 0;
      zoomed = false;
      advIdx = 0;
      hushed = false;
      keeping = false;
      released = false;
      captioned = false;
      failing = false;
      window.addEventListener('resize', onMove);
      window.addEventListener('scroll', onMove, { capture: true, passive: true });
      deps.form?.classList.add('order-away');
      card = mountOrderCard(deps.spot);
      deps.caption('sounder');
      if (thought) deps.thought(thought);
      // The waltz comes back over the wire, slow and out of tune [R18.3].
      deps.record?.slowDown(ORDER_WALTZ.speed, ORDER_WALTZ.cents);
      deps.warp(0.4);
      later(2500, () => deps.caption('waltz'));
      later(600, demandStep);
      later(1200, heartStep);
      stutterTimer = setTimeout(stutterStep, 8000);
      requestAnimationFrame(dim);
    },
    // The order's pressure, from its ticks.
    pressure(v) {
      if (!running) return;
      const next = Math.min(1, Math.max(0, Number(v) || 0));
      const stepped = orderDim(next) !== orderDim(p);
      p = Math.max(p, next);
      deps.warp(0.4 + 0.6 * p);
      if (stepped) dim();
    },
    // The forms or the list are open: everything heard through a door [R18.3].
    muffle(on) { if (running) deps.muffle?.(!!on); },
    // The question is on the desk, to be typed: the card steps aside, the form shows it, and the advert
    // falls silent so the player hears only their own hand; the heartbeat and the waltz go on [R18.4a].
    typing(on) {
      if (!running || !card) return;
      hushed = !!on;
      if (hushed) clearTimeout(advTimer);
      else if (!advTimer && !talking) advertStep();
      card.hide(!!on);
      if (on) deps.form?.classList.remove('order-away');
      else deps.form?.classList.add('order-away');
      dim();
    },
    // The last letter is typed: the form goes, the card comes back with the question on its line, and the
    // room zooms onto it, the player's hands off the key [R18.5].
    asked({ question }) {
      if (!running || !card) return;
      deps.muffle?.(false);
      deps.form?.classList.add('order-away');
      card.hide(false);
      card.question(question);
      card.clearAnswers();
      card.failing(); // the advertisement folds away to leave room for what it writes
      zoomIn();
    },
    // Any question but love has an answer, and then it keeps its terms: its answer, a silence, the two
    // lines, the lamp out and the figure in [R18.5, R18.7].
    async lost({ text, lines }) {
      if (!running || !card || failing) return;
      failing = true;
      losing = true;
      epoch += 1;
      const my = epoch;
      const alive = () => running && epoch === my && !!card;
      talking = true;
      clearTimeout(advTimer);
      raceUntil = performance.now() + ORDER_RACE_MS;
      const answer = card.line({ hand: 'operator' });
      await wait(900);
      await tapOut(text, answer, { hand: deps.lineHand(), speed: 1.5, alive });
      if (!alive()) return;
      // Silence: the sounder, the heart and the waltz stop [R18.7].
      clearTimeout(heartTimer);
      deps.record?.cut();
      await wait(LOST_SILENCE_MS);
      for (const [i, l] of lines.entries()) {
        if (!alive()) return;
        const ln = card.line({ hand: 'operator' });
        await tapOut(i < lines.length - 1 ? `${l} STOP` : l, ln, { hand: deps.lineHand(), speed: 1.2, alive });
        await wait(LOST_PAUSE_MS);
      }
      if (!alive()) return;
      deps.caption('heartbeat');
      // The sounder races, the lamp goes out, and someone stands in the room [R18.7].
      for (let k = 0; k < 14 && alive(); k++) { deps.tap('E', { speed: 1.8, level: 0.3 }); await wait(140); }
      if (!alive()) return;
      deps.light.snap();
      deps.light.lightsOut(() => {
        if (epoch !== my) return; // a Judge skip has already ended it (skipLost)
        losing = false;
        running = false;
        cancelAnimationFrame(zoomRaf);
        card?.remove();
        card = null;
        deps.light.dimAround(0, []);
        deps.onLost();
      });
    },
    // Judge "Skip to the notice" and "Ask again" [R13.3]: the wrong question's end breaks off where it is,
    // in the dark, and the notice comes at once, as when the lamp has gone out (onLost).
    skipLost() {
      if (!running || !losing) return;
      epoch += 1; // whatever it is still tapping, or waiting for, stops here
      losing = false;
      running = false;
      clearTimeout(heartTimer);
      clearTimeout(advTimer);
      deps.record?.cut();
      cancelAnimationFrame(zoomRaf);
      card?.remove();
      card = null;
      deps.light.dimAround(0, []);
      deps.onLost();
    },
    get losing() { return losing; },
    // A question about love: it tries the loves it has heard, each slower and breaking off sooner, each
    // signature struck; then it stops dead, and everything with it [R18.6].
    async kept({ attempts, thought, relief: free }) {
      if (!running || !card || failing) return;
      failing = true;
      keeping = true;
      relief = free;
      attemptsKept = attempts;
      epoch += 1; // an answer still tapping stops where it is
      const my = epoch;
      const alive = () => running && epoch === my;
      talking = true;
      clearTimeout(advTimer);
      card.failing();
      raceUntil = performance.now() + ORDER_RACE_MS;
      card.clearAnswers();
      for (const a of attempts) {
        await wait(700);
        if (!alive()) return;
        const line = card.line({ hand: a.hand });
        await tapOut(a.text, line, { hand: a.hand === 'vane' ? VANE_HAND : null, speed: a.speed * ATTEMPT_PACE, upTo: a.cut, alive });
        if (!alive()) return;
        line.breakOff(a.from);
        await wait(900);
      }
      if (!alive()) return;
      // Dead, in the middle of a letter: one lone dot, and nothing after it.
      deps.tap('E', { speed: 0.45, level: 0.25 });
      await wait(260);
      if (!alive()) return;
      clearTimeout(heartTimer);
      clearTimeout(stutterTimer);
      deps.record?.cut();
      deps.record?.slowDown(1, 0);
      deps.light.watched(false);
      deps.light.nearer(0);
      deps.letter?.light(false);
      // The heart slows and stops; the light comes back.
      // A Judge's skip from here on has done the rest itself (skipToEnd): nothing more of this plays.
      for (const ms of [1100, 1500, 2000]) { await wait(ms); if (!alive()) return; heartbeat(deps.engine, { level: 0.25 }); }
      zoomOut();
      deps.light.dimAround(0, []);
      deps.thought(thought);
      await wait(4500);
      if (!alive()) return;
      deps.warp(0);
      deps.record?.setOn(deps.music());
      // It is over: the needle swings back to full, the dread lifts, the room's dark lets go, the waltz
      // plays true, and the operator breathes. Only then the bell, and Vane's last telegram [R18.6].
      released = true;
      dim();
      deps.onRelief?.();
      keeping = false; // the night has let go: nothing is left for a Judge to skip
      await wait(600);
      if (!alive()) return;
      deps.thought(relief);
      await wait(5500);
      if (!alive()) return;
      running = false;
      deps.onStopped();
    },
    // Judge "Skip to the last telegram" [R13.3k]: the failing breaks off where it is, the card is written
    // out in full as it would have been, the room comes back and the night lets go as after it (the needle full, the dread gone, the waltz true), the operator
    // thinks it is over, and then Vane's last telegram comes.
    skipToEnd() {
      if (!running || !keeping) return;
      epoch += 1; // whatever it is still tapping, or waiting for, stops here
      const my = epoch;
      keeping = false;
      // The card as it would have been at the end: every love it tried, broken off where it faltered,
      // each signature struck.
      if (card) {
        card.clearAnswers();
        for (const a of attemptsKept) {
          const line = card.line({ hand: a.hand });
          line.write(writtenOf(a.text, a.cut));
          line.breakOff(a.from);
        }
      }
      clearTimeout(heartTimer);
      clearTimeout(stutterTimer);
      deps.record?.slowDown(1, 0);
      deps.record?.setOn(deps.music());
      deps.warp(0);
      deps.light.watched(false);
      deps.light.nearer(0);
      deps.letter?.light(false);
      released = true;
      zoomOut();
      dim();
      deps.onRelief?.();
      later(600, () => deps.thought(relief));
      later(5000, () => { if (epoch !== my) return; running = false; deps.onStopped(); });
    },
    get keeping() { return keeping; },
    // Vane's last telegram on the desk: the card goes, the form comes back, and pipe smoke rises off it
    // past the lamp [R18.6]. With reduced motion (CSS), a faint haze instead.
    last({ thought } = {}) {
      api.stop();
      deps.form?.classList.remove('order-away');
      deps.spot.insertAdjacentHTML('beforeend', '<div class="pipe-smoke" aria-hidden="true"><svg viewBox="0 0 120 400"><path d="M60 395 C40 340 82 300 60 250 C38 200 84 160 62 110 C44 70 74 40 64 4"/><path class="ps2" d="M64 395 C82 350 44 310 66 262 C86 214 46 176 66 128 C82 88 54 50 70 10"/></svg></div>');
      const smoke = deps.spot.lastElementChild;
      deps.caption('pipe');
      setTimeout(() => smoke.remove(), SMOKE_MS + 1500);
      if (thought) setTimeout(() => deps.thought(thought), 900);
    },
    // Leaves everything as it was (a new day, a Judge jump, the end of the order).
    stop() {
      running = false;
      talking = false;
      failing = false;
      keeping = false;
      losing = false;
      released = false;
      epoch += 1;
      queue = Promise.resolve();
      window.removeEventListener('resize', onMove);
      window.removeEventListener('scroll', onMove, { capture: true });
      clearTimeout(advTimer);
      clearTimeout(heartTimer);
      clearTimeout(stutterTimer);
      cancelAnimationFrame(zoomRaf);
      timers.forEach(clearTimeout);
      timers = [];
      zoomed = false;
      deps.muffle?.(false);
      card?.remove();
      card = null;
      deps.form?.classList.remove('order-away');
      deps.light.dimAround(0, []);
      deps.light.nearer(0);
      deps.letter?.light(false);
      deps.record?.slowDown(1, 0);
      deps.record?.setOn(deps.music()); // back from a cut, if it was stopped mid-failing
      deps.warp(0);
    },
  };
  return api;
}
