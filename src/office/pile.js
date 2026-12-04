// The pile of finished forms and the forms laid out on the desk [design 19, R18.1a, R18.4].
// The finished forms hang on a nail in the wall beside Vane's notes: one sheet per finished message,
// each swung a little off true (a fixed seed, so it looks the same every time), at most PILE_MAX; the
// nail is there from the first night. Before the sign it is only a picture. After it
// (`setLive(true)`) it catches the light and is a button. A click lays the day's forms out as a card;
// every word is a button. The four key words shine alike; nothing else does.

import { ORDER_WORDS } from '../core/message-pool.js';

export const PILE_MAX = 6;
export const pileKeyWords = ORDER_WORDS.map((w) => w.word); // the order's own words, so the two never differ
const PILE_TRIED_MS = 1200; // how long a wrong word keeps its faint underline [R18.4]

const pileEsc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// A word as the game matches it: letters and digits only, upper case.
export const pileCleanWord = (w) => String(w ?? '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
export const isPileKeyWord = (w) => pileKeyWords.includes(pileCleanWord(w));

// A fixed pose for sheet number i, swung about the nail: the same whatever the count.
function pilePose(i) {
  let s = (i * 2654435761 + 12345) >>> 0;
  const next = () => { s = (Math.imul(s ^ (s >>> 15), 2246822507) + 374761393) >>> 0; return (s % 1000) / 1000; };
  return { rot: (next() - 0.5) * 14, dx: (next() - 0.5) * 5 };
}

// The nail, near the top of the picture; each sheet hangs from it by a hole near its top edge.
const NAIL = { x: 60, y: 12 };
export function pileHtml(count, { live = false } = {}) {
  const n = Math.max(0, Math.min(PILE_MAX, Math.floor(Number(count) || 0)));
  const sheets = Array.from({ length: n }, (_, i) => {
    const p = pilePose(i);
    return `<g class="pile-sheet-svg" transform="translate(${(NAIL.x + p.dx).toFixed(1)} ${NAIL.y}) rotate(${p.rot.toFixed(1)})"><rect class="pile-paper" x="-40" y="-7" width="80" height="104"/><rect class="pile-band" x="-40" y="4" width="80" height="6"/><path class="pile-rule" d="M-32 24H32M-32 36H28M-32 48H30M-32 60H24M-32 72H31M-32 84H18"/></g>`;
  }).join('');
  const nail = `<circle class="pile-nail" cx="${NAIL.x}" cy="${NAIL.y}" r="3.4"/>`;
  const svg = `<svg class="pile-svg" viewBox="0 0 120 120" aria-hidden="true" focusable="false">${sheets}${nail}</svg>`;
  const inner = live
    ? `<button type="button" class="pile-btn" aria-label="Today's forms">${svg}</button>`
    : `<div class="pile-body" aria-hidden="true">${svg}</div>`;
  return `<div class="pile${live ? ' live' : ''}" data-count="${n}">${inner}</div>`;
}

// Adds the pile to `spot` (the wall by the codebook, beside Vane's notes). Returns its controls.
export function mountPile(spot, { onOpen } = {}) {
  let count = 0;
  let live = false;
  spot.insertAdjacentHTML('beforeend', pileHtml(0));
  const el = spot.lastElementChild;
  const draw = () => {
    const had = el.contains(el.ownerDocument.activeElement);
    const html = pileHtml(count, { live });
    const tmp = el.ownerDocument.createElement('div');
    tmp.innerHTML = html;
    const fresh = tmp.firstElementChild;
    el.className = fresh.className;
    el.dataset.count = String(count);
    el.replaceChildren(...fresh.childNodes);
    const btn = el.querySelector('.pile-btn');
    if (btn) { btn.addEventListener('click', () => onOpen?.()); if (had) btn.focus(); }
  };
  return {
    el,
    add() { if (count < PILE_MAX) { count += 1; draw(); } },
    clear() { count = 0; draw(); },
    setLive(on) { const v = !!on; if (v !== live) { live = v; draw(); } },
    get count() { return count; },
  };
}

// ---- the forms laid out ----

// One word as a button. A key word has its letters in spans, for the wave; the others are plain.
function pileWordHtml(raw, found) {
  const word = pileCleanWord(raw);
  const key = pileKeyWords.includes(word);
  const done = key && found.includes(word);
  const label = key ? [...raw].map((c, i) => `<span class="pw-l" style="--i:${i}">${pileEsc(c)}</span>`).join('') : pileEsc(raw);
  return `<button class="pw${done ? ' found' : ''}" type="button" data-word="${pileEsc(word)}"${key ? ' data-key="1"' : ''}${done ? ' aria-pressed="true"' : key ? ' aria-pressed="false"' : ''}>${label}</button>`;
}

export function pileFormHtml(m, found = []) {
  const words = String(m?.text ?? '').split(/\s+/).filter(Boolean).map((w) => pileWordHtml(w, found)).join(' ');
  const recv = m?.role === 'receive';
  return `<article class="pile-form${recv ? ' pile-recv' : ''}">
  <p class="pile-co">Marsh &amp; Western Telegraph Co.</p>
  <dl class="pile-fields"><dt>To</dt><dd>${pileEsc(m?.to)}</dd><dt>From</dt><dd>${pileEsc(m?.from)}</dd></dl>
  <p class="pile-text">${words}</p>
</article>`;
}

// `closable: false` (an upright phone): no "Put them back" and no Esc; the way on is to find the words.
export function pileSheetHtml(messages, { found = [], closable = true } = {}) {
  const f = found.map(pileCleanWord);
  return `<div class="pile-overlay"><section class="pile-sheet" role="dialog" aria-modal="true" aria-label="Today's forms" tabindex="-1">
  <h2 class="pile-title">Today's forms</h2>
  <div class="pile-forms">${(messages ?? []).map((m) => pileFormHtml(m, f)).join('')}</div>
  ${closable ? '<p class="pile-actions"><button type="button" class="pile-back">Put them back</button></p>' : ''}
</section></div>`;
}

export function mountPileSheet(host, messages, { found = [], closable = true, onWord, onClose } = {}) {
  host.insertAdjacentHTML('beforeend', pileSheetHtml(messages, { found, closable }));
  const el = host.lastElementChild;
  const doc = el.ownerDocument;
  const panel = el.querySelector('.pile-sheet');
  const before = doc.activeElement;
  const timers = new Map();
  let open = true;

  const mark = (word) => {
    const w = pileCleanWord(word);
    if (!pileKeyWords.includes(w)) return;
    el.querySelectorAll(`.pw[data-key][data-word="${w}"]`).forEach((b) => { b.classList.add('found'); b.setAttribute('aria-pressed', 'true'); });
  };
  const close = () => {
    if (!open) return;
    open = false;
    doc.removeEventListener('keydown', onKey, true);
    timers.forEach((t) => clearTimeout(t));
    el.remove();
    if (before && before.isConnected && before.focus) before.focus();
  };
  const dismiss = () => { if (!open) return; close(); onClose?.(); };
  function onKey(e) {
    if (e.key === 'Escape') { e.preventDefault(); if (closable) dismiss(); return; }
    if (e.key !== 'Tab') return;
    const items = [...panel.querySelectorAll('button')];
    if (!items.length) return;
    const first = items[0]; const last = items[items.length - 1];
    if (!panel.contains(doc.activeElement)) { e.preventDefault(); first.focus(); }
    else if (e.shiftKey && doc.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && doc.activeElement === last) { e.preventDefault(); first.focus(); }
  }
  doc.addEventListener('keydown', onKey, true);

  el.addEventListener('click', (e) => {
    const b = e.target.closest?.('.pw');
    if (b && el.contains(b)) {
      const word = b.dataset.word;
      if (b.dataset.key) { mark(word); onWord?.(word, true); return; }
      onWord?.(word, false);
      clearTimeout(timers.get(b));
      b.classList.remove('tried');
      void b.offsetWidth; // restart the fade
      b.classList.add('tried');
      timers.set(b, setTimeout(() => { b.classList.remove('tried'); timers.delete(b); }, PILE_TRIED_MS));
      return;
    }
    if (e.target.closest?.('.pile-back')) dismiss();
  });
  panel.focus({ preventScroll: true });
  return { el, mark, close };
}
