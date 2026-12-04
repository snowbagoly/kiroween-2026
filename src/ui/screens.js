// Screens [design 4]. The start screen fills the page; the others are cards over the desk.
import { touchText } from '../core/tutorial.js';

const ICONS = {
  night: '<svg class="mode-icon" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/></svg>',
  day: '<svg class="mode-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.5" fill="currentColor"/><g stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/></g></svg>',
};

const MODE_BUTTONS = [
  { mode: 'night', label: 'Night Shift', line: 'A haunted post after dark' },
  { mode: 'day', label: 'Day Shift', line: 'A peaceful post, no hurry' },
];

export const MODE_NAMES = { night: 'Night Shift', day: 'Day Shift' };

// Each day's date in November 1903, on its intro card [R9.8, design 4]: Day 1 is Wednesday the 4th.
export const DAY_DATES = {
  1: 'Wednesday, 4 November 1903',
  2: 'Thursday, 5 November 1903',
  3: 'Friday, 6 November 1903',
};

// The duty roster on the start card: one row a day, its date in November 1903 [R1.1, R9.8].
export const ROSTER = [
  { day: 1, date: 'Wed. 4 Nov.' },
  { day: 2, date: 'Thurs. 5 Nov.' },
  { day: 3, date: 'Fri. 6 Nov.' },
];

// The start screen [R1.1, R1.1a]: the company's printed card over the empty office, with the game's
// name, Station 7, the night duty roster (tonight marked in pencil) and the ways in.
export function startScreenHtml({ judge = true } = {}) {
  const modes = MODE_BUTTONS.map((b) => `<button type="button" class="mode-btn" data-pick="${b.mode}">
      <span class="mode-name">${ICONS[b.mode]}${b.label}</span><span class="mode-line">${b.line}</span></button>`).join('');
  const roster = ROSTER.map((r, i) => `<tr${i === 0 ? ' class="tonight"' : ''}><td>Night ${r.day}</td><td>${r.date}</td><td>22:00 to 06:00</td><td class="pencil">${i === 0 ? 'tonight' : ''}</td></tr>`).join('');
  return `<section class="screen start-screen" aria-labelledby="start-title">
    <div class="start-office" aria-hidden="true"></div>
    <div class="start-card">
      <p class="co">Marsh &amp; Western Telegraph Co.</p>
      <h1 id="start-title">Night Shift</h1>
      <p class="subtitle">Station 7 · Lower Marsh Relay</p>
      <table class="roster"><caption>Night duty roster</caption><tbody>${roster}</tbody></table>
      <div class="mode-list">${modes}</div>
      ${judge ? '<button type="button" class="judge-btn">Kiroween Judge</button>' : ''}
    </div>
  </section>`;
}

// Draws the start screen into `root`. `onPick(mode)` runs on a mode button, `onJudge()` on the Judge
// button, which is left out when `judge` is false (phones, R15.8). `backdrop(el)` may paint the empty
// office into the element behind the card.
export function mountStart(root, { onPick = () => {}, onJudge = () => {}, backdrop = null, judge = true } = {}) {
  root.innerHTML = startScreenHtml({ judge });
  backdrop?.(root.querySelector('.start-office'));
  for (const btn of root.querySelectorAll('.mode-btn')) {
    btn.addEventListener('click', () => onPick(btn.dataset.pick));
  }
  root.querySelector('.judge-btn')?.addEventListener('click', () => onJudge());
  root.querySelector('.mode-btn')?.focus();
}

// Day intro cards [R9.5, R4.6]. Day 2 explains receiving, Day 3 explains both.
export const DAY_INTROS = {
  1: 'The station is yours now. Send each message down the wire, one letter at a time.',
  2: 'Today the other station sends to you. Listen to each letter on the sounder, then type it.',
  3: 'From today you do both. Some messages you send, some you receive, and the row above the desk shows which.',
};

export const hudLabel = (mode, day) => `${MODE_NAMES[mode] ?? ''}${day ? ` · Day ${day}` : ''}`;

const pct = (n) => `${Math.round(n)}%`;
const wpm = (n) => n.toFixed(1);

// The stats from R8.1, as label and value pairs.
export function statsRows(s) {
  return [
    ['Messages', String(s.messages)],
    ['Letters right', String(s.lettersCorrect)],
    ['Mistakes', String(s.mistakes)],
    ['Accuracy', pct(s.accuracy)],
    ['Speed', `${wpm(s.wpm)} words per minute`],
    ['Lives left', String(s.livesLeft)],
    ['Longest streak', `${s.longestStreak} letters`],
  ];
}

const statsTable = (s, caption) => `<table class="stats-table"><caption>${caption}</caption><tbody>${
  statsRows(s).map(([k, v]) => `<tr><th scope="row">${k}</th><td>${v}</td></tr>`).join('')}</tbody></table>`;

const btn = (action, label) => `<button type="button" data-action="${action}">${label}</button>`;

// A notice from the company [R8.1, R5.5]: a telegram form with the message pasted on in strips of
// printed tape, the figures written in by hand, and the buttons printed on the form.
export function noticeHtml({ title, strips = [], rows = [], extra = '', buttons = '', to = 'Operator, Station 7', from = 'District Superintendent' }) {
  return `<header class="tg-head"><span class="tg-co">Marsh &amp; Western Telegraph Co.</span><span class="tg-title">Telegram</span></header>
    <h2 class="notice-title">${title}</h2>
    <dl class="tg-fields"><dt>To</dt><dd>${to}</dd><dt>From</dt><dd>${from}</dd></dl>
    <div class="notice-body">${strips.map((t) => `<span class="tape-strip">${t}</span>`).join('')}</div>
    ${rows.length ? `<dl class="notice-stats">${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>` : ''}
    ${extra}
    <div class="card-buttons notice-buttons">${buttons}</div>`;
}

export const NOTICE_SCREENS = ['dayStats', 'gameOver', 'orderLost', 'closing'];

// One card for each screen that sits over the desk. Returns '' for screens with no card.
// `info` carries what the card needs: day, mode, role, stats, totals, best, unlocked.
export function cardHtml(screen, info = {}) {
  const { day = 1, mode = 'night' } = info;
  switch (screen) {
    // Before the first night (or the first day, in Day Shift): the story, or straight to the desk [R17.6, R19].
    case 'storyOffer':
      return `<h2>Before your first ${mode === 'day' ? 'day' : 'night'}</h2><p>A letter, written on the way to Station 7.</p>
        <div class="card-buttons">${btn('story-read', 'Read the letter')}${btn('story-skip', 'Go straight to the desk')}</div>`;
    // Before Day 1 the sending tutorial, before Day 2 the receiving one [R2.1a].
    case 'tutorialDialog':
      return `<h2>${info.tutorial === 'receive' ? 'Learn to receive?' : 'Start with the tutorial?'}</h2>
        <div class="card-buttons">${btn('tutorial-start', 'Start tutorial')}${btn('tutorial-notnow', 'Not now')}${btn('tutorial-never', 'Never')}</div>`;
    case 'tutorial': {
      // One handwritten sheet on the desk [R2.2, R2.3, R2.5].
      const sh = info.sheet;
      if (!sh) return '';
      const meter = sh.kind === 'press'
        ? `<div class="press-meter" aria-hidden="true"><div class="press-bar"></div><span class="press-mark"></span><span class="press-label">${info.touch ? 'tap the key' : 'press Space'}</span></div>`
        : '';
      // Named as on the desk, so the sheet teaches the real button.
      const replay = sh.kind === 'type' || sh.kind === 'replay' ? btn('tutorial-replay', 'Replay') : '';
      return `<h2>Note ${info.index + 1} of ${info.total}</h2>
        <p class="sheet-text">${info.touch ? touchText(sh.text) : sh.text}</p>
        ${meter}
        <p class="sheet-hint" role="status">${info.hint ?? ''}</p>
        <div class="card-buttons">${replay}${btn('tutorial-done', 'Put the sheets away')}</div>`;
    }
    case 'dayIntro':
      // The day and its date, in every mode [R9.8].
      return `<h2>Day ${day}</h2>${DAY_DATES[day] ? `<p class="day-date">${DAY_DATES[day]}</p>` : ''}<p>${DAY_INTROS[day] ?? ''}</p>
        <div class="card-buttons">${btn('continue', 'Start the day')}</div>`;
    // No button: the next message starts by itself. In the office the stamp on the form says it,
    // so there is no card at all [R3.7, R4.5b].
    case 'messageDone':
      return info.office ? '' : `<h2>${info.role === 'receive' ? 'Message received' : 'Message sent'}</h2>`;
    case 'dayStats': {
      const s = info.stats;
      const last = day >= 3;
      const [start, end] = info.mode === 'day' ? ['10:00', '18:00'] : ['22:00', '06:00'];
      return noticeHtml({
        title: `End of Day ${day}`,
        strips: [`SHIFT ENDED ${info.time ?? end} STOP`, 'RELIEF OPERATOR ARRIVED', last ? 'REPORT TO HEAD OFFICE' : `REPORT AGAIN ${start} TOMORROW`],
        rows: statsRows(s),
        // A morning comes next after Nights 1 and 2 in Night Shift (`morningNext`) [R20.6].
        buttons: btn('next-day', last ? 'Finish' : info.morningNext ? 'Look around' : 'Next day'),
      });
    }
    case 'gameOver': {
      // Out of lives, or out of time: 06:00 came with telegrams left [R5.5, R5.6, R9.7g].
      const time = info.time ?? '';
      // In Day Shift the company is kind: the operator is sent to the seaside for a rest.
      const day = mode === 'day';
      const strips = day
        ? (info.reason === 'time'
          ? ['RELIEF OPERATOR ARRIVED 18:00 STOP', 'YOU LOOK TIRED STOP', 'TAKE A FEW DAYS BY THE SEA']
          : [`TOO MANY ERRORS ON THE LINE${time ? ` AT ${time}` : ''} STOP`, 'TAKE A WEEK AT THE SEASIDE STOP', 'STATION 7 WILL KEEP'])
        : info.reason === 'time'
          ? ['RELIEF OPERATOR ARRIVED 06:00', 'TELEGRAMS NOT SENT STOP', 'OPERATOR RELIEVED OF DUTY']
          : [`LINE FROM STATION 7 DEAD AT ${time}`.trim(), 'OPERATOR RELIEVED OF DUTY'];
      const s = info.stats;
      const rows = s ? [['Telegrams done', `${s.messages} of ${info.total ?? 5}`], ['Letters right', String(s.lettersCorrect)], ['Mistakes on the line', String(s.mistakes)]] : [];
      return noticeHtml({
        title: day ? 'A rest is ordered' : info.reason === 'time' ? 'Out of time' : 'The line went dead',
        strips,
        rows,
        // A judge who ran out of lives while typing the question may ask again [R18.7].
        buttons: `${btn('restart-day', 'Restart this day')}${info.judge && info.asking ? btn('order-retry', 'Ask again') : ''}${btn('main-menu', 'Main menu')}`,
      });
    }
    // After a wrong question: Head Office asks what it asked Mr Vane on Day 1 [R18.7, R6.3a]. Judges may ask again.
    case 'orderLost':
      return noticeHtml({
        title: 'No report from Station 7',
        to: 'Night Operator, Station 7',
        from: 'Head Office',
        strips: ['WHY HAVE YOU NOT REPORTED'],
        buttons: `${btn('restart-day', 'Restart this day')}${info.judge ? btn('order-retry', 'Ask again') : ''}${btn('main-menu', 'Back to the start')}`,
      });
    case 'closing': {
      const t = info.totals;
      // The best run, written on the same form in the same hand.
      const best = info.best
        ? `<p class="notice-sub">Best ${MODE_NAMES[mode]} run</p><dl class="notice-stats best">${statsRows(info.best).map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`
        : '';
      return noticeHtml({
        title: 'Your shifts are over',
        strips: [`THREE ${mode === 'day' ? 'DAYS' : 'NIGHTS'} AT STATION 7 SERVED`, 'COMPANY THANKS OPERATOR STOP'],
        rows: statsRows(t),
        extra: best,
        buttons: btn('main-menu', 'Main menu'),
      });
    }
    default:
      return '';
  }
}

// Shows a card in `layer` and wires its buttons to `onAction(action)`. An empty card hides the layer.
export function showCard(layer, screen, info, onAction) {
  const html = cardHtml(screen, info);
  layer.hidden = !html;
  const notice = NOTICE_SCREENS.includes(screen) ? ' notice' : '';
  layer.innerHTML = html ? `<div class="card card-${screen}${notice}" role="dialog" aria-modal="false" aria-labelledby="card-title">${html.replace('<h2', '<h2 id="card-title"')}</div>` : '';
  for (const b of layer.querySelectorAll('[data-action]')) b.addEventListener('click', () => onAction(b.dataset.action));
  // On a tutorial sheet Space is the telegraph key, so no button may hold focus there.
  if (screen !== 'tutorial') layer.querySelector('[data-action]')?.focus();
}
