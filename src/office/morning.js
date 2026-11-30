// A morning between two nights [design 21, R20.6 to R20.9]: the date card, then the office by morning
// light with things to look at, their close-ups, the riddle and "Go back to bed". The rules are in
// core/morning.js; this file only draws and reports what the player does.
//
// For now the room is story slide 6, the office as Vane left it (story/slides/office.js), at night; a
// morning-lit version replaces it once it is drawn. Its things are SVG buttons laid over the picture at
// the places given in story/arc.js, so Tab and Enter reach them [R10.1]. Pointed at or focused, the
// thing's own picture lifts a little and catches the light, and its name shows at the foot of the screen.
import { officeScene } from '../story/slides/office.js';
import { drawCalendar, drawClock, drawGalvanometer, drawKey, drawSounder, svgOf, PAINTS } from './drawings.js';
import { wrongThought } from '../core/morning.js';

export const DATE_CARD_MS = 3600; // the date card, before the room comes up [R20.6]
const MORNING_SVG_NS = 'http://www.w3.org/2000/svg';

const cardText = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const cardLines = (list, tag = 'p') => list.map((l) => `<${tag}>${cardText(l)}</${tag}>`).join('');

// A page whose writing comes apart line by line (`chaos`) [R20.9]. The further down an entry is (c from 0
// to 1), the worse the hand: the line tilts; words and single letters lift, twist and change size; the
// strokes go ragged and the ink bleeds (an SVG filter, INK_FILTERS); ink spots land round it; and a word
// may be struck out and begun again ("~~no~~ notes"). All from a seed, so it looks the same every time,
// and capped, so the last entry (the clue) stays readable. Screen readers get the plain text.
export const INK_LEVELS = 5; // 0 steady, 4 the worst
export const INK_FILTERS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${[1, 2, 3, 4].map((k) => `
  <filter id="cu-ink-${k}" x="-5%" y="-25%" width="110%" height="150%">
    <feTurbulence type="fractalNoise" baseFrequency="${(0.04 + k * 0.012).toFixed(3)}" numOctaves="2" seed="${k * 7}" result="noise"/>
    <feDisplacementMap in="SourceGraphic" in2="noise" scale="${(k * 0.9).toFixed(1)}" xChannelSelector="R" yChannelSelector="G" result="ragged"/>
    ${k >= 3 ? `<feMorphology in="ragged" operator="dilate" radius="${((k - 2) * 0.22).toFixed(2)}"/>` : ''}
  </filter>`).join('')}</defs></svg>`;

export function shakyLines(lines) {
  const last = Math.max(1, lines.length - 1);
  return lines.map((line, i) => {
    const c = i / last;
    let seed = i * 131 + 7;
    const wobble = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) - 0.5;
    const plain = line.replace(/~~[^~]*~~\s*/g, '');
    if (c === 0) return `<p>${cardText(plain)}</p>`;
    const letters = (word) => [...word].map((ch) => `<span style="translate: 0 ${(wobble() * 5 * c).toFixed(1)}px; rotate: ${(wobble() * 18 * c).toFixed(1)}deg; font-size: ${(1 + wobble() * 0.22 * c).toFixed(2)}em">${cardText(ch)}</span>`).join('');
    const words = line.split(' ').map((token) => {
      const struck = /^~~(.*)~~$/.exec(token);
      const inner = letters(struck ? struck[1] : token);
      const move = `translate: 0 ${(wobble() * 6 * c).toFixed(1)}px; rotate: ${(wobble() * 5 * c).toFixed(1)}deg`;
      return struck ? `<s class="scrawl" style="${move}">${inner}</s>` : `<span class="w" style="${move}">${inner}</span>`;
    });
    // Ink spots round the later entries, more the worse it gets.
    const spots = Array.from({ length: Math.round(c * c * 5) }, () => {
      const size = 3 + Math.abs(wobble()) * 9 * c;
      return `<b class="spot" style="left: ${(50 + wobble() * 96).toFixed(0)}%; top: ${(wobble() * 120 + 50).toFixed(0)}%; width: ${size.toFixed(1)}px; height: ${(size * (0.6 + Math.abs(wobble()))).toFixed(1)}px; rotate: ${(wobble() * 180).toFixed(0)}deg"></b>`;
    }).join('');
    const level = Math.round(c * (INK_LEVELS - 1));
    return `<p class="shaky" style="--c: ${c.toFixed(2)}; --tilt: ${i % 2 ? -1.2 : 1.5}deg${level ? `; filter: url(#cu-ink-${level})` : ''}"><span class="cu-sr">${cardText(plain)}</span><span aria-hidden="true">${words.join(' ')}${spots}</span></p>`;
  }).join('');
}

// The wall clock's hands for a time of day, in degrees.
export const clockAnglesAt = (hour, minute) => ({ hour: (hour % 12) * 30 + minute / 2, minute: minute * 6 });

// A telegraph pole with its cross-arm, two glass insulators and the wires sagging away to the next pole.
const POLE = { viewBox: '0 0 220 200', body: `
  <path fill="none" stroke="#2a2420" stroke-width="1.6" d="M0 64 Q30 74 58 58 M0 64 Q30 74 58 58 M162 58 Q190 74 220 66 M162 58 Q190 74 220 66"/>
  <rect x="102" y="30" width="16" height="170" fill="#5a3e26"/><rect x="102" y="30" width="5" height="170" fill="#6e4e32"/>
  <rect x="44" y="58" width="132" height="10" rx="2" fill="#4a3220"/>
  <g fill="#7fa8a2" stroke="#4e7470" stroke-width="1"><path d="M50 58 q8 -18 16 0z"/><path d="M154 58 q8 -18 16 0z"/></g>
  <g fill="#cfe2de" opacity=".7"><ellipse cx="55" cy="50" rx="2" ry="4"/><ellipse cx="159" cy="50" rx="2" ry="4"/></g>
  <path fill="none" stroke="#2a2420" stroke-width="1.6" d="M58 46 Q110 64 162 46"/>
  <ellipse cx="110" cy="198" rx="40" ry="4" fill="#000" opacity=".25"/>` };

// A cabinet photograph in sepia, taken on her birthday: Vane standing, his hand on her shoulder, M. seated
// and laughing, a cake with its candles lit on the table before them, a studio drape behind.
const PORTRAIT = { viewBox: '0 0 240 184', body: `
  <defs>
    <radialGradient id="cu-sepia" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#dcc6a0"/><stop offset=".65" stop-color="#ab8d60"/><stop offset="1" stop-color="#6a5032"/></radialGradient>
    <radialGradient id="cu-candle" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff4d8"/><stop offset="1" stop-color="#fff4d8" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="240" height="184" rx="4" fill="#efe6cf"/>
  <rect x="10" y="10" width="220" height="150" fill="url(#cu-sepia)"/>
  <!-- The studio drape, its folds. -->
  <path fill="#8a6c46" opacity=".35" d="M10 10 h40 q-8 70 6 150 h-46z M198 10 h32 v150 h-40 q14 -80 8 -150z"/>
  <path fill="none" stroke="#6a5032" stroke-width="1" opacity=".35" d="M24 10 q-4 75 6 150 M38 10 q-6 75 4 150 M208 10 q6 75 -2 150 M218 10 q4 75 -2 150"/>
  <!-- Vane, standing behind her: dark suit, high collar, a moustache, smiling. -->
  <path fill="#3e2c1a" d="M46 160 C48 118 60 96 86 92 C110 96 120 116 122 160Z"/>
  <path fill="#e9dcc0" d="M78 94 l8 10 l8 -10 l-3 -4 h-10z"/>
  <path fill="#2a1c10" d="M84 100 h4 l1 14 h-6z"/>
  <ellipse cx="86" cy="70" rx="14" ry="18" fill="#c4a67a"/>
  <path fill="#33241a" d="M72 66 C72 50 80 46 86 46 C94 46 101 50 100 66 C98 56 92 54 86 54 C79 54 74 58 72 66Z"/>
  <path fill="#4a3420" d="M78 77 q8 -4 16 0 q-4 4 -8 2 q-4 2 -8 -2z"/>
  <path fill="none" stroke="#5a3e28" stroke-width="1.2" stroke-linecap="round" d="M81 82 q5 3 10 0"/>
  <g fill="#3a2a18"><ellipse cx="81" cy="68" rx="1.8" ry="1.2"/><ellipse cx="91" cy="68" rx="1.8" ry="1.2"/></g>
  <!-- M., seated, laughing: her hair up, a high lace collar, a light blouse. -->
  <path fill="#cbb48a" d="M118 160 C120 126 134 108 154 106 C174 108 188 126 190 160Z"/>
  <path fill="#efe4c8" d="M146 106 q8 8 16 0 l-1 -8 h-14z"/>
  <path fill="none" stroke="#a88a5e" stroke-width=".8" d="M147 103 q7 5 14 0 M148 99 q6 4 12 0"/>
  <ellipse cx="154" cy="84" rx="13" ry="16" fill="#cfb388"/>
  <path fill="#3a2a18" d="M140 84 C138 62 148 56 154 56 C162 56 172 62 168 84 C165 70 160 66 154 66 C147 66 142 72 140 84Z"/>
  <ellipse cx="154" cy="55" rx="11" ry="8" fill="#3a2a18"/>
  <g fill="#3a2a18"><path d="M147 82 q2.5 -2 5 0" stroke="#3a2a18" stroke-width="1.2" fill="none"/><path d="M156 82 q2.5 -2 5 0" stroke="#3a2a18" stroke-width="1.2" fill="none"/></g>
  <path fill="#6e4a30" d="M148 90 q6 7 12 0 q-6 3 -12 0z"/>
  <!-- His hand on her shoulder. -->
  <path fill="#3e2c1a" d="M112 120 q14 -10 30 -6 l-2 6 q-14 -2 -26 6z"/>
  <ellipse cx="141" cy="115" rx="6" ry="4" fill="#c4a67a"/>
  <!-- The table and the cake, its candles lit. -->
  <path fill="#e6d8b8" d="M10 160 L28 132 H212 L230 160Z"/>
  <path fill="none" stroke="#b49c74" stroke-width=".8" d="M40 138 H200 M24 150 H216"/>
  <ellipse cx="120" cy="140" rx="34" ry="5" fill="#b49c74"/>
  <path fill="#f2e8d0" d="M94 140 V122 h52 V140 q-26 6 -52 0z"/>
  <path fill="#f6eedc" d="M102 122 V110 h36 V122 q-18 4 -36 0z"/>
  <path fill="none" stroke="#c8b08a" stroke-width="1.2" d="M94 128 q6 4 13 0 t13 0 t13 0 t13 0 M102 115 q6 3 12 0 t12 0 t12 0"/>
  <g fill="#e0cfa8">${[108, 116, 124, 132].map((x) => `<rect x="${x - 1.2}" y="101" width="2.4" height="9"/>`).join('')}</g>
  <g fill="url(#cu-candle)">${[108, 116, 124, 132].map((x) => `<circle cx="${x}" cy="98" r="5"/>`).join('')}</g>
  <g fill="#fff8e4">${[108, 116, 124, 132].map((x) => `<ellipse cx="${x}" cy="98.5" rx="1.2" ry="2.4"/>`).join('')}</g>
  <rect x="10" y="10" width="220" height="150" fill="none" stroke="#8a7350" stroke-width="1"/>
  <text x="120" y="175" text-anchor="middle" font-family="IM Fell English SC, serif" font-size="9" fill="#6a5a3e">Hollis &amp; Son, Kingsport</text>` };

// The little brass clock key slipped in at the log's last page [R20.9]: a flat bow to turn it by, a
// barrel, and the square socket at its end.
const CLOCK_KEY = { viewBox: '0 0 130 44', body: `
  <defs><linearGradient id="cu-key-brass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e6c47a"/><stop offset=".5" stop-color="#b88a3e"/><stop offset="1" stop-color="#7a5622"/></linearGradient></defs>
  <ellipse cx="66" cy="38" rx="58" ry="4" fill="#000" opacity=".18"/>
  <path fill="url(#cu-key-brass)" stroke="#5a3e18" stroke-width="1.2" d="M6 22 C6 6 18 2 26 8 C30 11 34 14 38 16 H46 V28 H38 C34 30 30 33 26 36 C18 42 6 38 6 22Z"/>
  <circle cx="20" cy="22" r="5.5" fill="#efe2bf" stroke="#5a3e18" stroke-width="1"/>
  <rect x="44" y="17" width="66" height="10" rx="2" fill="url(#cu-key-brass)" stroke="#5a3e18" stroke-width="1"/>
  <rect x="108" y="14" width="16" height="16" rx="2" fill="url(#cu-key-brass)" stroke="#5a3e18" stroke-width="1"/>
  <rect x="113" y="19" width="6" height="6" fill="#3a2810"/>
  <path fill="none" stroke="#fff4d0" stroke-width="1.2" opacity=".6" d="M12 14 Q18 8 26 11 M48 19.5 H106"/>` };

// The picture on a handbook page; the key and the sounder tap out an A (dot, dash) in morning.css.
const FACT_PICTURES = {
  galvanometer: () => drawGalvanometer({ id: 'cu-galvanometer', needle: 0.8, wiresTo: 196 }),
  key: drawKey,
  sounder: drawSounder,
  line: () => POLE,
};

// The close-up of one thing, as a card's inner HTML [R20.7]: what the operator finds (a page, a letter,
// a label, a picture), then their own thought about it, in their voice.
// Something to take (`gives`) lies on it until it is taken; the caller leaves `gives` out after that.
export function closeUpHtml(closeUp) {
  const title = `<h2 class="cu-title">${cardText(closeUp.title ?? '')}</h2>`;
  const thought = closeUp.thought?.length ? `<div class="cu-thought">${cardLines(closeUp.thought)}</div>` : '';
  const gift = closeUp.gives ? `<div class="cu-key">${svgOf(CLOCK_KEY, `role="img" aria-label="${cardText(closeUp.gives.label)}"`)}</div>` : '';
  switch (closeUp.kind) {
    case 'page': return closeUp.chaos
      ? `${title}<div class="cu-page chaos">${shakyLines(closeUp.lines)}${gift}</div>${thought}`
      : `${title}<div class="cu-page">${cardLines(closeUp.lines)}${gift}</div>${thought}`;
    case 'letter': return `${title}<div class="cu-letter">${cardLines(closeUp.lines)}</div>${thought}`;
    case 'label': return `${title}<div class="cu-record"><div class="cu-label">${cardLines(closeUp.lines)}</div></div>${thought}`;
    case 'calendar': return `${title}<div class="cu-calendar">${svgOf(drawCalendar(closeUp), 'aria-hidden="true"')}</div>${thought}`;
    // The clock, and the card inside its case door; while the case is locked, only the clock [R20.9].
    case 'clock': return `${title}<div class="cu-clock">${svgOf(drawClock({ id: 'cu-clock', door: !!closeUp.door }), 'class="clock" aria-hidden="true"')}
      ${closeUp.lines?.length ? `<div class="cu-card">${cardLines(closeUp.lines)}</div>` : ''}</div>${thought}`;
    // A telegraph thing: its picture beside the pianist's thoughts on how it works.
    case 'fact': {
      const pic = FACT_PICTURES[closeUp.picture];
      return `${title}<div class="cu-fact-page">
        ${pic ? `<div class="cu-picture" data-picture="${closeUp.picture}">${svgOf(pic(), 'aria-hidden="true" overflow="visible"')}</div>` : ''}
        ${thought}</div>`;
    }
    // The photograph behind the clock's card: its face, and its back in his hand [R20.9].
    case 'photo': return `${title}<div class="cu-photo"><div class="photo-front">${svgOf(PORTRAIT, 'role="img" aria-label="A photograph: a young woman laughing, a man beside her, a birthday cake on the table"')}</div>
      <div class="photo-back" aria-label="On the back">${cardLines(closeUp.back ?? [])}</div></div>${thought}`;
    case 'notes': return `${title}<div class="cu-notes">${cardLines(closeUp.lines)}</div>${thought}`;
    case 'lock': return `${title}<div class="cu-lock" role="group" aria-label="The lock's four wheels">
      ${[0, 1, 2, 3].map((i) => `<div class="wheel" role="spinbutton" tabindex="0" aria-label="Wheel ${i + 1}" aria-valuemin="0" aria-valuemax="9" aria-valuenow="0" data-wheel="${i}">
        <span class="wheel-up" aria-hidden="true">▲</span><b>0</b><span class="wheel-down" aria-hidden="true">▼</span></div>`).join('')}
      </div>${thought}<p class="cu-help">${phoneLike() ? 'Tap the top or bottom of a wheel to turn it.' : 'Click a wheel, or use the arrow keys or type the numbers.'}</p>
      <p class="cu-buttons"><button type="button" class="cu-try">Pull the drawer</button></p>`;
    default: return `${title}${thought}`;
  }
}

// Mounts the morning into `parent`. `data` is one of MORNINGS (story/arc.js). The callbacks report the
// player's actions; the game answers through the methods (marked, solved, wrong).
export const UNLOCK_MS = 1900; // the key slides in, turns, and the case door swings open (css/morning.css)

// A phone or tablet, or a phone-sized window: the words speak of taps and swipes [R15].
const phoneLike = () => globalThis.matchMedia?.('(pointer: coarse), (max-width: 600px)').matches ?? false;

export function mountMorning(parent, data, { onLook = () => {}, onTake = () => {}, onUnlock = () => {}, onAnswer = () => {}, onCutscene = () => {}, onRustle = () => {}, onKeyTurn = () => {}, dateMs = DATE_CARD_MS } = {}) {
  parent.insertAdjacentHTML('beforeend', `<section class="morning" aria-label="The morning: the office by daylight">${PAINTS}${INK_FILTERS}
    <div class="morning-room">${officeScene('mo').replace('class="slide"', 'class="slide shown morning-scene"').replace('xMidYMid slice', 'xMidYMid meet')}</div>
    <p class="morning-hint" aria-hidden="true"></p>
    <button type="button" class="morning-bed">Go back to bed</button>
    <p class="morning-thought" role="status" aria-live="polite"></p>
    <div class="morning-layer" hidden><div class="morning-card" role="dialog" aria-modal="true" aria-labelledby="cu-title"></div></div>
    <div class="morning-date" aria-live="polite"><p>${cardText(data.date)}</p><p class="sub">morning</p></div>
  </section>`);
  const root = parent.lastElementChild;
  const svg = root.querySelector('.morning-scene');
  const layer = root.querySelector('.morning-layer');
  const card = root.querySelector('.morning-card');
  const thought = root.querySelector('.morning-thought');
  const timers = [];
  let open = null; // the thing whose close-up is up
  let openCu = null; // and the close-up itself
  let solved = false;
  const items = new Set(); // what has been taken, as the game says (taken) [R20.9]
  const unlocked = new Set(); // the things unlocked, as the game says (unlocked) [R20.9]
  let unlocking = null; // the timer while a lock is being turned
  let gone = false;

  // The date card, then the room [R20.6]. A click or a key brings the room up sooner.
  const dateCard = root.querySelector('.morning-date');
  const showRoom = () => { dateCard.classList.add('gone'); root.classList.add('awake'); };
  timers.push(setTimeout(showRoom, dateMs));
  // On a tall, narrow screen the room keeps its height and scrolls sideways; it starts on the desk.
  const roomEl = root.querySelector('.morning-room');
  requestAnimationFrame(() => { roomEl.scrollLeft = (roomEl.scrollWidth - roomEl.clientWidth) / 2; });
  dateCard.addEventListener('click', showRoom);

  // The clock keeps time from the morning's hour: the pendulum swings and the minute hand moves on.
  let [hour, minute] = data.time ?? [7, 0];
  const setClock = () => {
    const a = clockAnglesAt(hour, minute);
    root.style.setProperty('--m-hour', `${a.hour}deg`);
    root.style.setProperty('--m-minute', `${a.minute}deg`);
  };
  setClock();
  const clockTimer = setInterval(() => { minute += 1; if (minute === 60) { minute = 0; hour += 1; } setClock(); }, 60000);

  // The drawer front gets its lock plate drawn on, so it can lift like the other things [R20.9]. It goes
  // in with the desk's other drawers, under the lamp's light and the dark, so it is lit as they are.
  const things = svg.querySelector('.camera') ?? svg;
  const drawer = document.createElementNS(MORNING_SVG_NS, 'g');
  drawer.setAttribute('class', 'drawer-front');
  drawer.setAttribute('aria-hidden', 'true');
  drawer.innerHTML = `<rect x="714" y="634" width="136" height="44" fill="#22150b" stroke="#3a2414" stroke-width="2"/>
    <g class="drawer-lock"><rect x="752" y="645" width="60" height="22" rx="3" fill="#c29a52" stroke="#5f4520"/>
    ${[0, 1, 2, 3].map((i) => `<rect x="${757 + i * 13.5}" y="649" width="10" height="14" rx="1.5" fill="#e8d6a6"/>`).join('')}</g>`;
  const desk = svg.querySelector('.logbook'); // the first thing drawn after the drawers
  if (desk) desk.before(drawer); else things.append(drawer);
  // Each thing's own picture, in a wrapper of its own so it can be lifted without touching its transform.
  const artOf = {};
  for (const t of data.things) {
    const el = t.art && svg.querySelector(t.art);
    if (!el) continue;
    const wrap = document.createElementNS(MORNING_SVG_NS, 'g');
    wrap.setAttribute('class', 'art');
    el.replaceWith(wrap);
    wrap.append(el);
    artOf[t.id] = wrap;
  }
  const hint = root.querySelector('.morning-hint');
  // On a phone there is no Tab or Enter, and the room is wider than the screen [R15].
  const HINT = phoneLike() ? 'Look around the office. Swipe sideways to see the rest.' : 'Look around the office. Tab and Enter work too.';
  hint.textContent = HINT;
  // A thing is lit while the pointer is on it, or while it has keyboard focus (:focus-visible): a click,
  // and the focus given back when a close-up is put away, do not light it. Hover and focus are kept apart
  // so one ending does not put out the other.
  const lit = {}; // id -> { hover, focus }
  const showLit = () => {
    let label = null;
    for (const t of data.things) {
      const on = !!(lit[t.id]?.hover || lit[t.id]?.focus);
      artOf[t.id]?.classList.toggle('lit', on);
      if (on) label = t.label;
    }
    hint.textContent = label ?? HINT;
  };
  const light = (t, part, on) => { (lit[t.id] ??= {})[part] = on; showLit(); };
  const unlightAll = () => { for (const k of Object.keys(lit)) delete lit[k]; showLit(); };
  // How the open close-up was opened: by pointer, its thing gets focus back quietly when it is put away;
  // by keyboard, it lights again, so a keyboard player sees where they are.
  let openedByPointer = false;
  let quietFocus = false;
  for (const t of data.things) {
    const g = document.createElementNS(MORNING_SVG_NS, 'g');
    g.setAttribute('class', 'thing');
    g.setAttribute('role', 'button');
    g.setAttribute('tabindex', '0');
    g.setAttribute('aria-label', t.label);
    g.dataset.thing = t.id;
    // One area, or several for a thing of odd shape, such as the phonograph's horn, cabinet and table.
    g.innerHTML = [t.area].flat().map(({ x, y, w, h }) => `<rect class="thing-area" x="${x}" y="${y}" width="${w}" height="${h}" rx="8"/>`).join('');
    g.addEventListener('click', (e) => { openedByPointer = e.detail > 0; look(t); });
    g.addEventListener('pointerenter', () => light(t, 'hover', true));
    g.addEventListener('pointerleave', () => light(t, 'hover', false));
    g.addEventListener('focus', () => { light(t, 'focus', !quietFocus && g.matches(':focus-visible')); quietFocus = false; });
    g.addEventListener('blur', () => light(t, 'focus', false));
    g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openedByPointer = false; look(t); } });
    things.append(g);
  }
  // The first Tab after the date card lands on the first thing.
  const thingEl = (id) => svg.querySelector(`.thing[data-thing="${id}"]`);

  function look(t) {
    if (gone) return;
    showRoom();
    onLook(t.id);
    showCard(t, closeUpOf(t));
  }

  // What a thing shows now: the drawer's notes once it is open; a locked thing's `locked` close-up until
  // it is unlocked (with the item in hand, its `withKey` thought and the button that uses it), then the
  // thing itself; and a page without the item once it is taken [R20.9].
  function closeUpOf(t) {
    const cu = t.closeUp;
    if (t.id === data.riddle.thing && solved) return { kind: 'notes', ...cu.opened };
    if (cu.needs && !unlocked.has(t.id)) {
      return items.has(cu.needs) ? { ...cu.locked, thought: cu.locked.withKey ?? cu.locked.thought, unlock: cu.unlock } : cu.locked;
    }
    if (cu.gives && items.has(cu.gives.item)) return { ...cu, gives: null };
    return cu;
  }

  function showCard(t, cu) {
    clearTimeout(unlocking);
    unlocking = null;
    open = t;
    openCu = cu;
    unlightAll(); // the card covers the room
    card.innerHTML = `${closeUpHtml(cu).replace('class="cu-title"', 'class="cu-title" id="cu-title"')}
      ${cu.kind === 'lock' ? '' : `<p class="cu-buttons">${cu.behind ? `<button type="button" class="cu-behind">${cardText(cu.behind.action)}</button>` : ''}${cu.gives ? `<button type="button" class="cu-take">${cardText(cu.gives.action)}</button>` : ''}${cu.unlock ? `<button type="button" class="cu-unlock">${cardText(cu.unlock.action)}</button>` : ''}<button type="button" class="cu-close">${cu.kind === 'notes' ? 'Pin it up by the codebook' : 'Put it back'}</button></p>`}`;
    card.dataset.kind = cu.kind;
    layer.hidden = false;
    onRustle();
    card.querySelector('.cu-close')?.addEventListener('click', closeCard);
    // A second look at the same thing, such as behind the clock's card.
    card.querySelector('.cu-behind')?.addEventListener('click', () => showCard(t, cu.behind));
    // Taking a thing: the game says whether it was taken (taken, below).
    card.querySelector('.cu-take')?.addEventListener('click', () => onTake(cu.gives.item));
    // Turning the key, with the button or on the keyhole itself: the game says whether it opens (unlocked).
    if (cu.unlock) {
      card.querySelector('.cu-unlock').addEventListener('click', () => onUnlock(t.id));
      const hole = card.querySelector('.keyhole');
      hole?.classList.add('usable');
      hole?.addEventListener('click', () => onUnlock(t.id));
    }
    if (cu.kind === 'lock') wireLock();
    (card.querySelector('.wheel') ?? card.querySelector('button'))?.focus();
  }

  function closeCard() {
    if (!open) return;
    const t = open;
    open = null;
    openCu = null;
    clearTimeout(unlocking);
    unlocking = null;
    layer.hidden = true;
    card.innerHTML = '';
    // Once the drawer is open and its notes read, the morning moves on to the cutscene [R20.8].
    if (solved && t.id === data.riddle.thing) { onCutscene(); return; }
    quietFocus = openedByPointer;
    thingEl(t.id)?.focus();
    quietFocus = false;
  }
  // A click outside the card puts it back [R20.7].
  layer.addEventListener('click', (e) => { if (e.target === layer) closeCard(); });

  // The number lock: four brass wheels. Up and Down or a click turn them; a typed digit sets one and
  // moves on to the next. Enter or the button pulls the drawer.
  function wireLock() {
    const wheels = [...card.querySelectorAll('.wheel')];
    const set = (w, v) => { const n = (v + 10) % 10; w.querySelector('b').textContent = n; w.setAttribute('aria-valuenow', n); };
    const value = (w) => Number(w.getAttribute('aria-valuenow'));
    const tryIt = () => onAnswer(wheels.map(value).join(''));
    wheels.forEach((w, i) => {
      w.addEventListener('click', (e) => {
        const r = w.getBoundingClientRect();
        set(w, value(w) + (e.clientY < r.top + r.height / 2 ? 1 : -1));
        w.focus();
      });
      w.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowUp') { e.preventDefault(); set(w, value(w) + 1); } else if (e.key === 'ArrowDown') { e.preventDefault(); set(w, value(w) - 1); } else if (e.key === 'ArrowRight') { e.preventDefault(); wheels[i + 1]?.focus(); } else if (e.key === 'ArrowLeft') { e.preventDefault(); wheels[i - 1]?.focus(); } else if (/^[0-9]$/.test(e.key)) { e.preventDefault(); set(w, Number(e.key)); (wheels[i + 1] ?? card.querySelector('.cu-try')).focus(); } else if (e.key === 'Enter') { e.preventDefault(); tryIt(); }
      });
    });
    card.querySelector('.cu-try').addEventListener('click', tryIt);
  }

  // While a close-up is open: Esc puts it back [R20.7], and Tab stays inside it, as aria-modal promises,
  // so the room's things and "Go back to bed" behind the dark layer cannot be reached [R10.1].
  const onKey = (e) => {
    if (!open) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopImmediatePropagation();
      closeCard();
      return;
    }
    if (e.key !== 'Tab') return;
    const items = [...card.querySelectorAll('button, [tabindex="0"]')];
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement;
    if (e.shiftKey && (active === first || !card.contains(active))) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && (active === last || !card.contains(active))) { e.preventDefault(); first.focus(); }
  };
  window.addEventListener('keydown', onKey, true);
  // Any key wakes the room from the date card.
  const wake = () => showRoom();
  window.addEventListener('keydown', wake, { once: true });

  root.querySelector('.morning-bed').addEventListener('click', () => { if (!gone) onCutscene(); });

  // A short thought, never a penalty [R20.8].
  function think(text) {
    thought.textContent = text;
    thought.classList.remove('on');
    void thought.offsetWidth;
    thought.classList.add('on');
  }

  return {
    root,
    get open() { return open?.id ?? null; },
    // The riddle is solved: the drawer slides open on its notes.
    solved() {
      solved = true;
      showRoom();
      root.classList.add('solved');
      const t = data.things.find((x) => x.id === data.riddle.thing);
      onRustle();
      showCard(t, { kind: 'notes', ...t.closeUp.opened });
    },
    wrong(tries = 1, value = '') { think(wrongThought(data, value, tries)); },
    // A thing was unlocked [R20.9]: on its open card the key slides into the keyhole and turns, the
    // case door swings open, and then the card shows what is inside, with the thought on turning it.
    unlocked(id) {
      if (unlocked.has(id)) return;
      unlocked.add(id);
      const t = data.things.find((x) => x.id === id);
      if (!t || open !== t) return;
      card.classList.add('unlocking');
      // Turned, "Turn the key" is gone at once and the keyhole takes no more clicks; "Put it back" stays.
      card.querySelector('.cu-unlock')?.remove();
      card.querySelector('.keyhole')?.classList.remove('usable');
      card.querySelector('.cu-close')?.focus();
      onKeyTurn();
      const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      unlocking = setTimeout(() => {
        unlocking = null;
        card.classList.remove('unlocking');
        if (open !== t) return;
        showCard(t, closeUpOf(t));
        if (t.closeUp.unlock?.thought) think(t.closeUp.unlock.thought);
      }, still ? 400 : UNLOCK_MS);
    },
    // An item was taken [R20.9]: it goes from the open page, and the pianist's thought about it joins
    // the page's own (on the card, as a line at the top of the screen would cover a tall page).
    taken(item) {
      if (items.has(item)) return;
      items.add(item);
      const thoughtOf = data.things.find((x) => x.closeUp.gives?.item === item)?.closeUp.gives.thought;
      if (open && openCu?.gives?.item === item) {
        const cu = closeUpOf(open);
        showCard(open, thoughtOf ? { ...cu, thought: [...(cu.thought ?? []), thoughtOf] } : cu);
        card.querySelector('.cu-close')?.focus();
      } else if (thoughtOf) think(thoughtOf);
    },
    unmount() {
      if (gone) return;
      gone = true;
      timers.forEach(clearTimeout);
      clearTimeout(unlocking);
      clearInterval(clockTimer);
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('keydown', wake);
      root.remove();
    },
  };
}
