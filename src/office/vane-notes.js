// Vane's notes on the office wall [design 8, R20.9, R20.12]: the page he tore from his log and locked in
// his drawer, pinned up beside the codebook, with the thing's rules in his dark ink (`--ink-vane`). It
// hangs from Day 2 in Night Shift, whether or not Morning 1 was played. A click holds it up close, as
// the codebook is; the copy on the wall stays the one screen readers read.
import { VANE_NOTES, MORNINGS } from '../story/arc.js';

// Only Night Shift, and only once Morning 1 is behind the player [R20.12].
export const notesShown = (mode, day) => mode === 'night' && day >= 2;

// The page from by his boots at mile nine [R20.10, R20.12]: the riddle there cannot be solved without
// lifting it, so every player has read it by Night 3, when the operator has pinned it up
// below the forms' nail. Its "I think this is its home" is the clue for HOME in the order. Night Shift
// only, from Day 3, whether or not Morning 2 was played; a click holds it up close, as the notes.
export const bootsPageShown = (mode, day) => mode === 'night' && day >= 3;
export const BOOTS_PAGE = MORNINGS[2].things.find((t) => t.id === 'bootspage').closeUp.lines;

export function bootsPageHtml(lines = BOOTS_PAGE) {
  return `<aside class="boots-page" aria-label="The page from by Mr Vane's boots, pinned to the wall" hidden>
  ${lines.map((l) => `<p>${l}</p>`).join('')}
</aside>`;
}

export function vaneNotesHtml(lines = VANE_NOTES) {
  const rules = lines.slice(0, -1).map((l) => `<li>${l}</li>`).join('');
  return `<aside class="vane-notes" aria-label="Vane's notes, pinned to the wall" hidden>
  <ol>${rules}</ol>
  <p class="vn-last">${lines.at(-1)}</p>
</aside>`;
}

// Adds the notes beside the codebook, and the page from the marsh, and returns them, hidden until
// `setDay` says they hang.
export function mountVaneNotes(spot, { mode }) {
  spot.insertAdjacentHTML('beforeend', vaneNotesHtml());
  const el = spot.lastElementChild;
  spot.insertAdjacentHTML('beforeend', bootsPageHtml());
  const page = spot.lastElementChild;
  return {
    el,
    page,
    setDay(day) {
      el.hidden = !notesShown(mode, day);
      page.hidden = !bootsPageShown(mode, day);
    },
  };
}
