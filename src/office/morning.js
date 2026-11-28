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

// A cabinet photograph in sepia: a young woman, her hair up, a high collar, laughing a little.
const PORTRAIT = { viewBox: '0 0 160 210', body: `
  <defs><radialGradient id="cu-sepia" cx=".5" cy=".42" r=".65"><stop offset="0" stop-color="#d9c29a"/><stop offset=".7" stop-color="#a88a5e"/><stop offset="1" stop-color="#6e5434"/></radialGradient></defs>
  <rect width="160" height="210" rx="4" fill="#efe6cf"/>
  <rect x="10" y="10" width="140" height="176" fill="url(#cu-sepia)"/>
  <path fill="#4a3620" d="M30 186 C34 150 54 136 80 134 C106 136 126 150 130 186Z"/>
  <path fill="#5a4228" d="M70 120 h20 v18 c-6 4 -14 4 -20 0z"/>
  <path fill="#e9dcc0" opacity=".9" d="M66 136 q14 10 28 0 l-2 10 q-12 6 -24 0z"/>
  <ellipse cx="80" cy="96" rx="22" ry="28" fill="#c9ad82"/>
  <path fill="#3a2a18" d="M56 92 C54 62 68 50 80 50 C94 50 108 60 104 92 C100 74 92 68 80 68 C68 68 60 76 56 92Z"/>
  <ellipse cx="80" cy="50" rx="16" ry="11" fill="#3a2a18"/>
  <g fill="#3a2a18" opacity=".8"><ellipse cx="72" cy="95" rx="2.4" ry="1.6"/><ellipse cx="88" cy="95" rx="2.4" ry="1.6"/></g>
  <path fill="none" stroke="#6e4a30" stroke-width="1.6" stroke-linecap="round" d="M73 110 q7 5 14 0"/>
  <rect x="10" y="10" width="140" height="176" fill="none" stroke="#8a7350" stroke-width="1"/>
  <text x="80" y="201" text-anchor="middle" font-family="IM Fell English SC, serif" font-size="9" fill="#6a5a3e">Hollis &amp; Son, Kingsport</text>` };

// The picture on a handbook page; the key and the sounder tap out an A (dot, dash) in morning.css.
const FACT_PICTURES = {
  galvanometer: () => drawGalvanometer({ id: 'cu-galvanometer', needle: 0.8, wiresTo: 196 }),
  key: drawKey,
  sounder: drawSounder,
  line: () => POLE,
};

// The close-up of one thing, as a card's inner HTML [R20.7]: what the operator finds (a page, a letter,
// a label, a picture), then their own thought about it, in their voice.
export function closeUpHtml(closeUp) {
  const title = `<h2 class="cu-title">${cardText(closeUp.title ?? '')}</h2>`;
  const thought = closeUp.thought?.length ? `<div class="cu-thought">${cardLines(closeUp.thought)}</div>` : '';
  switch (closeUp.kind) {
    case 'page': return closeUp.chaos
      ? `${title}<div class="cu-page chaos">${shakyLines(closeUp.lines)}</div>${thought}`
      : `${title}<div class="cu-page">${cardLines(closeUp.lines)}</div>${thought}`;
    case 'letter': return `${title}<div class="cu-letter">${cardLines(closeUp.lines)}</div>${thought}`;
    case 'label': return `${title}<div class="cu-record"><div class="cu-label">${cardLines(closeUp.lines)}</div></div>${thought}`;
    case 'calendar': return `${title}<div class="cu-calendar">${svgOf(drawCalendar(closeUp), 'aria-hidden="true"')}</div>${thought}`;
    case 'clock': return `${title}<div class="cu-clock">${svgOf(drawClock({ id: 'cu-clock' }), 'class="clock" aria-hidden="true"')}
      <div class="cu-card">${cardLines(closeUp.lines)}</div></div>${thought}`;
    // A telegraph thing: its picture beside the pianist's thoughts on how it works.
    case 'fact': {
      const pic = FACT_PICTURES[closeUp.picture];
      return `${title}<div class="cu-fact-page">
        ${pic ? `<div class="cu-picture" data-picture="${closeUp.picture}">${svgOf(pic(), 'aria-hidden="true" overflow="visible"')}</div>` : ''}
        ${thought}</div>`;
    }
    // The photograph behind the clock's card: its face, and its back in his hand [R20.9].
    case 'photo': return `${title}<div class="cu-photo"><div class="photo-front">${svgOf(PORTRAIT, 'aria-label="A photograph of a young woman, laughing"')}</div>
      <div class="photo-back" aria-label="On the back">${cardLines(closeUp.back ?? [])}</div></div>${thought}`;
    case 'notes': return `${title}<div class="cu-notes">${cardLines(closeUp.lines)}</div>${thought}`;
    case 'lock': return `${title}<div class="cu-lock" role="group" aria-label="The lock's four wheels">
      ${[0, 1, 2, 3].map((i) => `<div class="wheel" role="spinbutton" tabindex="0" aria-label="Wheel ${i + 1}" aria-valuemin="0" aria-valuemax="9" aria-valuenow="0" data-wheel="${i}">
        <span class="wheel-up" aria-hidden="true">▲</span><b>0</b><span class="wheel-down" aria-hidden="true">▼</span></div>`).join('')}
      </div>${thought}<p class="cu-help">Click a wheel, or use the arrow keys or type the numbers.</p>
      <p class="cu-buttons"><button type="button" class="cu-try">Pull the drawer</button></p>`;
    default: return `${title}${thought}`;
  }
}

// Mounts the morning into `parent`. `data` is one of MORNINGS (story/arc.js). The callbacks report the
// player's actions; the game answers through the methods (marked, solved, wrong).
export function mountMorning(parent, data, { onLook = () => {}, onAnswer = () => {}, onCutscene = () => {}, onRustle = () => {}, dateMs = DATE_CARD_MS } = {}) {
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
  let solved = false;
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
  const HINT = 'Look around the office. Tab and Enter work too.';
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
    const { x, y, w, h } = t.area;
    g.innerHTML = `<rect class="thing-area" x="${x}" y="${y}" width="${w}" height="${h}" rx="8"/>`;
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
    const cu = t.id === data.riddle.thing && solved ? { kind: 'notes', ...t.closeUp.opened } : t.closeUp;
    showCard(t, cu);
  }

  function showCard(t, cu) {
    open = t;
    unlightAll(); // the card covers the room
    card.innerHTML = `${closeUpHtml(cu).replace('class="cu-title"', 'class="cu-title" id="cu-title"')}
      ${cu.kind === 'lock' ? '' : `<p class="cu-buttons">${cu.behind ? `<button type="button" class="cu-behind">${cardText(cu.behind.action)}</button>` : ''}<button type="button" class="cu-close">${cu.kind === 'notes' ? 'Pin it up by the codebook' : 'Put it back'}</button></p>`}`;
    card.dataset.kind = cu.kind;
    layer.hidden = false;
    onRustle();
    card.querySelector('.cu-close')?.addEventListener('click', closeCard);
    // A second look at the same thing, such as behind the clock's card.
    card.querySelector('.cu-behind')?.addEventListener('click', () => showCard(t, cu.behind));
    if (cu.kind === 'lock') wireLock();
    (card.querySelector('.wheel') ?? card.querySelector('button'))?.focus();
  }

  function closeCard() {
    if (!open) return;
    const t = open;
    open = null;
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
    unmount() {
      if (gone) return;
      gone = true;
      timers.forEach(clearTimeout);
      clearInterval(clockTimer);
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('keydown', wake);
      root.remove();
    },
  };
}
