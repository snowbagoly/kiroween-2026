// Vane's notes on the office wall [design 8, R20.9, R20.12]: the page he tore from his log and locked in
// his drawer, pinned up beside the codebook, with the thing's rules in his dark ink (`--ink-vane`). It
// hangs from Day 2 in Night Shift, whether or not Morning 1 was played. A click holds it up close, as
// the codebook is; the copy on the wall stays the one screen readers read.
import { VANE_NOTES } from '../story/arc.js';

// Only Night Shift, and only once Morning 1 is behind the player [R20.12].
export const notesShown = (mode, day) => mode === 'night' && day >= 2;

export function vaneNotesHtml(lines = VANE_NOTES) {
  const rules = lines.slice(0, -1).map((l) => `<li>${l}</li>`).join('');
  return `<aside class="vane-notes" aria-label="Vane's notes, pinned to the wall" hidden>
  <ol>${rules}</ol>
  <p class="vn-last">${lines.at(-1)}</p>
</aside>`;
}

// Adds the notes beside the codebook and returns them, hidden until `setDay` says they hang.
export function mountVaneNotes(spot, { mode }) {
  spot.insertAdjacentHTML('beforeend', vaneNotesHtml());
  const el = spot.lastElementChild;
  return {
    el,
    setDay(day) { el.hidden = !notesShown(mode, day); },
  };
}
