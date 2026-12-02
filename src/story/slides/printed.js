// The epilogue, slide 3 [R20.11, design 21].

// The waltz in print at last, on the pianist's table in the spring sun: the engraved cover, "Valse. For E.
// and M. Vane", with a little oval of the marsh and its telegraph line; under it a copy open at the
// first page of music; the brown paper and string the first copy went off to Mrs Vane in, cut loose; and an
// envelope addressed to Ada, for the second. A jar of primroses by the window, and the window's light
// across it all.
export const printedScene = () => {
  const p = 'pr'; // its own ids: the story player gives every slide the same prefix
  let s = 41;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const f = (v) => v.toFixed(1);

  // A page of the waltz: five systems of two staves each, three-four time, notes from a seed.
  const page = (x, y, w) => {
    let out = '';
    for (let sys = 0; sys < 5; sys++) {
      for (const [k, staffY] of [[0, y + sys * 92], [1, y + sys * 92 + 38]]) {
        out += `<path d="${[0, 1, 2, 3, 4].map((l) => `M${x} ${f(staffY + l * 5)} h${w}`).join(' ')}"/>`;
        // Bar lines, three to a system.
        for (let b = 0; b <= 3; b++) out += `<path d="M${f(x + (b * w) / 3)} ${f(staffY)} v20"/>`;
        // Notes: three beats a bar; the treble moves, the bass keeps the waltz's oom-pah-pah.
        for (let b = 0; b < 3; b++) {
          for (let beat = 0; beat < 3; beat++) {
            const nx = x + (b * w) / 3 + 14 + beat * ((w / 3 - 20) / 3);
            const ny = k === 0 ? staffY + Math.round(rnd() * 8) * 2.5 : staffY + (beat === 0 ? 17.5 : 5);
            const stemUp = ny > staffY + 10;
            out += `<ellipse cx="${f(nx)}" cy="${f(ny)}" rx="3.3" ry="2.4" transform="rotate(-20 ${f(nx)} ${f(ny)})" class="pr-note"/>`;
            out += `<path d="M${f(nx + (stemUp ? 3 : -3))} ${f(ny)} v${stemUp ? -17 : 17}"/>`;
          }
        }
      }
      // The brace joining the two staves.
      out += `<path d="M${x - 6} ${y + sys * 92} q-6 29 0 58" fill="none"/>`;
    }
    return out;
  };

  return `
  <svg class="slide" data-scene="printed" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" style="--focus: 640px 430px; --zoom: 1.1">
    <defs>
      <linearGradient id="${p}-table" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#6a4a30"/><stop offset=".55" stop-color="#4e3522"/><stop offset="1" stop-color="#2e1f14"/>
      </linearGradient>
      <linearGradient id="${p}-paper" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#f6eedb"/><stop offset="1" stop-color="#e2d5b6"/>
      </linearGradient>
      <linearGradient id="${p}-page" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#efe6cf"/><stop offset="1" stop-color="#d9caa6"/>
      </linearGradient>
      <linearGradient id="${p}-kraft" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#b48a58"/><stop offset="1" stop-color="#8e6a40"/>
      </linearGradient>
      <linearGradient id="${p}-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#a8c4dc"/><stop offset="1" stop-color="#e4e8de"/>
      </linearGradient>
      <!-- The window's light: four panes laid across the table from the upper left. -->
      <linearGradient id="${p}-sun" x1="0" y1="0" x2="1" y2=".7">
        <stop offset="0" stop-color="#fff4d8" stop-opacity=".5"/><stop offset="1" stop-color="#fff4d8" stop-opacity="0"/>
      </linearGradient>
      <radialGradient id="${p}-vignette" cx=".45" cy=".45" r=".75">
        <stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".6"/>
      </radialGradient>
      <filter id="${p}-shadow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="9"/></filter>
      <clipPath id="${p}-oval"><ellipse cx="0" cy="0" rx="112" ry="70"/></clipPath>
    </defs>
    <g class="camera">
      <rect width="1600" height="900" fill="url(#${p}-table)"/>
      <!-- The grain of the walnut. -->
      <g fill="none" stroke="#2a1b10" stroke-width="1.4" opacity=".35">
        ${Array.from({ length: 22 }, (_, i) => `<path d="M-20 ${30 + i * 42} C400 ${20 + i * 42 + rnd() * 30} 900 ${40 + i * 42 - rnd() * 30} 1620 ${30 + i * 42 + rnd() * 20}"/>`).join('')}
      </g>

      <!-- The jar of primroses by the window, top left. -->
      <g transform="translate(250 250) scale(.9)">
        <ellipse cx="0" cy="96" rx="64" ry="14" fill="#1a110a" opacity=".5" filter="url(#${p}-shadow)"/>
        <path fill="#c8d8d4" opacity=".55" d="M-44 0 h88 v80 q0 18 -18 18 h-52 q-18 0 -18 -18z"/>
        <path fill="#e8f0ec" opacity=".35" d="M-34 6 h10 v82 h-10z"/>
        <g stroke="#4e7a3a" stroke-width="3" fill="none">
          <path d="M-10 40 q-20 -60 -50 -96 M0 40 q2 -70 -6 -110 M10 40 q24 -56 52 -88 M4 40 q-30 -40 -78 -52 M-4 40 q40 -30 86 -36"/>
        </g>
        <g fill="#6e9a4a"><ellipse cx="-70" cy="-30" rx="26" ry="10" transform="rotate(-30 -70 -30)"/><ellipse cx="74" cy="-24" rx="28" ry="10" transform="rotate(24 74 -24)"/></g>
        ${[[-60, -98], [-6, -112], [42, -90], [-80, -54], [84, -40], [20, -70], [-30, -76]].map(([x, y]) => `<g transform="translate(${x} ${y})">${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="0" cy="-9" rx="7" ry="9" fill="#f6e48a" transform="rotate(${a})"/>`).join('')}<circle r="4" fill="#d89a2a"/></g>`).join('')}
      </g>

      <!-- The brown paper and string the first copy went off in, to Mrs Vane: cut loose, pushed aside. -->
      <g transform="translate(1180 120) rotate(14)">
        <path fill="url(#${p}-kraft)" d="M0 0 L380 20 L360 300 L340 330 L-10 310 L-20 120Z"/>
        <path fill="none" stroke="#6e5030" stroke-width="1.5" opacity=".6" d="M30 40 L340 60 M20 150 L350 170 M10 260 L330 280"/>
        <path fill="none" stroke="#e6d8b4" stroke-width="3" d="M-40 180 C80 150 160 220 260 170 C320 140 380 160 440 120 M180 -20 C170 80 210 160 190 360"/>
        <path fill="none" stroke="#e6d8b4" stroke-width="3" d="M190 160 c-30 -30 -40 10 -10 10 c30 0 40 -40 10 -10"/>
      </g>

      <!-- The copy open at its first page, under the cover. -->
      <g transform="translate(700 210) rotate(5)">
        <rect x="14" y="16" width="500" height="640" fill="#000" opacity=".45" filter="url(#${p}-shadow)"/>
        <rect width="500" height="640" fill="url(#${p}-page)"/>
        <text x="250" y="58" text-anchor="middle" font-family="IM Fell English SC, serif" font-size="30" fill="#2a2018" letter-spacing="6">VALSE</text>
        <text x="250" y="84" text-anchor="middle" font-family="IM Fell English SC, serif" font-size="13" fill="#4a3c2c">For E. and M. Vane</text>
        <g stroke="#2a2018" stroke-width="1" fill="#2a2018">${page(56, 120, 410)}</g>
        <text x="250" y="620" text-anchor="middle" font-family="IM Fell English SC, serif" font-size="12" fill="#6a5a44">— 1 —</text>
      </g>

      <!-- The cover: engraved, a double rule, the title, a little oval of the marsh and its line. -->
      <g transform="translate(330 120) rotate(-4)">
        <rect x="18" y="20" width="440" height="600" fill="#000" opacity=".5" filter="url(#${p}-shadow)"/>
        <rect width="440" height="600" fill="url(#${p}-paper)"/>
        <g fill="none" stroke="#3a2c1e">
          <rect x="22" y="22" width="396" height="556" stroke-width="2.5"/>
          <rect x="32" y="32" width="376" height="536" stroke-width="1"/>
          ${[[32, 32, 1, 1], [408, 32, -1, 1], [32, 568, 1, -1], [408, 568, -1, -1]].map(([x, y, sx, sy]) => `<path stroke-width="1.4" d="M${x + sx * 4} ${y + sy * 30} c${sx * 18} ${sy * -4} ${sx * 22} ${sy * -14} ${sx * 12} ${sy * -22} c${sx * -6} ${sy * -5} ${sx * -12} ${sy * 2} ${sx * -6} ${sy * 7} M${x + sx * 30} ${y + sy * 4} c${sx * -4} ${sy * 18} ${sx * -14} ${sy * 22} ${sx * -22} ${sy * 12}"/>`).join('')}
        </g>
        <g font-family="IM Fell English SC, serif" fill="#2a2018" text-anchor="middle">
          <text x="220" y="150" font-size="88" letter-spacing="10">VALSE</text>
          <path d="M120 176 h70 m60 0 h70" stroke="#2a2018" stroke-width="1.2"/>
          <circle cx="220" cy="176" r="4"/>
          <text x="220" y="222" font-size="28">For E. and M. Vane</text>
          <text x="220" y="250" font-size="15" fill="#4a3c2c">for the Pianoforte</text>
        </g>
        <!-- The vignette: the marsh at dawn, the poles going away along the line. -->
        <g transform="translate(220 360)">
          <ellipse rx="116" ry="74" fill="none" stroke="#3a2c1e" stroke-width="2"/>
          <g clip-path="url(#${p}-oval)">
            <rect x="-120" y="-80" width="240" height="160" fill="#ece2c8"/>
            <g stroke="#3a2c1e" stroke-width=".8" opacity=".55">${Array.from({ length: 9 }, (_, i) => `<path d="M-120 ${-60 + i * 7} h240"/>`).join('')}</g>
            <path fill="#5a4a36" d="M-120 14 C-60 10 0 16 60 12 C90 10 110 13 120 12 V80 H-120Z"/>
            <g stroke="#3a2c1e" stroke-width="1" opacity=".7">${Array.from({ length: 14 }, (_, i) => `<path d="M-120 ${20 + i * 4.4} h240"/>`).join('')}</g>
            <g fill="#2a2018">
              <path d="M-78 40 V-34 h2.6 V40z"/><rect x="-92" y="-31" width="30" height="2"/>
              <path d="M-14 26 V-14 h1.8 V26z"/><rect x="-23" y="-12" width="20" height="1.4"/>
              <path d="M30 18 V-2 h1.2 V18z"/><rect x="25" y="-1" width="12" height="1"/>
              <path d="M58 15 V5 h1 V15z"/>
            </g>
            <path fill="none" stroke="#2a2018" stroke-width=".8" d="M-120 -24 Q-100 -20 -78 -32 Q-46 -14 -14 -12 Q8 -4 30 -1 Q44 3 58 5 Q80 9 120 10"/>
            <path fill="#2a2018" d="M-6 30 L-6 4 L-14 4 L6 -10 L26 4 L18 4 L18 30Z" opacity=".85"/>
          </g>
        </g>
        <g font-family="IM Fell English SC, serif" fill="#3a2c1e" text-anchor="middle">
          <text x="220" y="500" font-size="14">Published by the Author</text>
          <text x="220" y="522" font-size="12">MCMIV</text>
          <text x="220" y="546" font-size="12">Price 2s.</text>
        </g>
      </g>

      <!-- The envelope for Ada, for the second copy, ready by it. -->
      <g transform="translate(1090 560) rotate(-8)">
        <rect x="10" y="12" width="360" height="210" fill="#000" opacity=".45" filter="url(#${p}-shadow)"/>
        <rect width="360" height="210" fill="#ece2c6"/>
        <path fill="none" stroke="#c4b48e" stroke-width="2" d="M0 0 L180 112 L360 0"/>
        <rect x="290" y="16" width="48" height="56" fill="#b8423a"/><rect x="295" y="21" width="38" height="46" fill="none" stroke="#f0dcc4" stroke-width="1.4"/>
        <text x="70" y="150" font-family="Caveat, cursive" font-size="40" fill="#23283a">Miss Ada</text>
      </g>

      <!-- The spring sun through the window's panes, across the table. -->
      <g fill="url(#${p}-sun)" class="pr-light">
        <path d="M0 0 H520 L980 900 H0Z" opacity=".55"/>
        <path d="M120 0 H260 L640 900 H420Z" fill="#fff8e4" opacity=".08"/>
      </g>
      <rect width="1600" height="900" fill="url(#${p}-vignette)"/>
    </g>
  </svg>`;
};
