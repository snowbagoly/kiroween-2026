// The open order, seen and heard [design 19, R18.2 to R18.6]. It only listens: core/game.js runs the
// order (director/order.js), and main.js hands this scene the events and what it needs to play them.
// No clock to beat: the pressure (0 to 1, from the order) drives it all, and then holds.
//
// `deps`: { engine, spot (the desk's form spot), form (the telegram form, faded out while it is open),
//   light (office/light.js), holes() (what stays lit), record (the phonograph), warp(v) (the record's
//   warp floor), letter (the letter to
//   Ada), tap(letter, { hand, speed, level }) -> { end } | null (plays a letter on the sounder, end on the
//   audio clock), nowS() (the audio clock), playerHand() ({ dot, dash, gap } in seconds), letterGapMs(),
//   busy() (the player is keying or typing), paused() (Options open, or the tab hidden), thought(text),
//   caption(name), calm() ("Reduce flashing"), music() (the Music setting), onStopped() }
import { heartbeat } from '../audio/fault-sound.js';
import { VANE_HAND } from '../audio/sequencer.js';
import { ADVERT } from './order.js';
import { mountOrderCard } from '../office/order-card.js';

export const ORDER_HEART_BPM = { from: 50, to: 115, race: 130 }; // design 19
export const ORDER_RACE_MS = 3000; // each answer races the heart for this long
export const ORDER_DIM_STEPS = 5; // the room darkens in steps towards 85 % [design 19]
export const ORDER_DIM_MAX = 0.85;
export const ORDER_WALTZ = { speed: 0.8, cents: 50 }; // a quarter tone flat
export const SMOKE_MS = 6000;
// The loves it gives back are tapped this much faster than their own speed (each still slower than the
// last), so the failing takes about half a minute, not a whole one.
export const ATTEMPT_PACE = 1.5;
// How dark the room is at a pressure: in steps, never quite black.
export const orderDim = (p) => (Math.floor(Math.min(1, Math.max(0, p)) * ORDER_DIM_STEPS) / ORDER_DIM_STEPS) * ORDER_DIM_MAX;
// The advertisement's letters, and which ones end a word.
const ADVERT_LETTERS = ADVERT.replace(/ /g, '');
const ADVERT_WORD_ENDS = new Set(ADVERT.split(' ').reduce((ends, w) => ends.concat((ends.at(-1) ?? -1) + w.length), []));

export function createOrderScene(deps) {
  let card = null;
  let running = false;
  let p = 0; // the pressure
  let answered = 0;
  let advIdx = 0;
  let advTimer = null;
  let heartTimer = null;
  let raceUntil = 0;
  let talking = false; // it is answering, or failing: the advert waits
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

  // The sounder taps the advertisement in the player's own hand, louder and faster with the pressure,
  // from the top again each time it ends; it waits while the player keys or types, or while it answers.
  function advertStep() {
    advTimer = null;
    if (!running || talking) return;
    if (deps.paused() || deps.busy()) { advTimer = setTimeout(advertStep, 300); return; }
    if (advIdx >= ADVERT_LETTERS.length) {
      advIdx = 0;
      advTimer = setTimeout(() => { card?.advert(0); advertStep(); }, 1800);
      return;
    }
    const speed = 1 + 0.7 * p;
    const h = deps.tap(ADVERT_LETTERS[advIdx], { hand: deps.playerHand(), speed, level: 0.16 + 0.2 * p });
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

  function dim() { deps.light.dimAround(orderDim(p), [...deps.holes(), card?.el]); }

  // Taps `text` on the sounder letter by letter, writing it onto `line` as it goes. `upTo` letters only.
  async function tapOut(text, line, { hand, speed, upTo = Infinity, alive = () => running }) {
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

  async function playAnswer({ question, text, thought, ada }, my) {
    const alive = () => running && !failing && epoch === my && !!card;
    if (!alive()) return;
    talking = true;
    clearTimeout(advTimer);
    raceUntil = performance.now() + ORDER_RACE_MS;
    // The heart skips a beat, then races [design 19].
    clearTimeout(heartTimer);
    heartTimer = setTimeout(heartStep, 60000 / ORDER_HEART_BPM.from);
    const line = card.line({ hand: 'operator', question });
    await tapOut(text, line, { hand: deps.playerHand(), speed: 1.5, alive });
    if (!alive()) return;
    if (thought) deps.thought(thought);
    if (ada) deps.caption('heartbeat');
    talking = false;
    clearTimeout(advTimer);
    advTimer = setTimeout(advertStep, 900);
  }

  const api = {
    get running() { return running; },
    // The sign: the form fades out, the card takes its place, and it all begins [R18.2, R18.3].
    open({ thought } = {}) {
      api.stop();
      running = true;
      p = 0;
      answered = 0;
      advIdx = 0;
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
      later(600, advertStep);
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
    question(text) { card?.question(text); },
    // It answers at once, quickly and in the player's own hand, then goes back to the advert [R18.4].
    // A second question asked while it still taps the first waits its turn.
    answer(a) {
      if (!running || failing) return queue;
      card?.question(''); // asked: the line is free for the next question
      answered += 1;
      deps.light.watched(true);
      deps.light.nearer(Math.min(1, answered / 6)); // the figure, a step nearer with each answer [R18.4a]
      const my = epoch;
      queue = queue.then(() => playAnswer(a, my));
      return queue;
    },
    // A thought that helps; with the letter's, "Dearest Ada," catches the light [R18.3].
    hint({ kind, text }) {
      if (!running) return;
      if (kind === 'letter') deps.letter?.light(true);
      deps.thought(text);
    },
    // A question about love: it tries the loves it has heard, each slower and breaking off sooner, each
    // signature struck; then it stops dead, and everything with it [R18.6].
    async kept({ question, attempts, thought }) {
      if (!running || !card || failing) return;
      failing = true;
      epoch += 1; // an answer still tapping stops where it is
      const my = epoch;
      const alive = () => running && epoch === my;
      talking = true;
      clearTimeout(advTimer);
      card.question('');
      card.failing();
      raceUntil = performance.now() + ORDER_RACE_MS;
      card.clearAnswers();
      card.line({ hand: 'operator', question }).write('');
      for (const a of attempts) {
        await wait(700);
        const line = card.line({ hand: a.hand });
        await tapOut(a.text, line, { hand: a.hand === 'vane' ? VANE_HAND : null, speed: a.speed * ATTEMPT_PACE, upTo: a.cut, alive });
        if (!alive()) return;
        line.breakOff(a.from);
        await wait(900);
      }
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
      for (const ms of [1100, 1500, 2000]) { await wait(ms); heartbeat(deps.engine, { level: 0.25 }); }
      deps.light.dimAround(0, []);
      deps.thought(thought);
      await wait(4500);
      if (!alive()) return;
      deps.warp(0);
      deps.record?.setOn(deps.music());
      running = false;
      deps.onStopped();
    },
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
      epoch += 1;
      queue = Promise.resolve();
      window.removeEventListener('resize', onMove);
      window.removeEventListener('scroll', onMove, { capture: true });
      clearTimeout(advTimer);
      clearTimeout(heartTimer);
      clearTimeout(stutterTimer);
      timers.forEach(clearTimeout);
      timers = [];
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
