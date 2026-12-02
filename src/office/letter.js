// The operator's letter to Ada, on the desk beside the key [design 8, R20.15]: a sheet folded open,
// "Dearest Ada," at its top in their own ink (`--ink-letter`, the ink of the forms in their hand), and a
// few lines below too small to read. It lies there in Night Shift from Day 1, also with the story
// skipped. It is part of the room, not a button, and it is never sent down the wire. While the order is
// open it stays lit with the key, and its first line can catch the light (`.lit`) [R18.3, T44].

export const LETTER_HEAD = 'Dearest Ada,';

// Night Shift only: Day Shift tells none of the story [R20.1].
export const letterShown = (mode) => mode === 'night';

// The lines under the greeting: strokes of ink in words, too small to read. Fixed, so it looks the
// same every night. Each number is a word's width in px; the last line is short, then the fold.
const ADA_LETTER_WORDS = [[34, 22, 40, 18, 30], [26, 44, 20, 36, 28], [40, 18, 32, 46], [22, 38, 30, 24, 26], [30, 42, 16]];

export function letterHtml() {
  const rows = ADA_LETTER_WORDS.map((words) => `<span class="al-line">${words.map((w) => `<i style="width:${w}px"></i>`).join('')}</span>`).join('');
  return `<div class="ada-letter" role="img" aria-label="Your letter to Ada, on the desk. It begins: ${LETTER_HEAD}">
  <div class="al-sheet"><p class="al-head">${LETTER_HEAD}</p>${rows}</div>
</div>`;
}

// Lays the letter on the desk (Night Shift only) and returns it.
export function mountLetter(parent, { mode }) {
  if (!letterShown(mode)) return null;
  parent.insertAdjacentHTML('beforeend', letterHtml());
  const el = parent.lastElementChild;
  return {
    el,
    // The first line catches the light (the order's last help, T44).
    light(on) { el.classList.toggle('lit', !!on); },
  };
}
