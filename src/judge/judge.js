// Kiroween Judge mode [design 13, R13]: a small panel for judges, not for debugging. The story's
// chapters in order, the desk buttons that work on the screen in front of them, and a welcome card.
// Everything goes through `ctx`, which main.js builds:
//   dispatch(event)  audioReady()  view()  autoSolve() -> Promise  mistake()  openForms()  lastPuzzle()
//   rightQuestion()  skipToEnd()  askAgain()  story()
//   morning(n)  order('receive')  epilogue()  gameOver()  cut()  skip()  exit()
// `cut()` takes down whatever is on screen (slides, a morning) before every chapter, so a jump is
// immediate from anywhere [R13.3a].
// The panel only sends normal game events plus JUDGE_* events; it never changes the rules itself.

// "Send it for me" keys the message at twice the normal speed, so a judge is not kept waiting [R13.3b].
export const SOLVE_SPEED = 2;

// The chapters, in story order [R13.3a]. Each is one click. The nights are always Night Shift.
// `note` is pencilled beside the name; `date` is the day in the story (as on the start card's roster).
// Night 1 and Night 2 start with their tutorial the first time in a visit (`teach`) [R13.5].
export const CHAPTERS = [
  { id: 'story', name: 'The story', note: '', date: '', run: (c) => c.story() },
  { id: 'night-1', name: 'Night 1', note: 'sending', date: 'Wed. 4 Nov.', run: (c) => c.dispatch({ type: 'JUDGE_JUMP_DAY', day: 1, mode: 'night', teach: true }) },
  { id: 'morning-1', name: 'Morning 1', note: '', date: 'Thurs. 5 Nov.', run: (c) => c.morning(1) },
  { id: 'night-2', name: 'Night 2', note: 'receiving', date: 'Thurs. 5 Nov.', run: (c) => c.dispatch({ type: 'JUDGE_JUMP_DAY', day: 2, mode: 'night', teach: true }) },
  { id: 'morning-2', name: 'Morning 2', note: '', date: 'Fri. 6 Nov.', run: (c) => c.morning(2) },
  { id: 'night-3', name: 'Night 3', note: 'the last puzzle', date: 'Fri. 6 Nov.', run: (c) => c.order('receive') }, // [R18.9]
  { id: 'epilogue', name: 'Epilogue', note: '', date: 'Spring 1904', run: (c) => c.epilogue() }, // [R20.11]
  { id: 'gameover', name: 'Game over', note: '', date: '', run: (c) => c.gameOver() }, // [R13.3f]
];

// The desk tools for what is on screen [R13.3]: each one's label, or null where it would do nothing,
// so the panel only shows what a judge can use. "Send it for me" plays the telegram through; "Mark as done" writes it
// out at once. While a form is being stamped there is nothing to press. On Night 3, before the order's
// sign, "Skip to the last puzzle" counts the day's work as done and brings the sign; on the sign, "Open
// the forms" shows the judge the pile and opens it. `view` is { screen, role, letterLeft, solving, show,
// riddleOpen, moreToCome, pileReady, beforeSign }, where `show` is the slide show playing ('story',
// 'epilogue', 'cutscene') or null, and `beforeSign` is true on Night 3 before the sign has come.
const SKIP_SHOW = { story: 'Skip the story', epilogue: 'Skip the epilogue', cutscene: 'Skip the scene' };
const DESK = ['playing', 'messageDone', 'waiting'];
// `forgiving`: Vane's last telegram, where a wrong letter is not taken [R18.6], so a mistake shows nothing.
// `choosing`: the order is open and no question is on the desk yet: "Ask the right question" puts it there.
// `keeping`: it is failing to answer the right question: "Skip to the last telegram" goes on to Vane's.
// `dawnNext`: the night's work is done and only the run to 06:00 is left: "Skip to dawn".
// `losing`: it is answering a wrong question, up to the lamp going out: "Skip to the notice" ends it at
// once, "Ask again" goes straight back to the list [R18.7].
export function deskTools({ screen, role, letterLeft = false, solving = false, show = null, riddleOpen = false, moreToCome = false, pileReady = false, beforeSign = false, forgiving = false, choosing = false, keeping = false, dawnNext = false, losing = false }) {
  const none = { solve: null, skip: null, mistake: null, forms: null, last: null, right: null, ending: null, again: null };
  if (show) return { ...none, skip: SKIP_SHOW[show] ?? 'Skip' };
  if (screen === 'tutorial') return { ...none, skip: 'Skip the tutorial' }; // on to its night [R13.5]
  if (screen === 'morning') return { ...none, solve: riddleOpen ? 'Solve the riddle' : null }; // both solved it
  if (screen === 'order') {
    if (losing) return { ...none, ending: 'Skip to the notice', again: 'Ask again' };
    return { ...none, forms: pileReady ? 'Open the forms' : null, right: choosing ? 'Ask the right question' : null, ending: keeping ? 'Skip to the last telegram' : null };
  }
  const playing = screen === 'playing';
  const receive = role === 'receive';
  const busy = receive ? 'Receiving…' : 'Sending…';
  return {
    ...none,
    solve: playing ? (solving ? busy : receive ? 'Receive it for me' : 'Send it for me') : null,
    skip: playing ? 'Mark as done' : screen === 'waiting' && moreToCome ? 'Bring the next telegram' : screen === 'waiting' && dawnNext ? 'Skip to dawn' : null,
    mistake: playing && !solving && letterLeft && !forgiving ? 'Make a mistake' : null,
    last: beforeSign && DESK.includes(screen) ? 'Skip to the last puzzle' : null,
  };
}

// The chapter the game is in now, so the running order follows the story as it goes on by itself, not
// only when a chapter is clicked; null where no chapter fits (Day Shift, the start). A tutorial is the
// start of its night. `view` is { screen, mode, day, morningN, tutorialDay }.
const IN_A_NIGHT = ['dayIntro', 'playing', 'messageDone', 'waiting', 'order', 'orderLost', 'dayStats'];
export function chapterOf({ screen, mode, day, morningN, tutorialDay }) {
  if (screen === 'story') return 'story';
  if (screen === 'tutorial') return mode === 'night' && tutorialDay ? `night-${tutorialDay}` : null;
  if (screen === 'morning') return morningN ? `morning-${morningN}` : null;
  if (screen === 'epilogue') return 'epilogue';
  if (screen === 'gameOver') return 'gameover';
  if (mode === 'night' && IN_A_NIGHT.includes(screen) && day >= 1 && day <= 3) return `night-${day}`;
  return null;
}

const b = (act, label, extra = '') => `<button type="button" data-judge="${act}"${extra}>${label}</button>`;
const chapterButton = (c) => b(c.id, `${chapterLine(c)}<span class="jp-date">${c.date}</span>`);

// The panel is one of the company's printed cards, like the start card: a running order of the
// chapters, always open, with a pencil tick by the one the game is in [R13.2].
const chapterLine = (c) => `<span class="jp-name">${c.name}</span>${c.note ? ` <span class="jp-note">${c.note}</span>` : ''}`;
export function panelHtml() {
  return `<aside class="judge-panel" aria-label="Judge panel">
  <div class="jp-head"><p class="jp-co">Marsh &amp; Western Telegraph Co.</p><h2>Kiroween Judge</h2></div>
  <p class="jp-sound" role="status">Click anywhere to enable sound</p>
  <div class="jp-body">
    <section aria-labelledby="jp-order"><h3 id="jp-order">Running order</h3>
      <ol id="jp-chapters" class="jp-chapters">${CHAPTERS.map((c) => `<li>${chapterButton(c)}</li>`).join('')}</ol></section>
    <section class="jp-desk" aria-labelledby="jp-desk" hidden><h3 id="jp-desk">On the desk</h3>
      <div class="jp-tools">${b('solve', 'Send it for me', ' hidden')}${b('skip', 'Mark as done', ' hidden')}${b('mistake', 'Make a mistake', ' hidden')}${b('forms', 'Open the forms', ' hidden')}${b('last', 'Skip to the last puzzle', ' hidden')}${b('right', 'Ask the right question', ' hidden')}${b('ending', 'Skip to the last telegram', ' hidden')}${b('again', 'Ask again', ' hidden')}</div></section>
    ${b('exit', 'Exit Kiroween Judge', ' class="jp-exit"')}
  </div></aside>`;
}

// One screen on `?judge=1` [R13.6], short enough to remember: what the panel is for, and where to start,
// right there: from the beginning, or any chapter. The tutorials teach the keys, and the desk buttons
// name themselves, so the card explains neither.
export function welcomeHtml() {
  return `<div class="judge-welcome" role="dialog" aria-modal="true" aria-labelledby="jw-title">
  <div class="jw-card">
    <p class="jp-co">Marsh &amp; Western Telegraph Co.</p>
    <h2 id="jw-title">Welcome to Night Shift, Kiroween judge</h2>
    <p>The buttons on the left can play any part for you, or skip ahead. You only die if you pick "Game over". Accessibility settings are in Options.</p>
    <div class="jw-buttons">${b('w-story', 'Start from the beginning')}</div>
    <p class="jw-or">or jump to a chapter</p>
    <div class="jw-chapters">${CHAPTERS.filter((c) => c.id !== 'story').map((c) => b(`w-${c.id}`, chapterLine(c))).join('')}</div>
  </div></div>`;
}

// Draws the panel (and the welcome card when `welcome` is true) and wires every control to `ctx`.
export function mountJudge(root, ctx, { welcome = true } = {}) {
  root.insertAdjacentHTML('beforeend', panelHtml());
  const panel = root.querySelector('.judge-panel');
  const list = panel.querySelector('.jp-chapters');
  const sound = panel.querySelector('.jp-sound');
  const desk = panel.querySelector('.jp-desk');
  const tools = { solve: null, skip: null, mistake: null, forms: null, last: null, right: null, ending: null, again: null };
  for (const id of Object.keys(tools)) tools[id] = panel.querySelector(`[data-judge=${id}]`);

  // The pencil tick on the chapter the game is in.
  let current = null;
  const mark = (c) => {
    current = c;
    for (const x of list.querySelectorAll('button')) x.toggleAttribute('aria-current', x.dataset.judge === c.id);
  };
  // A chapter clicked: ticked, and it opens at once.
  const open = (c) => {
    mark(c);
    ctx.cut?.();
    c.run(ctx);
  };

  // Only the desk tools that work on this screen, named for what they do; the section goes when none do.
  // The running order follows the game too: a night's dawn into its morning, a morning into the next night.
  let shown = '';
  const refresh = () => {
    const view = ctx.view?.();
    if (!view) return;
    const now = CHAPTERS.find((c) => c.id === chapterOf(view));
    if (now && now !== current) mark(now);
    const labels = deskTools(view);
    const key = JSON.stringify(labels);
    if (key === shown) return;
    shown = key;
    for (const [id, el] of Object.entries(tools)) {
      el.hidden = !labels[id];
      if (labels[id]) el.textContent = labels[id];
    }
    // Only "Sending…" / "Receiving…" is greyed out (already at it). Going by the label, not by `solving`,
    // keeps it in step with the refresh above, which redraws only when a label changes: a jump to a
    // morning while a telegram is still being sent must not leave "Solve the riddle" greyed out.
    tools.solve.disabled = !!labels.solve?.endsWith('…');
    desk.hidden = Object.values(labels).every((l) => !l);
  };

  const actions = {
    solve: () => ctx.autoSolve(),
    skip: () => ctx.skip(),
    mistake: () => ctx.mistake(),
    forms: () => ctx.openForms(),
    last: () => ctx.lastPuzzle(),
    right: () => ctx.rightQuestion(),
    ending: () => ctx.skipToEnd(),
    again: () => ctx.askAgain(),
    exit: () => ctx.exit(),
  };
  for (const c of CHAPTERS) actions[c.id] = () => open(c);

  panel.addEventListener('click', (e) => {
    const el = e.target.closest('button[data-judge]');
    if (!el) return;
    actions[el.dataset.judge]?.();
    el.blur(); // so Space goes back to the telegraph key
    refresh();
  });

  // "Click anywhere to enable sound" until the first click [R13.7].
  const soundCheck = setInterval(() => { if (ctx.audioReady()) { sound.hidden = true; clearInterval(soundCheck); } }, 300);
  // The screen also changes by itself (a show ends, a telegram is done, one arrives), so the desk
  // tools follow it on a short beat as well as after every click.
  refresh();
  setInterval(refresh, 200);

  if (welcome) {
    root.insertAdjacentHTML('beforeend', welcomeHtml());
    const card = root.querySelector('.judge-welcome');
    card.addEventListener('click', (e) => {
      const el = e.target.closest('button[data-judge]');
      if (!el) return;
      card.remove();
      actions[el.dataset.judge.slice(2)]?.(); // "w-story" opens the story, "w-night-2" Night 2, ...
      refresh();
    });
    card.querySelector('[data-judge=w-story]').focus();
    // Esc on the card says no to Judge mode: as "Exit Kiroween Judge", back to the start screen of
    // normal play [R13.6].
    const onEsc = (e) => {
      if (e.key !== 'Escape' || !card.isConnected) return;
      e.preventDefault();
      window.removeEventListener('keydown', onEsc);
      ctx.exit();
    };
    window.addEventListener('keydown', onEsc);
  }

  return { panel, refresh };
}
