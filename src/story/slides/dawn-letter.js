// Morning 2's cutscene, slide 2 [R20.10, design 21].

// The letter to Ada on the desk at dawn, finished: "Dearest Ada," at its top in the operator's hand, the
// rest of the page written close; the pen laid down beside it, the inkwell, and an envelope addressed to
// Ada, to be walked to the post. The tape from mile nine lies coiled beside the letter. Pale dawn light
// comes in from the window on the left.
export const dawnLetterScene = () => {
  const p = 'dl'; // its own ids: the story player gives every slide the same prefix
  // Handwriting at a distance, from a seed so it looks the same every time: little arches, a gap between
  // words, now and then a tall letter or a loop below the line.
  let s = 29;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const scrawl = (x, y, width) => {
    let d = `M${x} ${y}`;
    for (let cx = x; cx < x + width;) {
      const w = 7 + rnd() * 6;
      const h = rnd() < 0.15 ? 20 : 6 + rnd() * 6;
      d += rnd() < 0.08 ? ` q${(w / 2).toFixed(1)} 16 ${w.toFixed(1)} 0` : ` q${(w / 2).toFixed(1)} ${(-h).toFixed(1)} ${w.toFixed(1)} 0`;
      cx += w;
      if (rnd() < 0.2) { d += ' m12 0'; cx += 12; }
    }
    return d;
  };
  const rows = Array.from({ length: 12 }, (_, i) => scrawl(i ? 620 : 680, 250 + i * 42, i === 11 ? 220 : 380 - rnd() * 30)).join(' ');
  // The desk's grain.
  const grain = Array.from({ length: 22 }, (_, i) => {
    const y = 20 + i * 42 + rnd() * 20;
    return `M-20 ${y.toFixed(0)} C400 ${(y + rnd() * 30 - 15).toFixed(0)} 1000 ${(y + rnd() * 30 - 15).toFixed(0)} 1620 ${(y + rnd() * 20 - 10).toFixed(0)}`;
  }).join(' ');
  return `
  <svg class="slide" data-scene="dawnLetter" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" style="--focus: 760px 360px; --zoom: 1.07">
    <defs>
      <linearGradient id="${p}-desk" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#4a321c"/><stop offset=".6" stop-color="#36230f"/><stop offset="1" stop-color="#22160a"/>
      </linearGradient>
      <linearGradient id="${p}-dawn" x1="0" y1="0" x2="1" y2=".6">
        <stop offset="0" stop-color="#f4dcae" stop-opacity=".55"/><stop offset=".6" stop-color="#e8c890" stop-opacity=".18"/><stop offset="1" stop-color="#e8c890" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="${p}-sheet" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#f4ecd6"/><stop offset="1" stop-color="#d9ccaa"/>
      </linearGradient>
      <radialGradient id="${p}-dark" cx="760" cy="420" r="980" gradientUnits="userSpaceOnUse">
        <stop offset=".45" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".7"/>
      </radialGradient>
      <filter id="${p}-shadow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="9"/></filter>
    </defs>
    <g class="camera">
      <rect width="1600" height="900" fill="url(#${p}-desk)"/>
      <path fill="none" stroke="#1c1108" stroke-width="2" opacity=".45" d="${grain}"/>
      <!-- The coiled tape from mile nine, its end run out towards the letter. -->
      <g fill="none" stroke-linecap="round">
        <path stroke="#000" stroke-width="16" opacity=".25" filter="url(#${p}-shadow)" d="M402 262 m-70 0 a70 70 0 1 0 140 0 a70 70 0 1 0 -140 0"/>
        ${[70, 58, 46, 34, 22].map((r) => `<circle cx="396" cy="252" r="${r}" stroke="#e8dfc6" stroke-width="11"/><circle cx="396" cy="252" r="${r + 5.5}" stroke="#b4a886" stroke-width="1"/>`).join('')}
        <path stroke="#e8dfc6" stroke-width="11" d="M466 252 C500 300 470 380 560 420"/>
        <path stroke="#20243a" stroke-width="4" stroke-dasharray="3 6 10 6 3 14" d="M470 262 C500 304 474 378 552 414"/>
      </g>
      <!-- The letter, finished. -->
      <g transform="rotate(-3 820 500)">
        <rect x="586" y="146" width="500" height="690" fill="#000" opacity=".35" filter="url(#${p}-shadow)"/>
        <rect x="576" y="134" width="500" height="690" fill="url(#${p}-sheet)"/>
        <text x="620" y="208" font-family="Caveat, cursive" font-size="50" fill="#23283a">Dearest Ada,</text>
        <path fill="none" stroke="#23283a" stroke-width="2.2" stroke-linecap="round" opacity=".85" d="${rows}"/>
        <path fill="none" stroke="#23283a" stroke-width="2.6" stroke-linecap="round" d="M900 790 q14 -26 26 0 q10 -20 22 -2 q12 -16 30 4 q8 6 20 -6"/>
      </g>
      <!-- The pen laid down, the inkwell, and the envelope to be walked to the post. -->
      <g transform="rotate(-38 1240 560)">
        <rect x="1060" y="556" width="360" height="12" rx="6" fill="#1a1410"/>
        <rect x="1040" y="555" width="26" height="14" rx="3" fill="#b8944a"/>
        <path fill="#8a8a8e" d="M1040 557 L1004 562 L1040 567Z"/>
      </g>
      <g>
        <rect x="1210" y="150" width="120" height="110" rx="12" fill="#2a3436" opacity=".85"/>
        <rect x="1222" y="162" width="96" height="86" rx="8" fill="#0e1214"/>
        <circle cx="1270" cy="205" r="22" fill="#b8944a"/><circle cx="1270" cy="205" r="13" fill="#0a0a10"/>
        <path fill="none" stroke="#e6eef0" stroke-width="3" opacity=".35" d="M1218 170 v70"/>
      </g>
      <g transform="rotate(7 1270 700)">
        <rect x="1110" y="618" width="340" height="200" fill="#000" opacity=".35" filter="url(#${p}-shadow)"/>
        <rect x="1100" y="606" width="340" height="200" fill="#e9dfc4"/>
        <path fill="none" stroke="#c8bb98" stroke-width="1.5" d="M1100 606 L1270 716 L1440 606"/>
        <rect x="1380" y="620" width="44" height="52" fill="#9a3a2a" stroke="#efe6cc" stroke-width="3" stroke-dasharray="3 2"/>
        <text x="1150" y="720" font-family="Caveat, cursive" font-size="40" fill="#23283a">Miss Ada</text>
        <path fill="none" stroke="#23283a" stroke-width="2" stroke-linecap="round" d="${scrawl(1180, 756, 180)} ${scrawl(1200, 788, 150)}"/>
      </g>
      <!-- Dawn through the window on the left. -->
      <path fill="url(#${p}-dawn)" d="M-40 -40 H900 L560 940 H-40Z"/>
      <rect width="1600" height="900" fill="url(#${p}-dark)"/>
    </g>
  </svg>`;
};
