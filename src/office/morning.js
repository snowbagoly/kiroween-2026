// A morning between two nights [design 21, R20.6 to R20.9]: the date card, then the office by morning
// light with things to look at, their close-ups and the riddle. The rules are in
// core/morning.js; this file only draws and reports what the player does.
//
// A morning's scene is story slide 6, the office as Vane left it (story/slides/office.js), at night for
// now (a morning-lit version replaces it once it is drawn), or its own (`scene`: Morning 2's marsh,
// story/slides/marsh.js), which may open on a `note` over the office. The things are SVG buttons laid
// over the picture at the places given in story/arc.js, so Tab and Enter reach them [R10.1]. Pointed at
// or focused, the thing's own picture lifts a little and catches the light, and its name shows at the
// foot of the screen.
import { officeScene } from '../story/slides/office.js';
import { marshScene, MARSH_FINDS } from '../story/slides/marsh.js';
import { drawCalendar, drawClock, drawGalvanometer, drawKey, drawSounder, svgOf, PAINTS } from './drawings.js';
import { morseChartHtml } from './codebook.js';
import { growScenery } from './scenery.js';
import { wrongThought } from '../core/morning.js';
import { decode, encodeText, tapeMarks } from '../core/morse.js';

export const DATE_CARD_MS = 3600; // the date card, before the room comes up [R20.6]
export const NOTE_MS = 700; // then a morning's note, over the room [R20.10]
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

// `from` and `to` set how bad the hand is on the first line and on the last; `seed` gives another page
// its own wobble.
export function shakyLines(lines, { from = 0, to = 1, seed: start = 7 } = {}) {
  const last = Math.max(1, lines.length - 1);
  return lines.map((line, i) => {
    const c = from + (to - from) * (i / last);
    let seed = i * 131 + start;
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

// A page's left edge where it was torn from the log's binding: a clip-path polygon whose left side
// wanders between `min` and `max` px in from the edge, from a seed, so it tears the same every time.
// The paler paper just inside the tear (the torn fibres) is the same tear a few px further out.
export function tornEdge(seed, min, max) {
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  // The tear wanders in and out, with now and then a sharp little bite.
  let x = (min + max) / 2;
  const step = () => {
    x = Math.min(max, Math.max(min, x + (rand() - 0.5) * (max - min) * (rand() < 0.15 ? 1.6 : 0.6)));
    return `${x.toFixed(1)}px`;
  };
  const left = [];
  for (let y = 100; y > 0; y -= 0.8 + rand() * 2.2) left.push(`${step()} ${y.toFixed(1)}%`);
  left.push(`${step()} 0%`);
  return `polygon(100% 0%, 100% 100%, ${left.join(', ')})`;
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
  galvanometer: () => drawGalvanometer({ id: 'cu-galvanometer', needle: 0.8 }),
  key: drawKey,
  sounder: drawSounder,
  line: () => POLE,
};

// A paper tape as it came off the inker [R20.10], a letter at a time: each letter's dots and dashes as
// ink marks, spaced as the code is timed (core/morse.js, tapeMarks), the words apart, so a long row wraps
// at a word gap. Over a row Vane read, his pencilled letters (`pencil`); under the last, a slot for each
// letter (`slots`), with the letters in once it is solved (`filled`). His own sending is shaky, the marks
// uneven and off the line; its answers are dead even. The letters of a piece not yet found (`missing`,
// by their place on the tape, from 0) are a torn gap with no slot; those of the wet piece (`wet`) have
// their ink run a little. All from a seed, so it looks the same every time.
const TAPE_UNIT = 6; // one Morse unit, in a letter's own picture
const spokenPattern = (pattern) => [...pattern].map((m) => (m === '.' ? 'dot' : 'dash')).join(' ');
export function tapeLineHtml(code, { pencil = '', slots = false, filled = false, shaky = false, seed = 7, missing = [], wet = [] } = {}) {
  const { letters } = tapeMarks(code);
  const chars = [...String(pencil).replace(/\s+/g, '')];
  let s = seed;
  const wobble = () => { s = (s * 16807) % 2147483647; return s / 2147483647 - 0.5; };
  const words = [];
  letters.forEach((l, i) => (words[l.word] ??= []).push({ ...l, n: i + 1, ch: chars[i] ?? '' }));
  const letterHtml = ({ pattern, len, n, ch }) => {
    const units = Math.max(len, 3); // a short letter keeps room for its slot
    if (missing.includes(n - 1)) return `<span class="tape-letter tape-gone" style="--units: ${units}"><span class="cu-sr">Letter ${n} of ${letters.length}: torn away</span></span>`;
    const pad = ((units - len) * TAPE_UNIT) / 2;
    const ink = tapeMarks(pattern).marks.map(({ at, len: m }) => {
      const x = pad + at * TAPE_UNIT + (shaky ? wobble() * 2.4 : 0);
      const w = Math.max(2, m * TAPE_UNIT - 2 + (shaky ? wobble() * (m > 1 ? 5 : 2) : 0));
      const y = 4.5 + (shaky ? wobble() * 3 : 0);
      return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="3" rx="1.5"${shaky ? ` transform="rotate(${(wobble() * 10).toFixed(1)} ${x.toFixed(1)} 6)"` : ''}/>`;
    }).join('');
    const slot = slots ? `<input class="slot" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="Letter ${n} of ${letters.length}: ${spokenPattern(pattern)}"${filled ? ` value="${decode(pattern) ?? ''}" readonly` : ''}>` : '';
    return `<span class="tape-letter${wet.includes(n - 1) ? ' tape-wet' : ''}" style="--units: ${units}">${ch ? `<b class="tape-pencil" aria-hidden="true">${cardText(ch)}</b>` : ''}<svg class="tape-glyph" viewBox="0 0 ${units * TAPE_UNIT} 12" aria-hidden="true">${ink}</svg>${slot}</span>`;
  };
  return `<div class="tape-line${slots ? ' tape-answer' : ''}">${words.map((word) => `<div class="tape-word">${word.map(letterHtml).join('')}</div>`).join('')}</div>`;
}

// The close-up of one thing, as a card's inner HTML [R20.7]: what the operator finds (a page, a letter,
// a label, a picture), then their own thought about it, in their voice.
// Something to take (`gives`) lies on it until it is taken; the caller leaves `gives` out after that.
export function closeUpHtml(closeUp) {
  const title = `<h2 class="cu-title">${cardText(closeUp.title ?? '')}</h2>`;
  const thought = closeUp.thought?.length ? `<div class="cu-thought">${cardLines(closeUp.thought)}</div>` : '';
  // What lies on it to take: a scrap of the torn tape (`gives` with its `code`), or the clock key.
  const g = closeUp.gives;
  const scrap = g?.code ? `<div class="cu-scrap${g.wet ? ' wet' : ''}" role="img" aria-label="${cardText(g.label)}">${tapeLineHtml(g.code, { wet: g.wet ? [...Array(40).keys()] : [] })}</div>` : '';
  const gift = g && !g.code ? `<div class="cu-key">${svgOf(CLOCK_KEY, `role="img" aria-label="${cardText(g.label)}"`)}</div>` : '';
  switch (closeUp.kind) {
    // A page; on the one under his boots the last scrap of the tape lies under it [R20.10].
    case 'page': return closeUp.chaos
      ? `${title}<div class="cu-page chaos">${shakyLines(closeUp.lines)}${gift}</div>${scrap}${thought}`
      : `${title}<div class="cu-page">${cardLines(closeUp.lines)}${gift}</div>${scrap}${thought}`;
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
    // The page he tore out of the log and locked away: the log's ruled paper, torn along its left edge,
    // in his hand as it was by then, already going, and worst on the last line [R20.9].
    case 'notes': return `${title}<div class="cu-sheet"><div class="cu-torn" style="clip-path: ${tornEdge(3, 0, 9)}">
      <div class="cu-page chaos cu-notes" style="clip-path: ${tornEdge(11, 2, 13)}">${shakyLines(closeUp.lines, { from: 0.3, to: 0.8, seed: 59 })}</div></div></div>${thought}`;
    // Vane's last note, tucked in the office window's frame, in a hand gone ragged [R20.10].
    case 'note': return `${title}<div class="cu-note" style="filter: url(#cu-ink-3)">${cardLines(closeUp.lines)}</div>${thought}`;
    // Something he left on the marsh: its picture, what is written on it, and the thought [R20.10].
    // A scrap of the torn tape lying by it (`gives` with its `code`) shows until it is taken.
    case 'find': {
      const pic = MARSH_FINDS[closeUp.picture];
      return `${title}<div class="cu-find" data-picture="${closeUp.picture}">
        ${pic ? `<div class="cu-picture">${svgOf(pic(`cu-${closeUp.picture}`), 'aria-hidden="true" overflow="visible"')}</div>` : ''}
        <div class="cu-find-text">${closeUp.lines?.length ? `<div class="cu-engraving">${cardLines(closeUp.lines)}</div>` : ''}${thought}${scrap}</div></div>`;
    }
    // The test set's tape [R20.10]: the rows Vane pencilled over, and its last answer in dots and dashes
    // with a slot under each letter; the codebook beside it. Solved (`filled`), the letters are in.
    case 'tape': return `${title}<div class="cu-tapeset">
      <div class="cu-tape-main">
        <div class="cu-tape-head">
          <div class="cu-instrument">${svgOf(MARSH_FINDS.testset(), 'aria-hidden="true"')}</div>
          <ol class="cu-tape" aria-label="The paper tape, with Mr Vane’s pencil over it">
            ${(closeUp.rows ?? []).map((r, i) => `<li class="tape-row" data-hand="${r.hand}"><p class="cu-sr">${cardText(r.text)}</p>${tapeLineHtml(encodeText(r.text), { pencil: r.text, shaky: r.hand === 'vane', seed: 11 + i })}</li>`).join('')}
          </ol>
        </div>
        <div class="tape-row tape-last" role="group" aria-label="Its last answer, only in dots and dashes">${tapeLineHtml(closeUp.last, { slots: true, filled: !!closeUp.filled, missing: closeUp.filled ? [] : closeUp.missing ?? [], wet: closeUp.wet ?? [] })}</div>
      </div>
      <div class="cu-codebook">${morseChartHtml()}</div>
    </div>${thought}${closeUp.filled ? '' : `<p class="cu-help">${closeUp.missing?.length ? 'Part of it is torn away. Read what is here with the codebook, and write each letter under it.' : 'Read each group with the codebook, and write its letter under it.'}</p>`}`;
    case 'lock': return `${title}<div class="cu-lock" role="group" aria-label="The lock's four wheels">
      ${[0, 1, 2, 3].map((i) => `<div class="wheel" role="spinbutton" tabindex="0" aria-label="Wheel ${i + 1}" aria-valuemin="0" aria-valuemax="9" aria-valuenow="0" data-wheel="${i}">
        <span class="wheel-up" aria-hidden="true">▲</span><b>0</b><span class="wheel-down" aria-hidden="true">▼</span></div>`).join('')}
      </div>${thought}<p class="cu-help">${phoneLike() ? 'Tap the top or bottom of a wheel to turn it.' : 'Click a wheel, or use the arrow keys or type the numbers.'}</p>
      <p class="cu-buttons"><button type="button" class="cu-try">Pull the drawer</button><button type="button" class="cu-close">Back to the room</button></p>`;
    default: return `${title}${thought}`;
  }
}

// The close-up a thing shows now [R20.8 to R20.10], from what the game has said so far: the riddle's
// thing once solved (the drawer's notes, or the tape with its letters in); the torn tape with the
// letters still out on the marsh; a locked thing's `locked` close-up until it is unlocked (with the item
// in hand, its `withKey` thought and the button that uses it), then the thing itself without "Turn the
// key"; and a page without the item once it is taken. `items` and `unlocked` are Sets.
export function morningCloseUp(data, t, { solved = false, items = new Set(), unlocked = new Set() } = {}) {
  const cu = t.closeUp;
  if (t.id === data.riddle.thing && solved) return cu.kind === 'lock' ? cu.opened : { ...cu, ...tapePieces(data, cu, items), ...cu.opened, filled: true };
  if (cu.pieces) {
    const p = tapePieces(data, cu, items);
    return { ...cu, ...p, thought: !p.missing.length && cu.whole ? cu.whole : cu.thought };
  }
  if (cu.needs && !unlocked.has(t.id)) {
    return items.has(cu.needs) ? { ...cu.locked, thought: cu.locked.withKey ?? cu.locked.thought, unlock: cu.unlock } : cu.locked;
  }
  if (cu.gives && items.has(cu.gives.item)) return { ...cu, gives: null };
  // Unlocked, its key is turned: no "Turn the key" on the open card [R20.9].
  if (cu.unlock) return { ...cu, unlock: null };
  return cu;
}

// The torn tape [R20.10]: which of its letters are still out on the marsh (their piece not taken), and
// which are on the wet piece. Each piece's code is on the thing that holds it (`gives`).
function tapePieces(data, cu, items) {
  const missing = [];
  const wet = [];
  let at = 0;
  for (const item of cu.pieces ?? []) {
    const g = data.things.find((x) => x.closeUp.gives?.item === item)?.closeUp.gives;
    const n = (g?.code ?? '').split(/\s+/).filter((c) => c && c !== '/').length;
    for (let k = 0; k < n; k++) {
      if (!items.has(item)) missing.push(at + k);
      if (g.wet) wet.push(at + k);
    }
    at += n;
  }
  return { missing, wet };
}

// Mounts the morning into `parent`. `data` is one of MORNINGS (story/arc.js). The callbacks report the
// player's actions; the game answers through the methods (marked, solved, wrong).
export const UNLOCK_MS = 1900; // the key slides in, turns, and the case door swings open (css/morning.css)

// A phone or tablet, or a phone-sized window: the words speak of taps and swipes [R15].
const phoneLike = () => globalThis.matchMedia?.('(pointer: coarse), (max-width: 600px)').matches ?? false;

// A morning's own scenes, by name (`scene` in story/arc.js); each with its own ids.
const MORNING_SCENES = { office: () => officeScene('mo'), marsh: () => marshScene('mm') };
const morningScene = (name, cls) => MORNING_SCENES[name]().replace('class="slide"', `class="slide shown morning-scene ${cls}"`).replace('xMidYMid slice', 'xMidYMid meet');

export function mountMorning(parent, data, { onLook = () => {}, onTake = () => {}, onUnlock = () => {}, onAnswer = () => {}, onCutscene = () => {}, onSound = () => {}, onKeyTurn = () => {}, onScene = () => {}, onPencil = () => {}, onLinger = () => {}, onListen = () => {}, dateMs = DATE_CARD_MS } = {}) {
  const sceneName = data.scene ?? 'office';
  // A morning with a `note` opens on it over the office, and its button goes on to the scene [R20.10].
  parent.insertAdjacentHTML('beforeend', `<section class="morning${data.note ? ' at-note' : ''}" data-scene="${sceneName}" aria-label="${cardText(data.label ?? 'The morning: the office by daylight')}">${PAINTS}${INK_FILTERS}
    <div class="morning-room">${data.note ? morningScene('office', 'note-scene') : ''}${morningScene(sceneName, 'main-scene')}</div>
    <p class="morning-hint" aria-hidden="true"></p>
    <p class="morning-thought" role="status" aria-live="polite"></p>
    <div class="morning-layer" hidden><div class="morning-card" role="dialog" aria-modal="true" aria-labelledby="cu-title"></div></div>
    <div class="morning-date" aria-live="polite"><p>${cardText(data.date)}</p><p class="sub">morning</p></div>
  </section>`);
  const root = parent.lastElementChild;
  const svg = root.querySelector('.main-scene');
  if (sceneName !== 'office') growScenery(svg); // the marsh's reeds and trees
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
  const showRoom = () => {
    if (root.classList.contains('awake')) return;
    dateCard.classList.add('gone');
    root.classList.add('awake');
    // The note comes up just after the room, so the key that woke the room does not press its button.
    if (data.note && atNote) timers.push(setTimeout(() => { if (atNote && !open && !gone) showCard(NOTE, data.note, 'paper'); }, NOTE_MS));
  };
  // The note: a close-up of no thing in the scene. Put away, by its button, Esc or a click, it goes on.
  const NOTE = { id: ':note' };
  let atNote = !!data.note;
  const leaveNote = () => {
    atNote = false;
    root.classList.remove('at-note');
    onScene(sceneName);
  };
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
  const clockTimer = data.time ? setInterval(() => { minute += 1; if (minute === 60) { minute = 0; hour += 1; } setClock(); }, 60000) : null;

  // The drawer front gets its lock plate drawn on, so it can lift like the other things [R20.9]. It goes
  // in with the desk's other drawers, under the lamp's light and the dark, so it is lit as they are.
  const things = svg.querySelector('.camera') ?? svg;
  if (data.riddle.kind === 'lock') {
    const drawer = document.createElementNS(MORNING_SVG_NS, 'g');
    drawer.setAttribute('class', 'drawer-front');
    drawer.setAttribute('aria-hidden', 'true');
    drawer.innerHTML = `<rect x="714" y="634" width="136" height="44" fill="#22150b" stroke="#3a2414" stroke-width="2"/>
      <g class="drawer-lock"><rect x="752" y="645" width="60" height="22" rx="3" fill="#c29a52" stroke="#5f4520"/>
      ${[0, 1, 2, 3].map((i) => `<rect x="${757 + i * 13.5}" y="649" width="10" height="14" rx="1.5" fill="#e8d6a6"/>`).join('')}</g>`;
    const desk = svg.querySelector('.logbook'); // the first thing drawn after the drawers
    if (desk) desk.before(drawer); else things.append(drawer);
  }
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
  const baseHint = data.hint ?? 'Look around the office. Tab and Enter work too.';
  const HINT = phoneLike() ? baseHint.replace('Tab and Enter work too.', 'Swipe sideways to see the rest.') : baseHint;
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
    // While the scene lingers before the cutscene, nothing is opened, by mouse (css) or by keyboard.
    if (gone || root.classList.contains('lingering')) return;
    showRoom();
    onLook(t.id);
    showCard(t, closeUpOf(t), t.sound ?? 'paper');
  }

  // What a thing shows now (morningCloseUp) [R20.9, R20.10].
  function closeUpOf(t) { return morningCloseUp(data, t, { solved, items, unlocked }); }

  // `sound`: what is heard as the card comes up (HANDLING in story/ambience.js); none when the card
  // only changes under the player's hands, as when a thing is taken from it.
  function showCard(t, cu, sound) {
    clearTimeout(unlocking);
    unlocking = null;
    open = t;
    openCu = cu;
    unlightAll(); // the card covers the room
    // The card's own button (`action`: "Pin it up by the codebook", "Take the tape", "Follow him"), else
    // the morning's own word (`close`: "Go back" on the marsh), else "Back to the room"; the tape, still to
    // read, has "Copy it out" to try it, once all its pieces are found: before that there is nothing whole
    // to copy, so there is no button. It waits, greyed out, till every letter is written (wireWord)
    // [R20.8, R20.10].
    const tryWord = cu.kind === 'tape' && !cu.filled && !cu.missing?.length ? '<button type="button" class="cu-try" disabled>Copy it out</button>' : '';
    card.innerHTML = `${closeUpHtml(cu).replace('class="cu-title"', 'class="cu-title" id="cu-title"')}
      ${cu.kind === 'lock' ? '' : `<p class="cu-buttons">${tryWord}${cu.behind ? `<button type="button" class="cu-behind">${cardText(cu.behind.look)}</button>` : ''}${cu.gives ? `<button type="button" class="cu-take">${cardText(cu.gives.action)}</button>` : ''}${cu.unlock ? `<button type="button" class="cu-unlock">${cardText(cu.unlock.action)}</button>` : ''}${cu.listen ? `<button type="button" class="cu-listen">${cardText(cu.listen.action)}</button>` : ''}<button type="button" class="cu-close">${cardText(cu.action ?? data.close ?? 'Back to the room')}</button></p>`}`;
    card.dataset.kind = cu.kind;
    layer.hidden = false;
    if (sound) onSound(sound);
    card.querySelector('.cu-close')?.addEventListener('click', closeCard);
    // A second look at the same thing, such as behind the clock's card.
    card.querySelector('.cu-behind')?.addEventListener('click', () => showCard(t, cu.behind, 'paper'));
    // Listening at it: the sound, and the thought joins the card's own, once [R20.10].
    card.querySelector('.cu-listen')?.addEventListener('click', () => {
      onListen(t.id);
      if (!card.querySelector('.cu-listened')) card.querySelector('.cu-thought')?.insertAdjacentHTML('beforeend', `<p class="cu-listened">${cardText(cu.listen.thought)}</p>`);
    });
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
    if (cu.kind === 'tape' && !cu.filled) wireWord();
    (card.querySelector('.wheel') ?? card.querySelector('.slot:not([readonly])') ?? card.querySelector('button'))?.focus();
  }

  function closeCard() {
    // Not while a key is turning: the player might not see that the door is about to open [R20.9].
    if (!open || unlocking) return;
    const t = open;
    open = null;
    openCu = null;
    clearTimeout(unlocking);
    unlocking = null;
    layer.hidden = true;
    card.innerHTML = '';
    if (t === NOTE) { leaveNote(); return; }
    // Once the riddle is solved and its card read, the morning moves on to the cutscene [R20.8]. A morning
    // may linger on its scene first (`lingerMs`): at mile nine the heron lifts off into the fog [R20.10].
    if (solved && t.id === data.riddle.thing) {
      if (!data.lingerMs) { onCutscene(); return; }
      if (root.classList.contains('lingering')) return;
      root.classList.add('lingering', 'heron-off');
      onLinger();
      timers.push(setTimeout(() => { if (!gone) onCutscene(); }, data.lingerMs));
      return;
    }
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
    const set = (w, v) => { const n = (v + 10) % 10; w.querySelector('b').textContent = n; w.setAttribute('aria-valuenow', n); onSound('wheel'); };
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

  // The tape's slots [R20.10]: a typed letter is pencilled in and the next slot comes up; Backspace on an
  // empty slot goes back one; Left and Right move between them; Enter or "Copy it out" tries it. Only
  // letters go in. The words are tried apart, so "ROOMS" alone can be told from the whole answer.
  function wireWord() {
    const slots = [...card.querySelectorAll('.slot')];
    const tryBtn = card.querySelector('.cu-try'); // none while pieces are still out on the marsh
    const value = () => [...card.querySelectorAll('.tape-word')]
      .map((w) => [...w.querySelectorAll('.slot')].map((x) => x.value).join('')).filter(Boolean).join(' ');
    // "Copy it out" (and Enter) only once every letter is written under the tape.
    const full = () => !!tryBtn && slots.every((x) => x.value);
    const update = () => { if (tryBtn) tryBtn.disabled = !full(); };
    const tryIt = () => { if (full()) onAnswer(value()); };
    const put = (slot, i, letter) => {
      slot.value = letter.toUpperCase();
      onPencil();
      update();
      (slots[i + 1] ?? (full() ? tryBtn : slot)).focus();
    };
    slots.forEach((slot, i) => {
      slot.addEventListener('keydown', (e) => {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        if (/^[a-z]$/i.test(e.key)) { e.preventDefault(); put(slot, i, e.key); } else if (e.key === 'Backspace' && !slot.value) { e.preventDefault(); if (slots[i - 1]) { slots[i - 1].value = ''; slots[i - 1].focus(); update(); } } else if (e.key === 'Backspace') { e.preventDefault(); slot.value = ''; update(); } else if (e.key === 'ArrowLeft') { e.preventDefault(); slots[i - 1]?.focus(); } else if (e.key === 'ArrowRight') { e.preventDefault(); slots[i + 1]?.focus(); } else if (e.key === 'Enter') { e.preventDefault(); tryIt(); } else if (e.key.length === 1) e.preventDefault();
      });
      // A phone's keyboard may only send input events: keep the last letter typed.
      slot.addEventListener('input', () => {
        const letter = slot.value.replace(/[^a-z]/gi, '').slice(-1);
        slot.value = '';
        if (letter) put(slot, i, letter); else update();
      });
    });
    tryBtn?.addEventListener('click', tryIt);
    update();
  }

  // While a close-up is open: Esc puts it back [R20.7], and Tab stays inside it, as aria-modal promises,
  // so the room's things behind the dark layer cannot be reached [R10.1].
  const onKey = (e) => {
    if (!open) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopImmediatePropagation();
      closeCard();
      return;
    }
    if (e.key !== 'Tab') return;
    const items = [...card.querySelectorAll('button, input, [tabindex="0"]')];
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
    // The riddle is solved: the drawer slides open on its notes, or the tape shows its letters.
    solved() {
      solved = true;
      if (atNote) { atNote = false; root.classList.remove('at-note'); onScene(sceneName); }
      showRoom();
      root.classList.add('solved');
      const t = data.things.find((x) => x.id === data.riddle.thing);
      onSound(data.riddle.sound ?? 'paper');
      showCard(t, closeUpOf(t));
    },
    // A wrong copy gets its nudge; a copy tried before the tape is whole, the riddle's `missing` thought.
    wrong(tries = 1, value = '', missing = false) {
      if (!missing && data.riddle.wrongSound) onSound(data.riddle.wrongSound);
      think(missing ? data.riddle.missing ?? '' : wrongThought(data, value, tries));
    },
    // A thing was unlocked [R20.9]: on its open card the key slides into the keyhole and turns, the
    // case door swings open, and then the card shows what is inside, with the thought on turning it.
    unlocked(id) {
      if (unlocked.has(id)) return;
      unlocked.add(id);
      const t = data.things.find((x) => x.id === id);
      if (!t || open !== t) return;
      card.classList.add('unlocking');
      // Turned, "Turn the key" is gone at once and the keyhole takes no more clicks. Till the door is
      // open the card stays up: "Back to the room" waits, and neither Esc nor a click outside puts it back
      // (closeCard), so the player sees what the key opens.
      card.querySelector('.cu-unlock')?.remove();
      card.querySelector('.keyhole')?.classList.remove('usable');
      const close = card.querySelector('.cu-close');
      if (close) close.disabled = true;
      card.tabIndex = -1;
      card.focus(); // the focus stays on the card, not lost with the button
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
      svg.querySelectorAll(`[data-gives="${item}"]`).forEach((el) => el.remove()); // a scrap of tape
      const gives = data.things.find((x) => x.closeUp.gives?.item === item)?.closeUp.gives;
      const thoughtOf = gives?.thought;
      onSound(gives?.sound ?? 'scrap');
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
      if (clockTimer) clearInterval(clockTimer);
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('keydown', wake);
      root.remove();
    },
  };
}
