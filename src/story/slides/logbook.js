// Morning 1's cutscene, slide 1 [R20.8, R20.9, design 21].

// Vane's logbook, open on the desk in the grey light of the morning after the first night. The left page
// is the station's routine; on the right his entries grow ragged, and stop on the 27th of October. At
// the foot of the picture his drawer stands open, its four brass wheels still at 1 4 1 1: her birthday.
// `open: false` (the cutscene played unsolved, `?morning=1&cutscene`): the drawer is still shut, its wheels at 0 0 0 0.
export const logbookScene = (p, { open = true } = {}) => {
  const INK = '#23283a'; // iron-gall ink, gone blue-black
  const HAND = 'font-family="Caveat, cursive"';
  const RULE = 36; // between the ruled lines
  const TOP = 236; // the first ruled line under the column heads

  // The ruled lines and the column heads of one page.
  const page = (x, w) => {
    let d = '';
    for (let y = TOP; y < 760; y += RULE) d += `M${x + 18} ${y}H${x + w - 18}`;
    return `
      <path stroke="#6c7a96" stroke-width="1" opacity=".45" d="${d}"/>
      <path stroke="#9a3a2c" stroke-width="1.2" opacity=".5" d="M${x + 118} 170V760 M${x + 196} 170V760"/>
      <g font-family="IM Fell English SC, serif" font-size="17" fill="#4a3e2a" opacity=".85">
        <text x="${x + 30}" y="${TOP - 14}">Date</text><text x="${x + 132}" y="${TOP - 14}">Time</text><text x="${x + 212}" y="${TOP - 14}">Remarks</text>
      </g>`;
  };
  // One entry: date, time and remarks, each line on a ruled line. `wild` tips the writing more each line.
  const entry = (x, row, date, time, lines, { size = 25, wild = 0, weight = 500 } = {}) => lines.map((line, i) => {
    const y = TOP + (row + i) * RULE - 7;
    const tilt = wild ? ` transform="rotate(${(i % 2 ? -1 : 1) * wild} ${x + 212} ${y})"` : '';
    return `${i === 0 ? `<text x="${x + 26}" y="${y}">${date}</text><text x="${x + 128}" y="${y}">${time}</text>` : ''}
      <text x="${x + 212}" y="${y}" font-size="${size}" font-weight="${weight}"${tilt}>${line}</text>`;
  }).join('');

  const L = 250; // the left page
  const R = 812; // the right page
  const W = 540;

  return `
  <svg class="slide" data-scene="${open ? 'logbook' : 'logbookShut'}" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" style="--focus: 900px 420px; --zoom: 1.1">
    <defs>
      <linearGradient id="lb-desk" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#3a2616"/><stop offset="1" stop-color="#22160c"/>
      </linearGradient>
      <linearGradient id="lb-paper" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#ddd2b2"/><stop offset=".7" stop-color="#cfc2a0"/><stop offset="1" stop-color="#b9aa86"/>
      </linearGradient>
      <!-- The pages curve down into the spine, into shade. -->
      <linearGradient id="lb-spine" x1="${R - 70}" y1="0" x2="${R + 70}" y2="0" gradientUnits="userSpaceOnUse">
        <stop offset="0" stop-color="#2a2014" stop-opacity="0"/><stop offset=".5" stop-color="#2a2014" stop-opacity=".45"/>
        <stop offset="1" stop-color="#2a2014" stop-opacity="0"/>
      </linearGradient>
      <!-- Grey morning light from the window up on the left; the sash bars throw soft shadows. -->
      <linearGradient id="lb-day" x1="100" y1="0" x2="1500" y2="900" gradientUnits="userSpaceOnUse">
        <stop offset="0" stop-color="#e8ecf0" stop-opacity=".26"/><stop offset=".55" stop-color="#e8ecf0" stop-opacity="0"/>
        <stop offset="1" stop-color="#0e0b08" stop-opacity=".35"/>
      </linearGradient>
      <linearGradient id="lb-bar" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#1e1812" stop-opacity="0"/><stop offset=".5" stop-color="#1e1812" stop-opacity=".2"/>
        <stop offset="1" stop-color="#1e1812" stop-opacity="0"/>
      </linearGradient>
      <radialGradient id="lb-dark" cx="820" cy="430" r="900" gradientUnits="userSpaceOnUse">
        <stop offset=".4" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".72"/>
      </radialGradient>
      <linearGradient id="lb-brass" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#6a4c1c"/><stop offset=".45" stop-color="#e0bb70"/><stop offset="1" stop-color="#5a3e14"/>
      </linearGradient>
      <filter id="lb-shadow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="10"/></filter>
      <filter id="lb-soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3"/></filter>
    </defs>
    <g class="camera">
      <!-- The desk top, its grain running across. -->
      <rect width="1600" height="900" fill="url(#lb-desk)"/>
      <path stroke="#4a3220" stroke-width="2" opacity=".5" fill="none"
        d="M0 120 C400 110 900 135 1600 118 M0 300 C500 290 1000 320 1600 296 M0 520 C420 510 980 540 1600 515 M0 700 C380 690 1100 720 1600 698"/>

      <g transform="translate(800 340) scale(.84) translate(-800 -460) rotate(-3 800 460)">
        <!-- The ledger: its board cover under the pages, then the pages. -->
        <rect x="${L - 26}" y="128" width="${2 * W + 74}" height="666" rx="6" fill="#000" opacity=".5" filter="url(#lb-shadow)"/>
        <rect x="${L - 22}" y="132" width="${2 * W + 66}" height="652" rx="5" fill="#3b1f14"/>
        <path fill="url(#lb-paper)" d="M${L} 150 Q${L + W / 2} 140 ${R - 12} 156 V770 Q${L + W / 2} 760 ${L} 772Z"/>
        <path fill="url(#lb-paper)" d="M${R + 12} 156 Q${R + W / 2} 140 ${R + W} 150 V772 Q${R + W / 2} 760 ${R + 12} 770Z"/>
        ${page(L, W - 12)}
        ${page(R + 12, W - 12)}
        <rect x="${R - 70}" y="140" width="140" height="640" fill="url(#lb-spine)"/>

        <!-- The left page: the station's routine, in a steady hand. -->
        <g ${HAND} font-size="25" fill="${INK}">
          ${entry(L, 1, '9 Oct.', '22.00', ['Took over the line. All well.'])}
          ${entry(L, 2, '10 Oct.', '01.40', ['Sig. Box 4, flood warning passed on.'])}
          ${entry(L, 3, '11 Oct.', '03.15', ['Head Office. Nothing to report.'])}
          ${entry(L, 4, '12 Oct.', '23.05', ['Line noisy past mile eight.'])}
          ${entry(L, 5, '14 Oct.', '02.50', ['Something answered my call.', 'There is no station out there.'])}
          ${entry(L, 7, '17 Oct.', '00.10', ['Called again. It answered again.'])}
          ${entry(L, 8, '19 Oct.', '03.00', ['Linesman says the wire is sound.'])}
          ${entry(L, 9, '20 Oct.', '02.20', ['Something sends back what I send.', 'Late, and in my own hand.'], { wild: 0.5 })}
        </g>

        <!-- The right page: the hand grows ragged, then stops. -->
        <g ${HAND} fill="${INK}">
          ${entry(R + 12, 1, '22 Oct.', '09.10', ['Head Office asks why I wired', 'them at three. I sent nothing.'], { size: 26, wild: 0.7 })}
          ${entry(R + 12, 3, '24 Oct.', '01.00', ['Played our waltz to keep my', 'nerve. The sounder tapped along', 'in three-four time.'], { size: 26, wild: 1 })}
          ${entry(R + 12, 6, '26 Oct.', '02.40', ['Terms offered. A question it', 'cannot answer, and I go free.', 'If not, it keeps my hand.'], { size: 26, wild: 1.3 })}
          ${entry(R + 12, 9, '', '03.30', ['The price of wheat? It knew.', 'Tomorrow? NOT KNOWN.'], { size: 26, wild: 1.6 })}
          ${entry(R + 12, 11, '27 Oct.', '03.00', ['The thing knows every answer.', 'Locked my notes away. The key', 'is the one day I never forget.'], { size: 25, wild: 2, weight: 700 })}
          <!-- A blot where the pen rested, at the end of the last line. -->
          <ellipse cx="${R + 460}" cy="${TOP + 13 * RULE - 30}" rx="9" ry="6" fill="${INK}" opacity=".8"/>
        </g>
        <!-- His pen, laid across the page. -->
        <g>
          <path stroke="#000" stroke-width="8" stroke-linecap="round" opacity=".35" filter="url(#lb-soft)" d="M${R + 170} 776 L${R + 490} 742"/>
          <path stroke="#14100c" stroke-width="7" stroke-linecap="round" d="M${R + 160} 764 L${R + 476} 730"/>
          <path stroke="url(#lb-brass)" stroke-width="7" d="M${R + 170} 762 L${R + 206} 758"/>
          <path stroke="#9a9a9a" stroke-width="3" stroke-linecap="round" d="M${R + 148} 766 L${R + 162} 764"/>
        </g>
      </g>

      <!-- At the foot of the desk, his drawer: open, its wheels still at 1 4 1 1, or still shut and locked. -->
      <g>
        <rect x="300" y="712" width="1000" height="130" fill="#000" opacity=".5" filter="url(#lb-shadow)"/>
        <rect x="320" y="724" width="960" height="110" fill="${open ? '#2c1b0e' : '#3a2616'}"/>
        <path stroke="#4a3220" stroke-width="2" fill="none" d="${open ? 'M332 736 H1268 V834' : 'M332 736 H1268 V822 H332Z'}"/>
        <rect x="716" y="742" width="168" height="50" rx="4" fill="url(#lb-brass)"/>
        <g font-family="'Special Elite', 'Courier New', monospace" font-size="26" fill="#2a1a08" text-anchor="middle">
          ${(open ? ['1', '4', '1', '1'] : ['0', '0', '0', '0']).map((d, i) => `<rect x="${728 + i * 38}" y="750" width="30" height="34" rx="3" fill="#ecdcb0"/><text x="${743 + i * 38}" y="776">${d}</text>`).join('')}
        </g>
      </g>

      <!-- The window's light and the sash bars' shadows over everything. -->
      <rect width="1600" height="900" fill="url(#lb-day)"/>
      <rect x="560" y="-40" width="60" height="980" fill="url(#lb-bar)" transform="rotate(14 590 450)"/>
      <rect x="-100" y="300" width="1800" height="50" fill="url(#lb-bar)" opacity=".7" transform="rotate(-8 800 325)"/>
      <rect width="1600" height="900" fill="url(#lb-dark)"/>
    </g>
  </svg>`;
};
