// One morning between two nights [design 21, R20.6 to R20.8]. Pure: what has been looked at, the
// riddle, and whether the cutscene is due. The pictures are in office/morning.js.

// A typed or turned answer, without spaces and in capitals, so "14 11" and "1411" are the same.
export const cleanAnswer = (value) => String(value ?? '').replace(/\s+/g, '').toUpperCase();

// The thought after a wrong try [R20.8]: a nudge for a likely mistake (data.wrongFor), else one of the
// plain ones in turn. Never a penalty.
export function wrongThought(data, value, tries = 1) {
  const own = data.wrongFor?.[cleanAnswer(value)];
  if (own) return own;
  const list = data.wrong ?? [];
  return list.length ? list[(Math.max(1, tries) - 1) % list.length] : '';
}

// `data` is one of MORNINGS in story/arc.js.
export function createMorning(data) {
  const ids = new Set(data.things.map((t) => t.id));
  const looked = new Set();
  let solved = false;
  let cutscene = false;
  let wrong = 0;
  return {
    // Looking at a thing marks it; an unknown id does nothing [R20.7].
    look(id) {
      if (!ids.has(id) || cutscene) return false;
      looked.add(id);
      return true;
    },
    // The riddle solves only with its answer [R20.8]. Returns 'solved', 'wrong' or 'done' (too late).
    answer(value) {
      if (solved || cutscene) return 'done';
      if (cleanAnswer(value) === cleanAnswer(data.riddle.answer)) { solved = true; return 'solved'; }
      wrong += 1;
      return 'wrong';
    },
    // Solving it in Judge mode [R13.3a]. True only if it was still to solve.
    solve() {
      if (solved || cutscene) return false;
      solved = true;
      return true;
    },
    // Off to the cutscene: after the riddle, or at once with "Go back to bed" [R20.8].
    toCutscene() { if (cutscene) return false; cutscene = true; return true; },
    get state() {
      return { looked: [...looked], solved, cutscene, wrong };
    },
  };
}
