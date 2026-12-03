// Kiroween Judge mode [design 13, R13]: a small panel for judges, not for debugging. The story's
// chapters in order, four buttons for the screen in front of them, and a welcome card.
// Everything goes through `ctx`, which main.js builds:
//   dispatch(event)  audioReady()  autoSolve() -> Promise  mistake()  deepNight(on)  dawn()  story()
//   morning(n)  order('receive')  epilogue()  gameOver()  cut()  skip()  exit()
// `cut()` takes down whatever is on screen (slides, a morning) before every chapter, so a jump is
// immediate from anywhere [R13.3a].
// The panel only sends normal game events plus JUDGE_* events; it never changes the rules itself.

// "Do it for me" keys the message at twice the normal speed, so a judge is not kept waiting [R13.3b].
export const SOLVE_SPEED = 2;
// "Deep night": the late-night dread at once [R13.4].
export const DEEP_NIGHT = 0.9;

// The chapters, in story order [R13.3a]. Each is one click. The nights are always Night Shift.
// `note` is pencilled beside the name; `date` is the day in the story (as on the start card's roster).
export const CHAPTERS = [
  { id: 'story', name: 'The story', note: '', date: '', run: (c) => c.story() },
  { id: 'night-1', name: 'Night 1', note: 'sending', date: 'Wed. 4 Nov.', run: (c) => c.dispatch({ type: 'JUDGE_JUMP_DAY', day: 1, mode: 'night' }) },
  { id: 'morning-1', name: 'Morning 1', note: '', date: 'Thurs. 5 Nov.', run: (c) => c.morning(1) },
  { id: 'night-2', name: 'Night 2', note: 'receiving', date: 'Thurs. 5 Nov.', run: (c) => c.dispatch({ type: 'JUDGE_JUMP_DAY', day: 2, mode: 'night' }) },
  { id: 'morning-2', name: 'Morning 2', note: '', date: 'Fri. 6 Nov.', run: (c) => c.morning(2) },
  { id: 'night-3', name: 'Night 3', note: 'the order', date: 'Fri. 6 Nov.', run: (c) => c.order('receive') }, // [R18.9]
  { id: 'dawn', name: 'Dawn', note: '', date: '06:00', run: (c) => c.dawn() },
  { id: 'epilogue', name: 'Epilogue', note: '', date: 'Spring 1904', run: (c) => c.epilogue() }, // [R20.11]
  { id: 'gameover', name: 'Game over', note: '', date: '', run: (c) => c.gameOver() }, // [R13.3f]
];

const b = (act, label, extra = '') => `<button type="button" data-judge="${act}"${extra}>${label}</button>`;
const chapterButton = (c) => b(c.id, `${chapterLine(c)}<span class="jp-date">${c.date}</span>`);

// The panel is one of the company's printed cards, like the start card: a running order of the
// chapters, with a pencil tick by the one opened last [R13.2]. Once a chapter is open the running
// order folds to one line naming it, so the card leaves the codebook on the wall in sight.
const chapterLine = (c) => `<span class="jp-name">${c.name}</span>${c.note ? ` <span class="jp-note">${c.note}</span>` : ''}`;
export function panelHtml() {
  return `<aside class="judge-panel" aria-label="Judge panel">
  <div class="jp-head"><p class="jp-co">Marsh &amp; Western Telegraph Co.</p><h2>Kiroween Judge</h2></div>
  <p class="jp-sound" role="status">Click anywhere to enable sound</p>
  <div class="jp-body">
    <section><h3><button type="button" class="jp-order" aria-expanded="true" aria-controls="jp-chapters">Running order</button></h3>
      <ol id="jp-chapters" class="jp-chapters">${CHAPTERS.map((c) => `<li>${chapterButton(c)}</li>`).join('')}</ol></section>
    <section aria-labelledby="jp-desk"><h3 id="jp-desk">On the desk</h3>
      <div class="jp-tools">${b('solve', 'Do it for me')}${b('skip', 'Skip')}${b('mistake', 'Make a mistake')}${b('deep', 'Deep night', ' aria-pressed="false"')}</div></section>
    ${b('exit', 'Exit Kiroween Judge', ' class="jp-exit"')}
  </div></aside>`;
}

// One screen on `?judge=1` [R13.6]: what this is, how to use the panel, and where to start.
export function welcomeHtml() {
  return `<div class="judge-welcome" role="dialog" aria-modal="true" aria-labelledby="jw-title">
  <div class="jw-card">
    <p class="jp-co">Marsh &amp; Western Telegraph Co.</p>
    <h2 id="jw-title">Welcome, Kiroween judge</h2>
    <p>Night Shift: a telegraph station on the marsh in 1903. You send and receive Morse code while the night goes wrong.</p>
    <p>The card on the left jumps to any chapter of the story. On a telegram, "Do it for me" keys it for you, and "Deep night" brings the late-night dread at once. Mistakes still cost lives, with everything that brings, but you only die if you pick "Game over". Nothing is saved.</p>
    <p>Hold Space to send; type the letter you hear to receive. Sound starts with your first click. Captions are in Options.</p>
    <div class="jw-buttons">${b('w-story', 'Start with the story')}${b('w-explore', 'Pick a chapter')}</div>
  </div></div>`;
}

// Draws the panel (and the welcome card when `welcome` is true) and wires every control to `ctx`.
export function mountJudge(root, ctx, { welcome = true } = {}) {
  root.insertAdjacentHTML('beforeend', panelHtml());
  const panel = root.querySelector('.judge-panel');
  const order = panel.querySelector('.jp-order');
  const list = panel.querySelector('.jp-chapters');
  const sound = panel.querySelector('.jp-sound');
  const deep = panel.querySelector('[data-judge=deep]');

  const actions = {
    solve: () => ctx.autoSolve(),
    skip: () => ctx.skip(),
    mistake: () => ctx.mistake(),
    deep: () => {
      const on = deep.getAttribute('aria-pressed') !== 'true';
      deep.setAttribute('aria-pressed', String(on));
      ctx.deepNight(on);
    },
    exit: () => ctx.exit(),
  };
  // Folded, the running order is one line: the chapter opened last, or "Running order" before any.
  let current = null;
  const setOpen = (open) => {
    list.hidden = !open;
    order.setAttribute('aria-expanded', String(open));
    order.innerHTML = open || !current ? 'Running order' : `${chapterLine(current)}<span class="jp-change">chapters</span>`;
  };
  // The pencil tick moves to the chapter opened last, and the running order folds away.
  const open = (c) => {
    current = c;
    for (const x of list.querySelectorAll('button')) x.toggleAttribute('aria-current', x.dataset.judge === c.id);
    setOpen(false);
    ctx.cut?.();
    c.run(ctx);
  };
  for (const c of CHAPTERS) actions[c.id] = () => open(c);

  panel.addEventListener('click', (e) => {
    const el = e.target.closest('button[data-judge]');
    if (!el) return;
    actions[el.dataset.judge]?.();
    el.blur(); // so Space goes back to the telegraph key
  });
  order.addEventListener('click', () => { setOpen(list.hidden); order.blur(); });

  // "Click anywhere to enable sound" until the first click [R13.7].
  const soundCheck = setInterval(() => { if (ctx.audioReady()) { sound.hidden = true; clearInterval(soundCheck); } }, 300);

  if (welcome) {
    root.insertAdjacentHTML('beforeend', welcomeHtml());
    const card = root.querySelector('.judge-welcome');
    card.addEventListener('click', (e) => {
      const el = e.target.closest('button[data-judge]');
      if (!el) return;
      card.remove();
      if (el.dataset.judge === 'w-story') actions.story(); // "Pick a chapter" just closes the card
    });
    card.querySelector('[data-judge=w-story]').focus();
  }

  return { panel };
}
