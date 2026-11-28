// Slide 2 of the story [R17.1], and by day for Day Shift [R19.3].
import { inDaylight, withDayParts } from './day.js';

// 2. A rented room under the roof, by a candle stub: what is left, counted out on the table beside an
// empty purse, the rent book and a sheet of the waltz; wet roofs and chimney pots outside. As the letter
// says "It will not last me the month", a draught bends the candle flame and the light dips (story.css).
// By day the pianist's fine rooms: papered walls, a gilt mirror, velvet curtains, the town in the
// sun outside, and on the table banknotes and gold in piles, a full purse, flowers.
export const roomScene = (_prefix = 'of', { day = false, town = ROOM_TOWN } = {}) => {
  // A coin lying flat, seen at a slant: its edge, its face, a rim and a glint of the candle.
  const coin = (x, y, r, [face, edge, rim, glint]) => `
    <ellipse cx="${x}" cy="${y + 2}" rx="${r}" ry="${r * .32}" fill="${edge}"/>
    <ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * .32}" fill="${face}"/>
    <ellipse cx="${x}" cy="${y}" rx="${r * .82}" ry="${r * .25}" fill="none" stroke="${rim}" stroke-width=".8"/>
    <path fill="none" stroke="${glint}" stroke-width="1.2" stroke-linecap="round" d="M${x - r * .7} ${y - r * .12} q${r * .4} ${-r * .14} ${r * .9} ${-r * .14}"/>`;
  const pile = (x, y, r, n, metal) => Array.from({ length: n }, (_, i) => coin(x, y - i * 3, r, metal)).join('');
  const COPPER = ['#a8643a', '#5a2e14', '#6a3a1c', '#e0a068'];
  const SILVER = ['#c4b698', '#6a6252', '#857c68', '#f4e8c8'];

  // The waltz in manuscript: staves, clefs, the six flats of E-flat minor, and the notes, in ink.
  const INK = '#2a2a3a';
  const staff = (x0, x1, top) => [0, 6, 12, 18, 24].map((dy) => `M${x0} ${top + dy} H${x1}`).join(' ');
  const head = (x, y, open) => `<ellipse cx="${x}" cy="${y}" rx="4" ry="2.9" transform="rotate(-22 ${x} ${y})"`
    + ` fill="${open ? 'none' : INK}" stroke="${INK}" stroke-width="1.3"/>`;
  // A note: its head at x, y; the stem up or down; open for a half note; dot for a dotted one.
  const note = (x, y, { up = true, open = false, dot = false } = {}) => head(x, y, open)
    + `<path stroke="${INK}" stroke-width="1.2" d="${up ? `M${x + 3.8} ${y - 1} V${y - 21}` : `M${x - 3.8} ${y + 1} V${y + 21}`}"/>`
    + (dot ? `<circle cx="${x + 9}" cy="${y - 1}" r="1.4" fill="${INK}"/>` : '');
  // A chord of the left hand's "pah": two heads a third apart, on one stem.
  const chord = (x, y) => head(x, y) + head(x, y + 6) + `<path stroke="${INK}" stroke-width="1.2" d="M${x - 3.8} ${y + 7} V${y + 26}"/>`;
  const flat = (x, y) => `<path fill="none" stroke="${INK}" stroke-width="1.1" d="M${x} ${y - 10} V${y + 3} q6 -6 6 -2 q0 3 -6 5"/>`;
  const flats = (x, top, steps) => steps.map((st, i) => flat(x + i * 6, top + st * 3)).join('');
  const TREBLE_FLATS = [4, 1, 5, 2, 6, 3]; // B, E, A, D, G, C, in steps down from the top line
  const BASS_FLATS = [6, 3, 7, 4, 8, 5];
  const trebleClef = (x, t) => `<path fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round" d="M${x + 2} ${t + 34}
    C${x + 3} ${t + 18} ${x + 1} ${t} ${x + 5} ${t - 8} C${x + 10} ${t - 2} ${x + 7} ${t + 8} ${x - 4} ${t + 17}
    C${x - 10} ${t + 23} ${x - 6} ${t + 30} ${x + 2} ${t + 30} C${x + 9} ${t + 30} ${x + 10} ${t + 20} ${x + 2} ${t + 19}
    C${x - 3} ${t + 19} ${x - 3} ${t + 25} ${x + 1} ${t + 25} M${x + 2} ${t + 34} q-1 5 -5 4 q-3 -1 -2 -4"/>`;
  const bassClef = (x, t) => `<path fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"
    d="M${x - 3} ${t + 5} C${x + 2} ${t - 2} ${x + 12} ${t + 1} ${x + 10} ${t + 9} C${x + 8} ${t + 16} ${x} ${t + 21} ${x - 4} ${t + 23}"/>`
    + `<circle cx="${x - 2}" cy="${t + 6}" r="2.2" fill="${INK}"/><circle cx="${x + 15}" cy="${t + 3}" r="1.3" fill="${INK}"/>`
    + `<circle cx="${x + 15}" cy="${t + 9}" r="1.3" fill="${INK}"/>`;
  const time = (x, t) => `<g font-family="serif" font-weight="bold" font-size="13" fill="${INK}" text-anchor="middle">`
    + `<text x="${x}" y="${t + 11}">3</text><text x="${x}" y="${t + 23}">4</text></g>`;
  // Oom-pah-pah: a low note on the beat, a chord on two and three.
  const oomPahPah = (x, root, gap = 28) => note(x, root) + chord(x + gap, 102) + chord(x + gap * 2, 102);
  const music = () => {
    const T1 = 52, B1 = 96, T2 = 150;
    return `
        <g fill="none" stroke="#7a6a50" stroke-width="1.1">
          <path d="${staff(22, 400, T1)} ${staff(22, 400, B1)} ${staff(22, 400, T2)}"/>
          <path d="M22 ${T1} V${B1 + 24} M190 ${T1} V${B1 + 24} M280 ${T1} V${B1 + 24} M400 ${T1} V${B1 + 24}
            M22 ${T2} V${T2 + 24} M160 ${T2} V${T2 + 24} M250 ${T2} V${T2 + 24} M330 ${T2} V${T2 + 24} M400 ${T2} V${T2 + 24}"/>
        </g>
        <path fill="none" stroke="${INK}" stroke-width="2" d="M18 ${T1} q-6 17 0 34 q-6 17 0 34"/>
        ${trebleClef(30, T1)}${flats(44, T1, TREBLE_FLATS)}${time(88, T1)}
        ${bassClef(30, B1)}${flats(46, B1, BASS_FLATS)}${time(88, B1)}
        ${note(112, 64, { open: true, dot: true })}
        ${note(204, 55, { up: false })}${note(230, 61, { up: false })}${note(256, 64, { up: false })}
        <path fill="none" stroke="${INK}" stroke-width="1.1" d="M200 48 Q230 36 260 46"/>
        ${note(296, 70, { open: true })}${note(356, 67)}
        <text x="104" y="90" font-family="Georgia, serif" font-style="italic" font-weight="bold" font-size="12" fill="${INK}">p</text>
        ${oomPahPah(110, 117)}${oomPahPah(200, 111)}${oomPahPah(294, 117, 36)}
        ${trebleClef(30, T2)}${flats(44, T2, TREBLE_FLATS)}
        <path fill="none" stroke="${INK}" stroke-width="3" d="M87.8 ${T2 - 8.5} L103.8 ${T2 - 11.5}"/>
        ${note(84, T2 + 12)}${note(100, T2 + 9)}${note(124, T2 + 6, { up: false })}${note(146, T2 + 3, { up: false })}
        ${note(172, T2 + 9, { open: true, dot: true })}
        <!-- A bar scratched out and left. -->
        ${note(262, T2 + 15)}${note(288, T2 + 12)}${note(314, T2 + 9)}
        <path fill="none" stroke="${INK}" stroke-width="1.6" d="M254 ${T2 + 20} l10 -22 l8 24 l9 -24 l8 24 l9 -24 l8 24 l9 -22 l6 20"/>
        ${note(344, T2 + 6, { up: false, open: true })}${note(384, T2 + 12)}`;
  };

  const svg = `
  <svg class="slide${day ? ' by-day' : ''}" data-scene="room" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" style="--focus: 820px 660px; --zoom: 1.12">
    <defs>
      <!-- Cheap striped paper, faded, with a damp stain spreading from the corner under the eaves. -->
      <pattern id="ro-paper" width="72" height="72" patternUnits="userSpaceOnUse">
        <rect width="72" height="72" fill="#2c231b"/><rect width="26" height="72" fill="#30261d"/>
        <path fill="#372b20" d="M49 14 q5 7 0 14 q-5 -7 0 -14z M49 50 q5 7 0 14 q-5 -7 0 -14z M45 32 q4 3 8 0 q-4 -3 -8 0z"/>
      </pattern>
      <radialGradient id="ro-damp" cx="240" cy="190" r="260" gradientUnits="userSpaceOnUse">
        <stop offset="0" stop-color="#4a3e2a" stop-opacity=".5"/><stop offset=".6" stop-color="#3a3020" stop-opacity=".25"/>
        <stop offset="1" stop-color="#3a3020" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="ro-night" x1="0" y1="58" x2="0" y2="300" gradientUnits="userSpaceOnUse">
        <stop offset="0" stop-color="#101216"/><stop offset=".5" stop-color="#2a2629"/><stop offset="1" stop-color="#65503a"/>
      </linearGradient>
      <!-- The town's rows, lighter and warmer the further off, each fading into the mist at its foot. -->
      <linearGradient id="ro-far" x1="0" y1="330" x2="0" y2="420" gradientUnits="userSpaceOnUse">
        <stop offset="0" stop-color="#2c2421"/><stop offset="1" stop-color="#3e3128"/>
      </linearGradient>
      <linearGradient id="ro-back" x1="0" y1="288" x2="0" y2="340" gradientUnits="userSpaceOnUse">
        <stop offset="0" stop-color="#241e1c"/><stop offset="1" stop-color="#342922"/>
      </linearGradient>
      <linearGradient id="ro-between" x1="0" y1="310" x2="0" y2="370" gradientUnits="userSpaceOnUse">
        <stop offset="0" stop-color="#1c1819"/><stop offset="1" stop-color="#2a221f"/>
      </linearGradient>
      <!-- Soft puffs of smoke; a gradient rather than the blur filter, which would smear puffs this small away. -->
      <radialGradient id="ro-puff-far"><stop offset="0" stop-color="#7a6452"/><stop offset="1" stop-color="#7a6452" stop-opacity="0"/></radialGradient>
      <radialGradient id="ro-puff-near"><stop offset="0" stop-color="#6a6266"/><stop offset="1" stop-color="#6a6266" stop-opacity="0"/></radialGradient>
      <linearGradient id="ro-table" x1="0" y1="540" x2="0" y2="900" gradientUnits="userSpaceOnUse">
        <stop offset="0" stop-color="#3a2614"/><stop offset=".4" stop-color="#4a3018"/><stop offset="1" stop-color="#22160b"/>
      </linearGradient>
      <!-- The candle is the only light. -->
      <radialGradient id="ro-candlelight" cx="470" cy="552" r="900" gradientUnits="userSpaceOnUse">
        <stop offset="0" stop-color="#ffd590" stop-opacity=".42"/><stop offset=".25" stop-color="#e8a050" stop-opacity=".18"/>
        <stop offset=".6" stop-color="#e8a050" stop-opacity=".05"/><stop offset="1" stop-color="#e8a050" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="ro-flame" cx=".5" cy=".62" r=".5">
        <stop offset="0" stop-color="#fff6d8"/><stop offset=".45" stop-color="#ffd27a"/><stop offset="1" stop-color="#e98a2a" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="ro-halo">
        <stop offset="0" stop-color="#ffd27a" stop-opacity=".5"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="ro-dark" cx="700" cy="620" r="980" gradientUnits="userSpaceOnUse">
        <stop offset=".3" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".78"/>
      </radialGradient>
      <linearGradient id="ro-enamel" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#e8e0cc"/><stop offset=".5" stop-color="#cfc6b0"/><stop offset="1" stop-color="#8a8270"/>
      </linearGradient>
      <linearGradient id="ro-wax" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#f4e6c4"/><stop offset=".6" stop-color="#e2d0a6"/><stop offset="1" stop-color="#a8966e"/>
      </linearGradient>
      <filter id="ro-shadow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5"/></filter>
      <clipPath id="ro-glass"><rect x="948" y="58" width="484" height="424"/></clipPath>
      <pattern id="ro-rain" width="76" height="280" patternUnits="userSpaceOnUse">
        <path stroke="#cbbb98" stroke-width="1" d="M14 20 l-6 22 M52 90 l-6 22 M30 170 l-6 22 M70 220 l-6 22 M40 4 l-6 22 M8 128 l-6 22"/>
      </pattern>
    </defs>
    <g class="camera">
      <!-- The wall, and the eaves sloping down into the room. -->
      <rect width="1600" height="560" fill="url(#ro-paper)"/>
      <g class="night-only">
      <rect width="1600" height="560" fill="url(#ro-damp)"/>
      <path fill="#17110c" d="M-20 -20 H760 L-20 400Z"/>
      <path fill="none" stroke="#2a1e14" stroke-width="6" d="M760 -20 L-20 400"/>
      <path fill="#3e3326" opacity=".6" d="M640 46 l14 4 l-4 30 l-12 -6z"/>
      </g>
      <!--day:wall-->

      <!-- The window under the eaves: a sash of four panes, and outside the town by night in the rain. -->
      <rect x="928" y="38" width="524" height="464" fill="#2a2018"/>
      <g clip-path="url(#ro-glass)">
        <rect x="948" y="58" width="484" height="424" fill="url(#ro-night)"/>
        <!-- Low cloud lit from beneath by the town. -->
        <g transform="translate(0 -110)">
          <g class="clouds" fill="#6a5440" filter="url(#ln-blur)" opacity=".55">
            <ellipse cx="1060" cy="300" rx="160" ry="22"/><ellipse cx="1330" cy="282" rx="190" ry="26"/><ellipse cx="1200" cy="330" rx="240" ry="18"/>
          </g>
        </g>
        <g class="night-only">
        <g transform="translate(0 -86)">
          <!-- Far off: a spire with its clock lit, a mill chimney, the dome of the town hall, a gasholder. -->
          <g fill="url(#ro-far)">
            <path d="M950 600 V352 h30 v-14 h40 l20 -14 l20 14 h50 v-20 h60 v20 h40 l24 -16 l24 16 h60 v-10 h50 v10 h60 V600Z"/>
            <path d="M1000 352 V286 h22 v66Z M998 286 l13 -70 l13 70Z"/>
            <path d="M1112 352 L1116 232 h10 L1130 352Z"/>
            <path d="M1268 340 V312 h70 v28Z M1272 312 a31 31 0 0 1 62 0Z M1300 281 v-14 h6 v14Z M1297 268 l6 -8 l6 8z"/>
          </g>
          <path fill="none" stroke="#2c2421" stroke-width="1.6" d="M1372 348 V300 M1392 348 V300 M1412 348 V300 M1432 348 V300 M1372 300 H1440 M1372 324 H1440 M1372 300 L1392 324 L1412 300 L1432 324"/>
          <path fill="#272020" d="M1370 348 h70 v-26 q-35 -8 -70 0z"/>
          <circle class="night-only" cx="1011" cy="300" r="5" fill="#d9a050" opacity=".75"/>
          <!-- The mill chimney's smoke: puffs leave the stack one after another, swell and drift off on the wind.
               Slow and short from this far off, quick and long from the near stack: that reads as distance. -->
          <g class="plume plume-far" fill="url(#ro-puff-far)">
            <ellipse cx="1121" cy="226" rx="9" ry="6" style="--delay: 0s"/><ellipse cx="1121" cy="226" rx="9" ry="6" style="--delay: -3.5s"/>
            <ellipse cx="1121" cy="226" rx="9" ry="6" style="--delay: -7s"/><ellipse cx="1121" cy="226" rx="9" ry="6" style="--delay: -10.5s"/>
          </g>
                    <g class="night-only" fill="#c07a40" opacity=".4">
            <rect x="962" y="366" width="3" height="4"/><rect x="1046" y="360" width="3" height="4"/><rect x="1154" y="356" width="3" height="4"/>
            <rect x="1226" y="362" width="3" height="4"/><rect x="1352" y="370" width="3" height="4"/><rect x="1240" y="374" width="3" height="4"/>
          </g>
        </g>
        <!-- Mist hanging over the roofs, lit by the town, between one row and the next. -->
        <ellipse class="fog night-only" cx="1190" cy="298" rx="320" ry="16" fill="#6a5440" opacity=".3" filter="url(#ln-blur)"/>
        <!-- Between the far town and the nearer row, two rows of scattered roofs, with gaps left so what is
             behind shows through, to give the town some depth. -->
        <g fill="url(#ro-back)">
          <path d="M948 500 V296 h28 V500Z M954 296 v-10 h6 v10z"/>
          <path d="M1004 500 V304 l24 -16 l24 16 V500Z"/>
          <path d="M1088 500 V300 h52 V500Z M1096 300 v-14 h8 v14z M1116 300 v-10 h7 v10z"/>
          <path d="M1150 500 V306 h30 l24 -20 l24 20 V500Z M1212 500 V282 l18 -26 l18 26 V500Z"/>
          <path d="M1350 500 V300 l20 -14 l20 14 V500Z"/>
        </g>
                <g class="night-only" fill="#c8844a" opacity=".45">
          <rect x="1024" y="308" width="3" height="4"/><rect x="1228" y="304" width="3" height="4"/><rect x="1366" y="306" width="3" height="4"/>
        </g>
        <ellipse class="fog night-only" cx="1190" cy="330" rx="320" ry="12" fill="#6a5440" opacity=".15" filter="url(#ln-blur)"/>
        <g transform="translate(0 14)">
          <g fill="url(#ro-between)">
            <path d="M948 500 V320 h18 l28 -20 l28 20 h6 V500Z M958 320 v-12 h7 v12z"/>
            <path d="M1104 500 V330 l28 -20 l28 20 h8 V316 h48 V500Z M1176 316 v-14 h8 v14z M1196 316 v-10 h7 v10z"/>
            <path d="M1234 500 V324 l34 -18 l34 18 V500Z M1244 318 v-12 h7 v12z"/>
          </g>
                    <g class="night-only" fill="#d9a050" opacity=".55">
            <rect x="986" y="334" width="4" height="5"/><rect x="1140" y="344" width="4" height="5"/>
            <rect x="1206" y="330" width="4" height="5"/><rect x="1262" y="340" width="4" height="5"/>
          </g>
        </g>
        <ellipse class="fog night-only" cx="1190" cy="372" rx="320" ry="12" fill="#6a5440" opacity=".18" filter="url(#ln-blur)"/>
        <g transform="translate(0 -20)">
          <!-- Nearer: a row of roofs and chimney stacks, a few windows still lit, and the glow of a street
               lamp coming up from the street between. -->
          <circle class="night-only" cx="1218" cy="470" r="70" fill="url(#ro-halo)" opacity=".6"/>
          <path fill="#151418" d="M948 500 V396 h36 v-24 h8 v-6 h8 v6 h8 v-6 h8 v6 h6 v24 h60 l40 -28 l40 28 h30 V500Z
            M1240 500 V400 h50 l30 -22 l30 22 h22 v-30 h8 v-6 h9 v6 h9 v-6 h8 v6 h6 v30 h20 V500Z
            M1030 500 V300 l32 -30 l32 30 V500Z M1384 500 V318 h48 V500Z M1392 318 v-18 h9 v18z M1412 318 v-13 h9 v13z"/>
          <!-- The warehouse's hoist beam and loading doors, and a lamp in the terrace's top window. -->
          <path fill="#151418" d="M1058 296 h22 v4 h-22z"/>
          <path fill="none" stroke="#151418" stroke-width="1.2" d="M1078 300 V318"/>
          <path fill="#100f13" d="M1054 312 h16 v26 h-16z M1054 352 h16 v26 h-16z"/>
                    <g class="night-only" fill="#d9a050" opacity=".7"><rect x="1400" y="330" width="7" height="9"/><rect x="1020" y="404" width="7" height="9"/><rect x="1112" y="394" width="6" height="8"/>
            <rect x="1312" y="410" width="7" height="9"/><rect x="1410" y="408" width="6" height="8"/></g>
        </g>
        <ellipse class="fog night-only" cx="1190" cy="404" rx="320" ry="14" fill="#6a5440" opacity=".22" filter="url(#ln-blur)"/>
        <!-- The nearest roof, its slates shining wet, a chimney stack, and a cat sitting out the rain on the ridge. -->
        <path fill="#0f0f12" d="M948 484 V452 L1190 424 L1432 446 V484Z"/>
        <path fill="none" stroke="#3a3a42" stroke-width="1" opacity=".5" d="M948 462 L1190 434 L1432 456 M948 472 L1190 444 L1432 466"/>
        <path fill="#0b0b0d" d="M1300 440 V210 h56 v230Z M1296 210 h64 v-8 h-64z M1304 202 v-22 h11 v22z M1321 202 v-30 h12 v30z M1339 202 v-20 h11 v20z"/>
        <g class="plume plume-near" fill="url(#ro-puff-near)">
          <ellipse cx="1327" cy="170" rx="9" ry="6" style="--delay: 0s"/><ellipse cx="1327" cy="170" rx="9" ry="6" style="--delay: -0.6s"/>
          <ellipse cx="1327" cy="170" rx="9" ry="6" style="--delay: -1.2s"/><ellipse cx="1327" cy="170" rx="9" ry="6" style="--delay: -1.8s"/>
          <ellipse cx="1327" cy="170" rx="9" ry="6" style="--delay: -2.4s"/><ellipse cx="1327" cy="170" rx="9" ry="6" style="--delay: -3s"/>
          <ellipse cx="1327" cy="170" rx="9" ry="6" style="--delay: -3.6s"/><ellipse cx="1327" cy="170" rx="9" ry="6" style="--delay: -4.2s"/>
        </g>
        <path fill="#060607" transform="translate(64 2)" d="M1146 430 c-2 -8 0 -16 4 -18 l-1 -6 l3 3 h4 l3 -3 l-1 6 c4 2 6 10 4 18z"/>
        <path fill="none" stroke="#060607" stroke-width="2.4" stroke-linecap="round" transform="translate(64 2)" d="M1162 428 q12 2 10 -8 q-1 -4 2 -6"/>
        </g>
        <!--day:town-->
        <!-- The rain falling outside, and on the glass drops sitting and sliding down. -->
        <g class="drizzle drizzle-far night-only" opacity=".14"><rect x="748" y="-400" width="900" height="1300" fill="url(#ro-rain)"/></g>
        <g class="night-only" fill="#b8a888" opacity=".7" data-drops='[{"x": [952, 1428], "y": [62, 478], "n": 110, "seed": 211, "r": [0.8, 2.4]}, {"x": [952, 1428], "y": [252, 260], "n": 22, "seed": 212, "r": [1, 1.8]}]'></g>
        <g class="night-only" data-drips='{"panes": [[948, 58, 1186, 260], [1194, 58, 1432, 260], [948, 284, 1186, 482], [1194, 284, 1432, 482]], "seed": 213, "scale": 1}'></g>
      </g>
      <!-- Sash bars and the meeting rail. -->
      <g fill="#3a2c20">
        <rect x="1186" y="58" width="8" height="424"/><rect x="948" y="260" width="484" height="24"/>
        <rect x="942" y="52" width="496" height="6"/><rect x="942" y="482" width="496" height="6"/>
      </g>
      <rect x="914" y="498" width="552" height="18" fill="#3a2a1c"/><rect x="914" y="516" width="552" height="5" fill="#120c08" opacity=".6"/>
      <!-- A thin curtain, hanging limp at one side. -->
      <g class="night-only">
      <path fill="#2c2a1e" d="M874 26 h84 C954 160 962 320 952 528 H868 C876 360 868 200 874 26Z"/>
      <path fill="none" stroke="#1c1a12" stroke-width="3" d="M894 32 C890 180 896 360 886 524 M918 32 C922 180 914 360 922 524 M940 32 C938 200 944 360 938 524"/>
      </g>
      <!--day:curtains-->
      <rect x="858" y="20" width="620" height="6" rx="3" fill="#4a3a22"/>

      <!-- The table, its back edge against the wall. -->
      <rect y="536" width="1600" height="10" fill="#120b06" opacity=".7"/>
      <rect y="540" width="1600" height="360" fill="url(#ro-table)"/>
      <path fill="none" stroke="#1e130a" stroke-width="2" d="M-20 612 H1620 M-20 712 H1620 M-20 846 H1620"/>
      <path fill="none" stroke="#5a3c20" stroke-width="1" opacity=".5" d="M40 580 q200 -6 400 0 t420 2 M600 652 q180 6 360 0 t380 -4 M80 770 q240 -8 480 0 t500 6 M300 880 q300 8 600 0"/>

      <!-- The waltz, written out by hand for piano: a sheet of manuscript lying at the back of the table. -->
      <g transform="translate(600 552) rotate(-1.5) scale(1.12 .5)">
        <path fill="#000" opacity=".35" filter="url(#ro-shadow)" d="M16 16 H436 V216 H16Z"/>
        <rect width="420" height="200" fill="#cdbd96"/>
        <text x="210" y="30" text-anchor="middle" font-family="Caveat, cursive" font-size="30" fill="${INK}">Valse</text>
        <text x="30" y="38" font-family="Caveat, cursive" font-size="14" fill="${INK}">Lento</text>
        ${music()}
      </g>

      <!-- The candle stub in its enamel chamberstick, and the light it gives. -->
      <ellipse cx="490" cy="664" rx="80" ry="16" fill="#000" opacity=".45" filter="url(#ro-shadow)"/>
      <g transform="translate(470 648)">
        <path fill="#5a6a7a" d="M-66 0 a66 16 0 0 0 132 0 v4 a66 16 0 0 1 -132 0z"/>
        <ellipse rx="66" ry="16" fill="url(#ro-enamel)"/>
        <ellipse rx="56" ry="12" fill="none" stroke="#a89e88" stroke-width="1.2"/>
        <path fill="none" stroke="#4a5a6a" stroke-width="2.5" d="M-66 0 a66 16 0 0 0 132 0"/>
        <path fill="none" stroke="url(#ro-enamel)" stroke-width="6" d="M60 -6 q34 -4 30 14 q-4 14 -30 10"/>
        <ellipse cy="-4" rx="20" ry="6" fill="#bdb4a0"/>
        <rect x="-15" y="-74" width="30" height="70" fill="url(#ro-wax)"/>
        <ellipse cy="-74" rx="15" ry="4.5" fill="#efe0bc"/>
        <path fill="#efe0bc" d="M-15 -72 q-3 18 -1 30 q2 4 3 -2 q0 -14 2 -26z M9 -73 q3 10 2 24 q2 6 4 0 q0 -14 0 -26z M-6 -6 q-12 2 -14 4 h20z"/>
        <path stroke="#1a1208" stroke-width="1.6" d="M0 -74 q1 -6 0 -10"/>
      </g>
      <!--day:flowers-->
      <g class="candle night-only">
        <rect width="1600" height="900" fill="url(#ro-candlelight)"/>
        <circle cx="470" cy="554" r="60" fill="url(#ro-halo)"/>
        <g transform="translate(470 566)"><g class="flame-dip">
          <path class="candle-flame" fill="url(#ro-flame)" d="M0 -40 C7 -26 10 -12 7 -4 C5 2 -5 2 -7 -4 C-10 -12 -7 -26 0 -40Z"/>
        </g></g>
      </g>

      <!-- What is left: pennies, two shillings, a sixpence and a half-crown, beside the empty purse;
           drawn at their own size and brought closer as one. -->
      <g class="night-only" transform="translate(800 760) scale(1.32) translate(-800 -760)">
      <g fill="#000" opacity=".45" filter="url(#ro-shadow)">
        <ellipse cx="826" cy="694" rx="34" ry="8"/><ellipse cx="904" cy="706" rx="24" ry="6"/>
        <ellipse cx="966" cy="680" rx="26" ry="6"/><ellipse cx="1110" cy="712" rx="70" ry="14"/>
      </g>
      ${pile(810, 692, 22, 4, COPPER)}
      ${pile(890, 704, 15, 2, SILVER)}
      ${coin(952, 678, 19, SILVER)}
      ${coin(860, 734, 11, SILVER)}
      ${coin(930, 736, 22, COPPER)}
      ${coin(815, 680, 22, COPPER)}
      <!-- The purse, its brass frame open, empty. -->
      <g transform="translate(1100 700)">
        <path fill="#2a1a10" d="M-58 -6 C-62 14 -40 26 0 26 C40 26 62 14 58 -6 C30 4 -30 4 -58 -6Z"/>
        <path fill="#1a0f08" d="M-54 -8 C-30 -2 30 -2 54 -8 C40 -16 -40 -16 -54 -8Z"/>
        <path fill="none" stroke="#a27a33" stroke-width="3" d="M-56 -7 C-30 0 30 0 56 -7"/>
        <path fill="none" stroke="#a27a33" stroke-width="3" d="M-52 -12 C-34 -40 34 -40 52 -12"/>
        <path fill="#3a2414" d="M-50 -14 C-34 -36 34 -36 50 -14 C30 -22 -30 -22 -50 -14Z"/>
        <g fill="#c49a4a"><circle cx="-6" cy="-36" r="4"/><circle cx="6" cy="-36" r="4"/></g>
      </g>

      <!-- The rent book, and the sum on a scrap of paper. -->
      <g transform="translate(556 708) rotate(-6)">
        <rect x="4" y="6" width="150" height="90" fill="#000" opacity=".35" filter="url(#ro-shadow)"/>
        <path fill="#b8a27a" d="M0 0 H146 L156 84 H8Z"/>
        <path fill="none" stroke="#6a5436" stroke-width="1.2" d="M8 8 H140 L148 76 H14Z"/>
        <text x="78" y="36" text-anchor="middle" font-family="IM Fell English SC, serif" font-size="17" fill="#3a2a18">RENT BOOK</text>
        <text x="80" y="58" text-anchor="middle" font-family="IM Fell English SC, serif" font-size="10" fill="#3a2a18">four shillings weekly</text>
      </g>
      <g transform="translate(712 700) rotate(4)">
        <rect x="3" y="5" width="112" height="92" fill="#000" opacity=".3" filter="url(#ro-shadow)"/>
        <path fill="#d2c39e" d="M0 0 H108 L112 90 H6 L2 66Z"/>
        <g font-family="Caveat, cursive" font-size="15" fill="#3a3448" text-anchor="end">
          <text x="50" y="19">2/6</text><text x="50" y="33">2/–</text><text x="50" y="47">6</text><text x="50" y="61">5</text>
          <text x="50" y="81">5/5</text>
        </g>
        <path stroke="#3a3448" stroke-width="1" d="M20 66 H56"/>
        <text x="60" y="33" font-family="Caveat, cursive" font-size="13" fill="#3a3448">rent 4/–</text>
        <text x="60" y="47" font-family="Caveat, cursive" font-size="13" fill="#3a3448">a week</text>
      </g>
      <path stroke="#5a2a1a" stroke-width="5" stroke-linecap="round" d="M890 792 L1000 768"/>
      <path fill="#d8b888" d="M1000 768 l14 -5 l-12 9z"/><path fill="#1a1410" d="M1012 763.5 l3 -1 l-2 2z"/>
      </g>
      <!--day:money-->

      <rect class="night-only" width="1600" height="900" fill="url(#ro-dark)"/>
    </g>
  </svg>`;
  if (!day) return svg;
  const look = ROOM_TOWNS[town] ?? ROOM_TOWNS[ROOM_TOWN];
  return withDayParts(inDaylight(svg, ROOM_KEEP), roomDay({ coin, pile, look }));
};

// Colours kept as they are by day, or given their own: a clear sky in the window, a cream and sage
// striped paper, a polished mahogany table, the ink on the music.
const ROOM_KEEP = {
  '#101216': '#6f9fd2', '#2a2629': '#a6c4e2', '#65503a': '#e6e2d2',
  '#2c231b': '#e9dec4', '#30261d': '#dfe3cc', '#372b20': '#c9b48a',
  '#3a2614': '#7a4a2a', '#4a3018': '#8a5632', '#22160b': '#5a341c', '#1e130a': '#5e3820', '#120b06': '#4a2c18',
  '#2a2a3a': '#2a2a3a', '#3a3448': '#3a3448', '#3a2a18': '#3a2a18',
  // The staff lines on the music stay ruled in brown ink.
  '#7a6a50': '#8a7458',
  // The town outside in the sun: warm stone far off, brick and slate nearer, the cat still on the ridge.
  '#2c2421': '#cdbca8', '#3e3128': '#d9c8b2', '#241e1c': '#bba692', '#342922': '#c6b09a',
  '#1c1819': '#a98f7a', '#2a221f': '#b39a84', '#151418': '#8c6c58', '#100f13': '#6a4e3e',
  '#0f0f12': '#6e7480', '#3a3a42': '#a4aab4', '#0b0b0d': '#9a5e48', '#060607': '#3a3030',
};


// The room's day details. `coin` and `pile` are the slide's own coin drawings.
function roomDay({ coin, pile, look }) {
  const GOLD = ['#e3b448', '#8a6418', '#a87c28', '#fff2b8'];
  const SILVER = ['#dcd4c0', '#8a8272', '#a39a86', '#ffffff'];
  // A Bank of England note of 1903: white paper, black copperplate, the sum written out.
  const note = (x, y, rot) => `<g transform="translate(${x} ${y}) rotate(${rot})">
      <rect x="2" y="3" width="96" height="58" fill="#000" opacity=".18" filter="url(#ro-shadow)"/>
      <rect width="96" height="58" fill="#f7f4ea" stroke="#d8d0bc" stroke-width=".8"/>
      <text x="48" y="12" text-anchor="middle" font-family="IM Fell English SC, serif" font-size="7" fill="#1e1a16">Bank of England</text>
      <text x="10" y="34" font-family="Caveat, cursive" font-size="12" fill="#1e1a16">Five Pounds</text>
      <path stroke="#1e1a16" stroke-width=".6" opacity=".6" d="M10 19 H86 M10 23 H70 M10 41 H80 M10 46 H60"/>
      <circle cx="80" cy="34" r="7" fill="none" stroke="#1e1a16" stroke-width=".6" opacity=".6"/>
    </g>`;
  // A heap of gold sovereigns: nothing but coins, tipped out in a mound. Each row of coins lies a
  // little higher and narrower than the one in front of it, drawn from the back row to the front, so
  // the nearer coins cover the ones behind. Coins tilt a little; a few have rolled off the edges.
  const heap = (cx, base, metal) => {
    const rows = 10;
    const height = 56;
    const width = 92;
    let out = '';
    for (let row = rows - 1; row >= 0; row--) {
      const t = row / rows;
      const y = base - t * height;
      const half = width * Math.sqrt(1 - t) * 0.95;
      const n = Math.max(1, Math.round((2 * half) / 15));
      for (let k = 0; k < n; k++) {
        const jitter = ((row * 13 + k * 7) % 11) - 5;
        const x = cx - half + (2 * half * (k + 0.5)) / n + jitter * 0.8;
        const r = 10 + ((row * 3 + k) % 3);
        const tilt = ((row * 5 + k * 11) % 21) - 10;
        out += `<g transform="rotate(${tilt} ${x.toFixed(1)} ${(y + 2).toFixed(1)})">${coin(x, y + ((k * 5) % 4), r, metal)}</g>`;
      }
    }
    return `<ellipse cx="${cx + 6}" cy="${base + 4}" rx="${width - 6}" ry="9" fill="#000" opacity=".22" filter="url(#ro-shadow)"/>
      ${out}`;
  };
  // A bundle of notes, squared up and held by a paper band, as the bank pays them out.
  const bundle = (x, y, rot) => `<g transform="translate(${x} ${y}) rotate(${rot})">
      <rect x="2" y="4" width="96" height="62" fill="#000" opacity=".2" filter="url(#ro-shadow)"/>
      ${[8, 6, 4, 2].map((d) => `<rect x="${d / 4}" y="${d}" width="96" height="58" fill="#efeadc" stroke="#d2c8b2" stroke-width=".6"/>`).join('')}
      ${note(0, 0, 0)}
      <rect x="38" y="-1" width="20" height="60" fill="#c8a86a"/><rect x="38" y="-1" width="20" height="60" fill="none" stroke="#9a7a42" stroke-width=".6"/>
      <text x="48" y="32" text-anchor="middle" font-family="IM Fell English SC, serif" font-size="7" fill="#3a2a18" transform="rotate(-90 48 30)">£100</text>
    </g>`;
  return {
    town: victorianTown(look),
    // A gilt mirror on the papered wall, catching the window.
    wall: `<g transform="translate(150 70)">
        <rect x="-6" y="-6" width="312" height="392" rx="8" fill="#000" opacity=".18" filter="url(#ro-shadow)"/>
        <rect width="300" height="380" rx="6" fill="#c39a3e"/><rect x="10" y="10" width="280" height="360" rx="4" fill="#a37c2c"/>
        <rect x="18" y="18" width="264" height="344" rx="3" fill="#c9d8e4"/>
        <path fill="#ffffff" opacity=".5" d="M40 340 L170 30 H210 L80 340Z"/><path fill="#ffffff" opacity=".3" d="M200 340 L270 150 H284 V190 L230 340Z"/>
        <path fill="none" stroke="#e8c46a" stroke-width="2" d="M14 14 H286 V366 H14Z"/>
        <circle cx="150" cy="-4" r="12" fill="#c39a3e"/><path fill="#c39a3e" d="M130 2 q20 -20 40 0z"/>
      </g>`,
    // Velvet curtains, red, drawn back with tasselled ties.
    curtains: `<path fill="#8e2a26" d="M858 26 h96 C930 120 920 220 940 300 C930 380 918 460 930 528 H860 C866 360 852 200 858 26Z"/>
      <path fill="#8e2a26" d="M1522 26 h-96 C1450 120 1460 220 1440 300 C1450 380 1462 460 1450 528 H1520 C1514 360 1528 200 1522 26Z"/>
      <path fill="none" stroke="#6a1c1a" stroke-width="4" d="M884 30 C886 160 892 300 880 524 M912 30 C908 160 916 300 904 524 M1496 30 C1494 160 1488 300 1500 524 M1468 30 C1472 160 1464 300 1476 524"/>
      <path fill="none" stroke="#b8443a" stroke-width="3" opacity=".6" d="M870 30 C872 200 868 360 872 524 M1510 30 C1508 200 1512 360 1508 524"/>
      <g fill="#c39a3e"><rect x="914" y="296" width="34" height="8" rx="3"/><path d="M930 304 l-6 22 h12z"/><rect x="1432" y="296" width="34" height="8" rx="3"/><path d="M1450 304 l-6 22 h12z"/></g>`,
    // Roses in a glass vase by the candlestick.
    flowers: `<g transform="translate(330 650)">
        <ellipse cx="0" cy="6" rx="34" ry="8" fill="#000" opacity=".25" filter="url(#ro-shadow)"/>
        <path fill="#cfe0e6" opacity=".85" d="M-18 4 C-24 -30 -14 -60 -10 -80 H10 C14 -60 24 -30 18 4Z"/>
        <path stroke="#4a7a3a" stroke-width="3" fill="none" d="M-4 -80 C-10 -110 -24 -130 -34 -150 M0 -80 V-160 M4 -80 C12 -110 26 -126 36 -146 M-2 -80 C-4 -120 -16 -140 -10 -176"/>
        <g fill="#4a7a3a"><ellipse cx="-20" cy="-118" rx="10" ry="5" transform="rotate(-30 -20 -118)"/><ellipse cx="18" cy="-114" rx="10" ry="5" transform="rotate(30 18 -114)"/><ellipse cx="6" cy="-140" rx="9" ry="4" transform="rotate(20 6 -140)"/></g>
        <g fill="#c8323a"><circle cx="-34" cy="-154" r="13"/><circle cx="0" cy="-166" r="14"/><circle cx="36" cy="-150" r="13"/><circle cx="-10" cy="-182" r="11"/></g>
        <g fill="none" stroke="#8a1c24" stroke-width="1.6"><path d="M-40 -156 q6 -8 12 0 q-6 6 -12 0z M-6 -168 q6 -8 12 0 q-6 6 -12 0z M30 -152 q6 -8 12 0 q-6 6 -12 0z M-15 -184 q5 -7 10 0 q-5 5 -10 0z"/></g>
      </g>`,
    // Plenty: bundles of notes and a few loose ones, a heap of gold in front of the music, two neat
    // columns of coins beside it, and a leather bag tipped over with more spilling out.
    money: `<g transform="translate(800 760) scale(1.32) translate(-800 -760)">
        ${bundle(556, 694, -7)}${bundle(566, 680, -4)}
        ${note(650, 706, 9)}${note(672, 724, -12)}
        ${heap(880, 726, GOLD)}
        <ellipse cx="996" cy="716" rx="22" ry="6" fill="#000" opacity=".25" filter="url(#ro-shadow)"/>
        ${pile(990, 714, 12, 7, GOLD)}${pile(1016, 722, 12, 4, SILVER)}
        ${coin(796, 742, 11, GOLD)}${coin(978, 744, 11, GOLD)}${coin(1024, 742, 8, SILVER)}
        <g transform="translate(1108 726)">
          <ellipse cx="4" cy="2" rx="48" ry="9" fill="#000" opacity=".25" filter="url(#ro-shadow)"/>
          <path fill="#7a4a28" d="M-12 -58 C-20 -50 -44 -36 -44 -12 C-44 2 -26 6 0 6 C26 6 44 2 44 -12 C44 -36 20 -50 12 -58Z"/>
          <path fill="#5e361c" d="M-44 -12 C-44 2 -26 6 0 6 C26 6 44 2 44 -12 C38 -4 22 0 0 0 C-22 0 -38 -4 -44 -12Z"/>
          <path fill="none" stroke="#9a6236" stroke-width="2" opacity=".7" d="M-30 -36 C-36 -26 -36 -14 -30 -6 M-14 -48 C-20 -34 -22 -18 -16 -4"/>
          <path fill="none" stroke="#5e361c" stroke-width="1.6" d="M18 -50 C24 -36 26 -20 22 -4 M4 -54 C8 -40 8 -22 6 -2"/>
          <!-- The gathered neck, the cord tied round it, and the mouth folded over. -->
          <path fill="#6a3e22" d="M-12 -58 C-8 -62 8 -62 12 -58 C16 -66 20 -74 14 -78 C6 -72 -6 -72 -14 -78 C-20 -74 -16 -66 -12 -58Z"/>
          <path fill="none" stroke="#4a2a16" stroke-width="1.2" d="M-8 -60 L-10 -74 M0 -61 V-73 M8 -60 L10 -74"/>
          <path fill="none" stroke="#c8a86a" stroke-width="3" stroke-linecap="round" d="M-13 -60 C-4 -55 4 -55 13 -60"/>
          <path fill="none" stroke="#c8a86a" stroke-width="2" stroke-linecap="round" d="M10 -58 C18 -50 22 -44 18 -36 M12 -58 C20 -56 28 -54 30 -46"/>
          <circle cx="11" cy="-58" r="3" fill="#b8944e"/>
          ${coin(-40, 10, 10, GOLD)}${coin(-22, 14, 10, GOLD)}${coin(32, 12, 9, SILVER)}${coin(-56, 16, 9, GOLD)}
        </g>
      </g>`,
  };
}

// The town outside the window by day: Victorian terraces in rows going back, steep slate roofs,
// chimney stacks with pots, rows of white sash windows, landmarks on the skyline, a light haze of
// coal smoke between the rows, and the slate roof and brick stack right outside, with the cat.
// Seeded, so it is drawn the same each time.
function victorianTown(look) {
  let n = 20261128;
  const rnd = () => { n = (n * 1103515245 + 12345) % 2147483648; return n / 2147483648; };
  const pick = (list) => list[Math.floor(rnd() * list.length)];
  const f = (v) => v.toFixed(1);

  const chimney = (cx, top, s, wall) => {
    const w = 10 * s;
    const h = 12 * s;
    const k = 2 + Math.floor(rnd() * 2);
    let pots = '';
    for (let i = 0; i < k; i++) {
      const px = cx - w / 2 + (w * (i + 0.5)) / k;
      pots += `<rect x="${f(px - 1.4 * s)}" y="${f(top - h - 6 * s)}" width="${f(2.8 * s)}" height="${f(5 * s)}" fill="${look.pots}"/>`;
    }
    return `<rect x="${f(cx - w / 2)}" y="${f(top - h)}" width="${f(w)}" height="${f(h + 6 * s)}" fill="${wall}"/>`
      + `<rect x="${f(cx - w / 2 - s)}" y="${f(top - h - 1.6 * s)}" width="${f(w + 2 * s)}" height="${f(2 * s)}" fill="${look.cap}"/>${pots}`;
  };

  const house = (x, w, base, h, s, { wall, roof, gable, windows, brick, flat }) => {
    const top = base - h;
    let out = `<rect x="${f(x)}" y="${f(top)}" width="${f(w + 0.5)}" height="${f(h + 60)}" fill="${wall}"/>`;
    if (brick) out += `<rect x="${f(x)}" y="${f(top)}" width="${f(w + 0.5)}" height="${f(h + 60)}" fill="url(#vt-brick)"/>`;
    if (windows) {
      const ww = 6 * s;
      const wh = 10 * s;
      const cols = Math.max(1, Math.floor((w - 6 * s) / (14 * s)));
      const rows = Math.max(1, Math.floor((h - 6 * s) / (19 * s)));
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const wx = x + (w * (c + 0.5)) / cols - ww / 2;
          const wy = top + 7 * s + r * 19 * s;
          out += `<rect x="${f(wx - s)}" y="${f(wy - 2.4 * s)}" width="${f(ww + 2 * s)}" height="${f(1.6 * s)}" fill="${look.lintel}"/>`
            + `<rect x="${f(wx)}" y="${f(wy)}" width="${f(ww)}" height="${f(wh)}" fill="${look.glass}" stroke="${look.frame}" stroke-width="${f(1.1 * s)}"/>`
            + `<path stroke="${look.frame}" stroke-width="${f(0.8 * s)}" d="M${f(wx)} ${f(wy + wh / 2)} h${f(ww)}"/>`;
          if (look.balcony && r === 0) out += `<path stroke="#3a3a3a" stroke-width="${f(0.7 * s)}" fill="none" d="M${f(wx - 2 * s)} ${f(wy + wh + 1.5 * s)} h${f(ww + 4 * s)} M${f(wx - 2 * s)} ${f(wy + wh - 2 * s)} h${f(ww + 4 * s)}"/>`;
        }
      }
    }
    // Steep slate roofs: a gable facing the street, or a roof pitched along it.
    const roofH = gable ? w * (0.45 + rnd() * 0.15) : (10 + rnd() * 7) * s;
    const ridge = top - roofH;
    const stacks = gable ? [x + w * (0.25 + rnd() * 0.5)] : [x + 6 * s, x + w - 6 * s].filter(() => rnd() < 0.8);
    out += stacks.map((cx) => chimney(cx, gable ? top - roofH * 0.55 : ridge + 2 * s, s, wall)).join('');
    if (gable) {
      out += `<path fill="${roof}" d="M${f(x - s)} ${f(top)} L${f(x + w / 2)} ${f(ridge)} L${f(x + w + s)} ${f(top)}Z"/>`
        + `<path fill="none" stroke="${look.frame}" stroke-width="${f(1.2 * s)}" opacity=".6" d="M${f(x - s)} ${f(top)} L${f(x + w / 2)} ${f(ridge)} L${f(x + w + s)} ${f(top)}"/>`;
    } else {
      out += `<path fill="${roof}" d="M${f(x - s)} ${f(top)} L${f(x + 4 * s)} ${f(ridge)} L${f(x + w - 4 * s)} ${f(ridge)} L${f(x + w + s)} ${f(top)}Z"/>`;
      if (!flat) out += `<path fill="none" stroke="#000" stroke-opacity=".12" stroke-width="${f(0.6 * s)}" d="M${f(x)} ${f(top - roofH / 3)} H${f(x + w)} M${f(x + 2 * s)} ${f(top - (2 * roofH) / 3)} H${f(x + w - 2 * s)}"/>`;
    }
    return out;
  };

  const row = (base, s, [hMin, hMax], [wMin, wMax], { walls, roofs, gables, windows, brick, flat }) => {
    let out = '';
    let x = 930;
    while (x < 1445) {
      const w = (wMin + rnd() * (wMax - wMin)) * s;
      const h = (hMin + rnd() * (hMax - hMin)) * s;
      out += house(x, w, base, h, s, { wall: pick(walls), roof: pick(roofs), gable: rnd() < gables, windows, brick, flat });
      x += w + (rnd() < 0.12 ? 5 * s : 0);
    }
    return out;
  };

  // Landmarks on the skyline, in the distance colour.
  const c = look.farDark;
  const LANDMARKS = {
    spire: (x, base, s) => `<rect x="${f(x - 9 * s)}" y="${f(base - 60 * s)}" width="${f(18 * s)}" height="${f(62 * s)}" fill="${c}"/>`
      + `<path fill="${c}" d="M${f(x - 10 * s)} ${f(base - 60 * s)} L${f(x)} ${f(base - 140 * s)} L${f(x + 10 * s)} ${f(base - 60 * s)}Z"/>`
      + `<path fill="${look.far}" d="M${f(x - 4 * s)} ${f(base - 50 * s)} h${f(3 * s)} v${f(-8 * s)} a${f(1.5 * s)} ${f(1.5 * s)} 0 0 1 ${f(-3 * s)} 0z M${f(x + 1 * s)} ${f(base - 50 * s)} h${f(3 * s)} v${f(-8 * s)} a${f(1.5 * s)} ${f(1.5 * s)} 0 0 0 ${f(-3 * s)} 0z"/>`
      + `<path stroke="${c}" stroke-width="${f(1.2 * s)}" d="M${f(x)} ${f(base - 140 * s)} v${f(-8 * s)} M${f(x - 3 * s)} ${f(base - 145 * s)} h${f(6 * s)}"/>`,
    clock: (x, base, s) => `<rect x="${f(x - 10 * s)}" y="${f(base - 110 * s)}" width="${f(20 * s)}" height="${f(112 * s)}" fill="${c}"/>`
      + `<rect x="${f(x - 12 * s)}" y="${f(base - 96 * s)}" width="${f(24 * s)}" height="${f(24 * s)}" fill="${c}"/>`
      + `<circle cx="${f(x)}" cy="${f(base - 84 * s)}" r="${f(8 * s)}" fill="#f4f0e6"/>`
      + `<path stroke="${c}" stroke-width="${f(1.2 * s)}" stroke-linecap="round" d="M${f(x)} ${f(base - 84 * s)} v${f(-6 * s)} M${f(x)} ${f(base - 84 * s)} l${f(4 * s)} ${f(2 * s)}"/>`
      + `<path fill="${c}" d="M${f(x - 12 * s)} ${f(base - 110 * s)} L${f(x)} ${f(base - 138 * s)} L${f(x + 12 * s)} ${f(base - 110 * s)}Z"/>`
      + `<path stroke="${c}" stroke-width="${f(1.2 * s)}" d="M${f(x)} ${f(base - 138 * s)} v${f(-8 * s)}"/>`,
    mill: (x, base, s) => `<path fill="${c}" d="M${f(x - 7 * s)} ${f(base)} L${f(x - 4.5 * s)} ${f(base - 130 * s)} H${f(x + 4.5 * s)} L${f(x + 7 * s)} ${f(base)}Z"/>`
      + `<rect x="${f(x - 6 * s)}" y="${f(base - 136 * s)}" width="${f(12 * s)}" height="${f(7 * s)}" fill="${c}"/>`
      + `<g fill="${look.haze}" opacity=".7"><ellipse cx="${f(x + 8 * s)}" cy="${f(base - 146 * s)}" rx="${f(10 * s)}" ry="${f(6 * s)}"/><ellipse cx="${f(x + 26 * s)}" cy="${f(base - 156 * s)}" rx="${f(16 * s)}" ry="${f(8 * s)}" opacity=".7"/><ellipse cx="${f(x + 52 * s)}" cy="${f(base - 162 * s)}" rx="${f(22 * s)}" ry="${f(9 * s)}" opacity=".45"/></g>`,
    gasholder: (x, base, s) => `<rect x="${f(x - 30 * s)}" y="${f(base - 34 * s)}" width="${f(60 * s)}" height="${f(36 * s)}" fill="${c}" opacity=".85"/>`
      + `<path fill="none" stroke="${c}" stroke-width="${f(1.4 * s)}" d="M${f(x - 34 * s)} ${f(base)} V${f(base - 56 * s)} M${f(x - 12 * s)} ${f(base)} V${f(base - 56 * s)} M${f(x + 12 * s)} ${f(base)} V${f(base - 56 * s)} M${f(x + 34 * s)} ${f(base)} V${f(base - 56 * s)} M${f(x - 34 * s)} ${f(base - 56 * s)} H${f(x + 34 * s)} M${f(x - 34 * s)} ${f(base - 28 * s)} H${f(x + 34 * s)}"/>`,
  };
  const landmarks = look.landmarks.map(([name, x]) => LANDMARKS[name](x, 276, 0.9)).join('');
  const haze = (y, h, o) => `<rect x="940" y="${y}" width="500" height="${h}" fill="url(#vt-haze)" opacity="${o}"/>`;
  const amount = look.hazeAmount ?? 0.4;

  return `<defs>
      <pattern id="vt-brick" width="10" height="5" patternUnits="userSpaceOnUse">
        <path fill="none" stroke="#ffffff" stroke-opacity=".22" stroke-width=".7" d="M0 .4 H10 M0 2.9 H10 M.4 0 V2.5 M5.4 2.5 V5"/>
      </pattern>
      <pattern id="vt-stack" width="14" height="7" patternUnits="userSpaceOnUse">
        <rect width="14" height="7" fill="${look.stack[0]}"/><path fill="none" stroke="${look.stack[1]}" stroke-width="1" d="M0 .5 H14 M0 4 H14 M.5 0 V3.5 M7.5 3.5 V7"/>
      </pattern>
      <pattern id="vt-slate" width="16" height="7" patternUnits="userSpaceOnUse" patternTransform="skewY(-4)">
        <rect width="16" height="7" fill="${look.slate[0]}"/><path fill="none" stroke="${look.slate[1]}" stroke-width="1.1" d="M0 6.5 H16 M8 0 V7"/>
        <rect x="1" y="1" width="6" height="3" fill="${look.slate[2]}" opacity=".35"/>
      </pattern>
      <linearGradient id="vt-haze" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${look.haze}" stop-opacity="0"/><stop offset=".6" stop-color="${look.haze}"/><stop offset="1" stop-color="${look.haze}" stop-opacity="0"/>
      </linearGradient>
    </defs>
    ${landmarks}
    ${row(276, 0.5, [26, 46], [34, 64], { walls: [look.far], roofs: [look.farDark], gables: look.gables, windows: false, flat: true })}
    ${haze(232, 64, amount)}
    ${row(348, 0.8, [48, 70], [80, 130], { walls: look.walls, roofs: look.roofs, gables: look.gables, windows: true })}
    ${haze(310, 52, amount * 0.6)}
    ${row(440, 1.15, [52, 78], [90, 150], { walls: look.walls, roofs: look.roofs, gables: look.gables, windows: true, brick: look.brick })}
    <path fill="url(#vt-stack)" d="M1300 446 V214 h52 v240Z"/>
    <rect x="1295" y="206" width="62" height="9" fill="${look.cap}"/>
    <g fill="${look.pots}"><path d="M1305 206 v-20 h10 v20z M1321 206 v-28 h11 v28z M1338 206 v-18 h10 v18z"/></g>
    <g fill="${look.cap}"><rect x="1303" y="184" width="14" height="3"/><rect x="1319" y="176" width="15" height="3"/><rect x="1336" y="186" width="14" height="3"/></g>
    <path fill="url(#vt-slate)" d="M940 490 V458 L1190 434 L1440 452 V490Z"/>
    <path fill="none" stroke="${look.slate[1]}" stroke-width="3" d="M940 458 L1190 434 L1440 452"/>
    <path fill="#3a3030" transform="translate(64 7)" d="M1146 430 c-2 -8 0 -16 4 -18 l-1 -6 l3 3 h4 l3 -3 l-1 6 c4 2 6 10 4 18z"/>
    <path fill="none" stroke="#3a3030" stroke-width="2.4" stroke-linecap="round" transform="translate(64 7)" d="M1162 428 q12 2 10 -8 q-1 -4 2 -6"/>`;
}

// Three Victorian towns to choose from.
export const ROOM_TOWNS = {
  // London: yellow stock brick with some red, grey slate, a church spire and a clock tower.
  london: {
    walls: ['#d9c48e', '#ccb378', '#e3d09e', '#c7ad74', '#b8644a'], roofs: ['#6c7482', '#5f6775', '#77808e'],
    far: '#b4bfcc', farDark: '#9aa6b6', haze: '#cdd4dc', glass: '#9fb9d2', frame: '#f6f2ea', lintel: '#ece4d0',
    pots: '#b5653e', cap: '#e6dcc4', stack: ['#c9b07a', '#ece0c0'], slate: ['#5f6775', '#46505c', '#7a8290'],
    brick: true, gables: 0.25, landmarks: [['spire', 1012], ['clock', 1250]],
  },
  // A mill town: red brick, dark slate, a mill chimney, a gasholder and a spire, more smoke.
  mill: {
    walls: ['#a85440', '#9a4a38', '#b4604a', '#8e4434', '#a0503c'], roofs: ['#4e5664', '#58606e', '#465060'],
    far: '#a6adb8', farDark: '#8a929e', haze: '#c2c4ca', glass: '#a4bcd2', frame: '#f2ece0', lintel: '#d8ccb4',
    pots: '#a85a38', cap: '#d8d0c0', stack: ['#9a5a44', '#c8a08a'], slate: ['#4e5664', '#3a414c', '#6a7280'],
    brick: true, gables: 0.2, hazeAmount: 0.55, landmarks: [['spire', 1000], ['mill', 1118], ['gasholder', 1395]],
  },
  // A spa or seaside town: cream stucco terraces with iron balconies, pale slate, a spire and a clock.
  spa: {
    walls: ['#efe8d8', '#e6dcc6', '#f4eee2', '#dcd2bc', '#e9e0ca'], roofs: ['#707a88', '#7c8694', '#68727f'],
    far: '#bcc8d6', farDark: '#a4b2c2', haze: '#d8e0e8', glass: '#96b4d0', frame: '#ffffff', lintel: '#d6ccb6',
    pots: '#b8704a', cap: '#f2ead8', stack: ['#e6dcc6', '#c8bca2'], slate: ['#6e7886', '#545e6a', '#8a94a2'],
    balcony: true, gables: 0.12, hazeAmount: 0.25, landmarks: [['clock', 1040], ['spire', 1290]],
  },
};
export const ROOM_TOWN = 'spa';
