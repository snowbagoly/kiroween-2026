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
  // Which thing holds each item to take (a close-up's `gives`), and which item each thing needs [R20.9].
  const holder = new Map(data.things.filter((t) => t.closeUp.gives).map((t) => [t.closeUp.gives.item, t.id]));
  const needs = new Map(data.things.filter((t) => t.closeUp.needs).map((t) => [t.id, t.closeUp.needs]));
  const looked = new Set();
  const items = new Set();
  const unlocked = new Set();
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
    // An item is taken from the thing that holds it, once that thing has been looked at, and only once
    // [R20.9]. Returns true if it was taken now.
    take(item) {
      if (cutscene || items.has(item) || !looked.has(holder.get(item))) return false;
      items.add(item);
      return true;
    },
    // A thing that needs an item is unlocked with it, once it is held: the clock's case and its key
    // [R20.9]. Returns true if it was unlocked now.
    unlock(id) {
      if (cutscene || !needs.has(id) || unlocked.has(id) || !items.has(needs.get(id))) return false;
      unlocked.add(id);
      return true;
    },
    // Locked till it is unlocked; holding the key is not enough.
    locked(id) { return needs.has(id) && !unlocked.has(id); },
    // The riddle solves only with its answer [R20.8]. Returns 'solved', 'wrong', 'missing' (a riddle that
    // needs items, such as the torn tape's pieces, before all are held; not counted as a try) or 'done'
    // (too late) [R20.10].
    answer(value) {
      if (solved || cutscene) return 'done';
      if ((data.riddle.needs ?? []).some((item) => !items.has(item))) return 'missing';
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
    // Off to the cutscene, after the riddle [R20.8]. Unsolved only from `?morning=N&cutscene`.
    toCutscene() { if (cutscene) return false; cutscene = true; return true; },
    get state() {
      return { looked: [...looked], items: [...items], unlocked: [...unlocked], solved, cutscene, wrong };
    },
  };
}
