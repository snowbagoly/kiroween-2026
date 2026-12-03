// Kiroween Judge mode [design 13, R13]: a small panel for judges, not for debugging. The story's
// chapters in order, four buttons for the screen in front of them, and a welcome card.
// Everything goes through `ctx`, which main.js builds:
//   dispatch(event)  audioReady()  autoSolve() -> Promise  mistake()  deepNight(on)  dawn()  story()
//   morning(n)  order('receive')  exit()
// The panel only sends normal game events plus JUDGE_* events; it never changes the rules itself.

// "Do it for me" keys the message at twice the normal speed, so a judge is not kept waiting [R13.3b].
export const SOLVE_SPEED = 2;
// "Deep night": the late-night dread at once [R13.4].
export const DEEP_NIGHT = 0.9;

// The chapters, in story order [R13.3a]. Each is one click. The nights are always Night Shift.
export const CHAPTERS = [
  ['story', 'The story', (c) => c.story()],
  ['night-1', 'Night 1: sending', (c) => c.dispatch({ type: 'JUDGE_JUMP_DAY', day: 1, mode: 'night' })],
  ['morning-1', 'Morning 1', (c) => c.morning(1)],
  ['night-2', 'Night 2: receiving', (c) => c.dispatch({ type: 'JUDGE_JUMP_DAY', day: 2, mode: 'night' })],
  ['morning-2', 'Morning 2', (c) => c.morning(2)],
  ['night-3', 'Night 3: the order', (c) => c.order('receive')], // [R18.9]
  ['dawn', 'Dawn', (c) => c.dawn()],
  ['epilogue', 'Epilogue', (c) => c.epilogue()], // [R20.11]
  ['gameover', 'Game over', (c) => c.dispatch({ type: 'JUDGE_FORCE_GAMEOVER' })], // [R13.3f]
];

const b = (act, label, extra = '') => `<button type="button" data-judge="${act}"${extra}>${label}</button>`;

export function panelHtml() {
  return `<aside class="judge-panel" aria-label="Judge panel">
  <div class="jp-head"><strong>Kiroween Judge</strong>
    <button type="button" class="jp-fold" aria-expanded="true" aria-controls="jp-body">Fold</button></div>
  <p class="jp-sound" role="status">Click anywhere to enable sound</p>
  <div id="jp-body" class="jp-body">
    <fieldset><legend>Chapters</legend><ol class="jp-chapters">${CHAPTERS.map(([id, label]) => `<li>${b(id, label)}</li>`).join('')}</ol></fieldset>
    <fieldset><legend>This screen</legend>${b('solve', 'Do it for me')}${b('skip', 'Skip')}${b('mistake', 'Make a mistake')}${b('deep', 'Deep night', ' aria-pressed="false"')}</fieldset>
    ${b('exit', 'Exit Kiroween Judge', ' class="jp-exit"')}
  </div></aside>`;
}

// One screen on `?judge=1` [R13.6]: what this is, how to use the panel, and where to start.
export function welcomeHtml() {
  return `<div class="judge-welcome" role="dialog" aria-modal="true" aria-labelledby="jw-title">
  <div class="card">
    <h2 id="jw-title">Welcome, Kiroween judge</h2>
    <p>Night Shift: a telegraph station on the marsh in 1903. You send and receive Morse code while the night goes wrong.</p>
    <p>The panel on the left jumps to any chapter of the story. On a telegram, "Do it for me" keys it for you, and "Deep night" brings the late-night dread at once. Mistakes still cost lives, with everything that brings, but you only die if you pick "Game over". Nothing is saved.</p>
    <p>Hold Space to send; type the letter you hear to receive. Sound starts with your first click. Captions are in Options.</p>
    <div class="card-buttons">${b('w-story', 'Start with the story')}${b('w-explore', 'Pick a chapter')}</div>
  </div></div>`;
}

// Draws the panel (and the welcome card when `welcome` is true) and wires every control to `ctx`.
export function mountJudge(root, ctx, { welcome = true } = {}) {
  root.insertAdjacentHTML('beforeend', panelHtml());
  const panel = root.querySelector('.judge-panel');
  const body = panel.querySelector('.jp-body');
  const fold = panel.querySelector('.jp-fold');
  const sound = panel.querySelector('.jp-sound');
  const deep = panel.querySelector('[data-judge=deep]');

  const actions = {
    solve: () => ctx.autoSolve(),
    skip: () => ctx.dispatch({ type: 'JUDGE_SKIP' }),
    mistake: () => ctx.mistake(),
    deep: () => {
      const on = deep.getAttribute('aria-pressed') !== 'true';
      deep.setAttribute('aria-pressed', String(on));
      ctx.deepNight(on);
    },
    exit: () => ctx.exit(),
  };
  for (const [id, , run] of CHAPTERS) actions[id] = () => run(ctx);

  panel.addEventListener('click', (e) => {
    const el = e.target.closest('button[data-judge]');
    if (!el) return;
    actions[el.dataset.judge]?.();
    el.blur(); // so Space goes back to the telegraph key
  });
  fold.addEventListener('click', () => {
    const open = body.hidden;
    body.hidden = !open;
    fold.setAttribute('aria-expanded', String(open));
    fold.textContent = open ? 'Fold' : 'Open';
  });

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
