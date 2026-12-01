// Morning 2's cutscene, slide 2 [R20.10, design 21].

// The letter to Ada on the desk at dawn, finished, on the blotter: "Dearest Ada," at its top in the
// operator's hand, the rest of the page written close, signed. The dip pen laid down beside it, the
// cut-glass inkwell with its lid open, and an envelope addressed to Ada, stamped, to be walked to the post.
// The tape from mile nine lies coiled beside the letter, its loose end run out towards it: the last two of
// the pieces found on the causeway, the wet one at the end. Vane's stub of pencil lies by it. Pale dawn
// light falls through the window's four panes across the desk.
import { tapeMarks } from '../../core/morse.js';
import { tapeCurve, TAPE_SLIDE_PIECES } from './tape.js';

export const dawnLetterScene = () => {
  const p = 'dl'; // its own ids: the story player gives every slide the same prefix
  let s = 29;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const f = (v) => v.toFixed(1);
  // Handwriting at a distance, from a seed so it looks the same every time: joined letters, arches,
  // little loops, now and then a tall loop or one below the line, a dotted i or a crossed t, words apart.
  // It leans forward: each row is slanted about its own line. k scales it (the envelope's is smaller).
  const SLANT = 0.21;
  const scrawl = (x, y, width, k = 1) => {
    let d = `M${x} ${y}`;
    const marks = [];
    let cx = x;
    while (cx < x + width) {
      const n = 2 + Math.floor(rnd() * 6);
      for (let i = 0; i < n && cx < x + width; i++) {
        const w = (6 + rnd() * 4) * k;
        const h = (7 + rnd() * 3) * k;
        const r = rnd();
        if (r < 0.42) d += ` c${f(w * 0.15)} ${f(-h)} ${f(w * 0.85)} ${f(-h)} ${f(w)} 0`;
        else if (r < 0.62) d += ` c${f(w)} ${f(-h * 0.5)} ${f(w * 0.6)} ${f(-h * 1.1)} ${f(w * 0.15)} ${f(-h * 0.8)} c${f(-w * 0.35)} ${f(h * 0.3)} ${f(-w * 0.1)} ${f(h * 0.8)} ${f(w * 0.75)} ${f(h * 0.8)}`;
        else if (r < 0.78) {
          const H = (17 + rnd() * 6) * k;
          d += ` c${f(w)} ${f(-H * 0.5)} ${f(w * 0.7)} ${f(-H)} ${f(w * 0.25)} ${f(-H)} c${f(-w * 0.35)} 0 ${f(-w * 0.25)} ${f(H * 0.6)} ${f(w * 0.6)} ${f(H)}`;
          if (rnd() < 0.35) marks.push(`M${f(cx + w * 0.1)} ${f(y - H * 0.62)} h${f(w * 1.1)}`); // a crossed t
        } else if (r < 0.9) {
          const D = (13 + rnd() * 4) * k;
          d += ` c${f(w * 0.15)} ${f(-h)} ${f(w * 0.85)} ${f(-h)} ${f(w)} 0 c0 ${f(D * 0.6)} ${f(-w * 0.1)} ${f(D)} ${f(-w * 0.3)} ${f(D)} c${f(-w * 0.3)} 0 ${f(-w * 0.1)} ${f(-D * 0.7)} ${f(w * 0.7)} ${f(-D)}`;
        } else {
          d += ` q${f(w * 0.3)} ${f(-h * 0.9)} ${f(w * 0.6)} 0`;
          marks.push(`M${f(cx + w * 0.42)} ${f(y - h - 5 * k)} l.8 -.8`); // a dotted i
        }
        cx += r < 0.62 && r >= 0.42 ? w * 0.9 : r < 0.78 && r >= 0.62 ? w * 0.85 : r >= 0.78 && r < 0.9 ? w * 1.4 : r >= 0.9 ? w * 0.6 : w;
      }
      const gap = (9 + rnd() * 6) * k;
      d += ` m${f(gap)} 0`;
      cx += gap;
    }
    // Slanted about its own line: x' = x - SLANT * (y' - y).
    return `<g transform="matrix(1 0 ${-SLANT} 1 ${f(SLANT * y)} 0)"><path d="${d}"/>${marks.length ? `<path stroke-width="1.8" d="${marks.join(' ')}"/>` : ''}</g>`;
  };
  const rows = Array.from({ length: 11 }, (_, i) => scrawl(i ? 622 : 686, 262 + i * 42, i === 10 ? 200 : 372 - rnd() * 34)).join('');
  // The desk: oak boards running along it, each its own tone, with its own seed, so the grain stays put
  // whatever else draws from rnd. The grain lines bend round a knot or two.
  let ds = 71;
  const drnd = () => (ds = (ds * 16807) % 2147483647) / 2147483647;
  const BOARDS = [[-20, 196], [196, 418], [418, 662], [662, 920]];
  const KNOTS = [[186, 566, 30], [1430, 772, 24], [1500, 300, 18]];
  const bend = (x, y) => KNOTS.reduce((o, [kx, ky, r]) => {
    const d = y - ky;
    if (Math.abs(d) > r * 4) return o;
    return o + Math.sign(d || 1) * r * 1.3 * Math.exp(-(((x - kx) / (r * 2.6)) ** 2)) * Math.exp(-((d / (r * 3)) ** 2));
  }, 0);
  const grain = BOARDS.flatMap(([y0, y1]) => {
    const lines = [];
    for (let y = y0 + 6 + drnd() * 8; y < y1 - 4; y += 7 + drnd() * 16) {
      const a = 2 + drnd() * 5;
      const w = 0.002 + drnd() * 0.004;
      const ph = drnd() * 6;
      const pts = [];
      for (let x = -20; x <= 1620; x += 20) {
        const yy = y + a * Math.sin(x * w + ph) + bend(x, y);
        pts.push(`${f(x)} ${f(Math.min(y1 - 2, Math.max(y0 + 2, yy)))}`);
      }
      lines.push({ d: `M${pts.join(' L')}`, o: (0.12 + drnd() * 0.3).toFixed(2), w: (0.8 + drnd() * 1.6).toFixed(1) });
    }
    return lines;
  });
  const knots = KNOTS.map(([kx, ky, r]) => `<g transform="translate(${kx} ${ky})">
        <ellipse rx="${r * 1.7}" ry="${r * 0.55}" fill="#1e1208" opacity=".25"/>
        <ellipse rx="${r * 1.1}" ry="${r * 0.36}" fill="none" stroke="#1a0f06" stroke-width="1.4" opacity=".5"/>
        <ellipse rx="${r * 0.6}" ry="${r * 0.22}" fill="#170d05" opacity=".7"/></g>`).join('');
  const TINT = ['#6a4426', '#000', '#7a5230', '#000'];
  const TINT_O = [0.1, 0.12, 0.06, 0.18];

  // The coiled tape, lying flat: its edge wound round and round, a little hole in the middle.
  const C = [372, 248];
  const spiral = [];
  for (let t = 0; t <= 1; t += 1 / 600) {
    const a = t * Math.PI * 12;
    const r = 24 + t * 54;
    spiral.push(`${f(C[0] + r * Math.cos(a))} ${f(C[1] + r * Math.sin(a))}`);
  }
  const coil = `M${spiral.join(' L')}`;
  // Its loose end, face up, running out towards the letter: the end of the second piece (P I), a torn
  // join, then the last piece (A N I S T), wet, its ink run.
  const end = tapeCurve([[C[0] + 78, C[1]], [C[0] + 98, C[1] + 92], [C[0] + 120, C[1] + 170], [C[0] + 196, C[1] + 206]]);
  const HW = 11;
  const along = (a, b, o) => {
    const out = [];
    for (let t = a; t < b; t += 5) out.push(end.point(t));
    out.push(end.point(b));
    return out.map((q) => [q.x + q.nx * o, q.y + q.ny * o]);
  };
  const poly = (pts) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${f(x)} ${f(y)}`).join(' ');
  const torn = (t) => Array.from({ length: 7 }, (_, i) => {
    const q = end.point(t + (i % 2 ? 2 : -1.5));
    const o = HW - (2 * HW * i) / 6;
    return [q.x + q.nx * o, q.y + q.ny * o];
  });
  const JOIN = 78;
  const pieceA = poly([...along(0, JOIN, HW), ...torn(JOIN), ...along(0, JOIN, -HW).reverse()]) + 'Z';
  const pieceB = poly([...torn(JOIN - 3).reverse(), ...along(JOIN - 3, end.length, HW).reverse().reverse(), ...along(JOIN - 3, end.length, -HW).reverse()]) + 'Z';
  const U = 3.6;
  const marks = (code, s0) => tapeMarks(code).marks.map(({ at, len }) => {
    const a = s0 + at * U + 1.6;
    return poly(along(a, Math.max(a + 0.01, s0 + (at + len) * U - 2), 0));
  }).join(' ');
  const pi = TAPE_SLIDE_PIECES[2].split('/').at(-1).trim(); // .--. ..
  const inkA = marks(pi, JOIN - 6 - tapeMarks(pi).length * U);
  const inkB = marks(TAPE_SLIDE_PIECES[3], JOIN + 8);

  // Dawn through the window's four panes, falling across the desk, the window's cross between them.
  const O = [-60, -80];
  const u = [860, 170];
  const v = [380, 820];
  const at2 = (a, b) => [O[0] + a * u[0] + b * v[0], O[1] + a * u[1] + b * v[1]];
  const pane = (a0, a1, b0, b1) => poly([at2(a0, b0), at2(a1, b0), at2(a1, b1), at2(a0, b1)]) + 'Z';
  const panes = [[0, 0.47], [0.53, 1]].flatMap(([a0, a1]) => [[0, 0.47], [0.53, 1]].map(([b0, b1]) => pane(a0, a1, b0, b1))).join(' ');

  return `
  <svg class="slide" data-scene="dawnLetter" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" style="--focus: 760px 360px; --zoom: 1.07">
    <defs>
      <linearGradient id="${p}-desk" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#4a321c"/><stop offset=".6" stop-color="#36230f"/><stop offset="1" stop-color="#22160a"/>
      </linearGradient>
      <linearGradient id="${p}-board" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#d8b080" stop-opacity=".07"/><stop offset=".3" stop-color="#d8b080" stop-opacity="0"/><stop offset=".8" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".22"/>
      </linearGradient>
      <!-- Long streaks of grain: noise stretched along the boards, dark brown where it is high. -->
      <filter id="${p}-grain" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency=".0028 .085" numOctaves="3" seed="5"/>
        <feColorMatrix values="0 0 0 0 .09  0 0 0 0 .05  0 0 0 0 .02  1.9 0 0 0 -.7"/>
      </filter>
      <!-- The blotter's felt: a fine speckle. -->
      <filter id="${p}-felt" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="3"/>
        <feColorMatrix values="0 0 0 0 .6  0 0 0 0 .7  0 0 0 0 .55  0 0 0 -1.2 .7"/>
      </filter>
      <linearGradient id="${p}-dawn" x1="0" y1="0" x2="1" y2=".6">
        <stop offset="0" stop-color="#f4dcae" stop-opacity=".4"/><stop offset=".6" stop-color="#e8c890" stop-opacity=".12"/><stop offset="1" stop-color="#e8c890" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="${p}-sheet" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#f4ecd6"/><stop offset="1" stop-color="#d9ccaa"/>
      </linearGradient>
      <linearGradient id="${p}-blotter" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#2e3a2c"/><stop offset="1" stop-color="#1a231a"/>
      </linearGradient>
      <linearGradient id="${p}-env" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#efe6cc"/><stop offset="1" stop-color="#d8cba8"/>
      </linearGradient>
      <linearGradient id="${p}-holder" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#4a3a30"/><stop offset=".35" stop-color="#1a1410"/><stop offset="1" stop-color="#0c0907"/>
      </linearGradient>
      <linearGradient id="${p}-brass" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#e6c278"/><stop offset=".5" stop-color="#b8944a"/><stop offset="1" stop-color="#7a5e28"/>
      </linearGradient>
      <linearGradient id="${p}-steel" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#d8dade"/><stop offset=".5" stop-color="#9a9ca2"/><stop offset="1" stop-color="#5e6066"/>
      </linearGradient>
      <linearGradient id="${p}-glass" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#c8d6d0" stop-opacity=".75"/><stop offset=".5" stop-color="#7f938c" stop-opacity=".55"/><stop offset="1" stop-color="#3e4c48" stop-opacity=".7"/>
      </linearGradient>
      <radialGradient id="${p}-dark" cx="760" cy="420" r="980" gradientUnits="userSpaceOnUse">
        <stop offset=".45" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".7"/>
      </radialGradient>
      <filter id="${p}-shadow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="9"/></filter>
      <filter id="${p}-light" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="16"/></filter>
      <filter id="${p}-run" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.4"/></filter>
      <filter id="${p}-wet" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation=".5"/></filter>
    </defs>
    <g class="camera">
      <!-- The desk: oak boards, their grain and knots, the seams between them, an old cup ring. -->
      <rect width="1600" height="900" fill="url(#${p}-desk)"/>
      ${BOARDS.map(([y0, y1], i) => `<rect x="${-600 * i}" y="${y0}" width="1600" height="${y1 - y0}" transform="translate(${600 * i} 0)" filter="url(#${p}-grain)"/>
      <rect y="${y0}" width="1600" height="${y1 - y0}" fill="${TINT[i]}" opacity="${TINT_O[i]}"/>
      <rect y="${y0}" width="1600" height="${y1 - y0}" fill="url(#${p}-board)"/>`).join('')}
      <g fill="none" stroke="#1a0f06" stroke-linecap="round">${grain.map((g) => `<path stroke-width="${g.w}" opacity="${g.o}" d="${g.d}"/>`).join('')}</g>
      ${knots}
      <g fill="none">${BOARDS.slice(1).map(([y]) => `<path stroke="#0e0703" stroke-width="3.5" d="M0 ${y} H1600"/><path stroke="#8a643e" stroke-width="1" opacity=".28" d="M0 ${y + 2.6} H1600"/>`).join('')}</g>
      <path fill="none" stroke="#c8a070" stroke-width="1" opacity=".07" d="M280 700 l120 -14 M1240 470 l90 16 M1300 860 l140 -6 M90 300 l70 6"/>
      <ellipse cx="230" cy="772" rx="52" ry="50" fill="none" stroke="#140a03" stroke-width="3" stroke-dasharray="120 14 60 22" opacity=".26"/>
      <!-- The blotter, green, with leather corners. -->
      <g transform="rotate(-1.5 830 480)">
        <rect x="486" y="78" width="700" height="880" fill="#000" opacity=".3" filter="url(#${p}-shadow)"/>
        <rect x="476" y="70" width="700" height="880" fill="url(#${p}-blotter)"/>
        <rect x="476" y="70" width="700" height="880" filter="url(#${p}-felt)" opacity=".1"/>
        <rect x="477" y="71" width="698" height="878" fill="none" stroke="#7c8c74" stroke-width="1.5" opacity=".25"/>
        <g fill="#000" opacity=".12"><ellipse cx="560" cy="180" rx="22" ry="6"/><ellipse cx="1120" cy="420" rx="14" ry="5"/><path d="M1100 700 c20 -6 40 4 60 -2" stroke="#000" stroke-width="3" fill="none"/></g>
        <g fill="#5a3a22" stroke="#7a5638" stroke-width="1.5" stroke-dasharray="3 3">
          <path d="M476 70 h110 L476 180Z"/><path d="M1176 70 h-110 L1176 180Z"/>
        </g>
      </g>
      <!-- The coiled tape from mile nine, its loose end run out towards the letter; his stub of pencil. -->
      <circle cx="${C[0] + 6}" cy="${C[1] + 10}" r="84" fill="#000" opacity=".3" filter="url(#${p}-shadow)"/>
      <path fill="none" stroke="#e8dfc6" stroke-width="9.6" d="${coil}"/>
      <path fill="none" stroke="#a89c7c" stroke-width="1.1" opacity=".8" d="${coil}" transform="translate(${f(C[0] * (1 - 1.06))} ${f(C[1] * (1 - 1.06))}) scale(1.06)"/>
      <circle cx="${C[0]}" cy="${C[1]}" r="19" fill="#2a1a0c"/>
      <path fill="none" stroke="#000" stroke-width="22" opacity=".25" filter="url(#${p}-shadow)" transform="translate(4 8)" d="${poly(along(0, end.length, 0))}"/>
      <path fill="#e8dfc6" d="${pieceA}"/>
      <path fill="none" stroke="#20243a" stroke-width="3.6" stroke-linecap="round" d="${inkA}"/>
      <path fill="#cbbd98" d="${pieceB}"/>
      <path fill="none" stroke="#20243a" stroke-width="6" stroke-linecap="round" opacity=".15" filter="url(#${p}-run)" d="${inkB}"/>
      <path fill="none" stroke="#20243a" stroke-width="3.8" stroke-linecap="round" opacity=".85" filter="url(#${p}-wet)" d="${inkB}"/>
      <g transform="rotate(-14 300 420)">
        <rect x="246" y="432" width="104" height="14" fill="#000" opacity=".3" filter="url(#${p}-shadow)"/>
        <rect x="240" y="418" width="96" height="14" rx="2" fill="#7a2a20"/>
        <rect x="240" y="418" width="96" height="4" fill="#a8443a"/>
        <path fill="#d4a46c" d="M336 418 L360 425 L336 432Z"/>
        <path fill="#2e2e30" d="M352 422.6 L362 425 L352 427.4Z"/>
      </g>
      <!-- The letter, finished and signed. -->
      <g transform="rotate(-3 820 500)">
        <rect x="586" y="146" width="500" height="690" fill="#000" opacity=".35" filter="url(#${p}-shadow)"/>
        <rect x="576" y="134" width="500" height="690" fill="url(#${p}-sheet)"/>
        <text x="620" y="208" font-family="Caveat, cursive" font-size="50" fill="#23283a">Dearest Ada,</text>
        <g fill="none" stroke="#23283a" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" opacity=".85">${rows}
          ${scrawl(830, 742, 110)}
        </g>
        <path fill="none" stroke="#23283a" stroke-width="2.6" stroke-linecap="round" d="M868 792 c6 -30 20 -34 22 -14 c2 16 -14 22 -10 6 c4 -16 22 -18 26 -4 c3 10 10 8 16 -4 c6 -12 14 -10 18 0 c4 8 14 8 26 -2 M872 806 c40 -6 90 -8 140 -14"/>
      </g>
      <!-- The inkwell: square cut glass seen from above, a brass collar, the ink; its lid open beside it. -->
      <g>
        <rect x="1206" y="146" width="150" height="150" rx="18" fill="#000" opacity=".4" filter="url(#${p}-shadow)"/>
        <rect x="1190" y="130" width="150" height="150" rx="18" fill="url(#${p}-glass)"/>
        <rect x="1212" y="152" width="106" height="106" rx="10" fill="#b8c8c0" opacity=".35"/>
        <path fill="#fff" opacity=".35" d="M1196 140 L1222 156 L1222 250 L1196 266Z"/>
        <path fill="#000" opacity=".2" d="M1334 140 L1308 156 L1308 250 L1334 266Z"/>
        <circle cx="1265" cy="205" r="38" fill="url(#${p}-brass)"/>
        <circle cx="1265" cy="205" r="29" fill="#5e4820"/>
        <circle cx="1265" cy="205" r="26" fill="#07070c"/>
        <ellipse cx="1256" cy="196" rx="9" ry="5" fill="#e8eef0" opacity=".45" transform="rotate(-30 1256 196)"/>
        <rect x="1300" y="180" width="18" height="12" rx="2" fill="url(#${p}-brass)"/>
        <circle cx="1356" cy="174" r="34" fill="#000" opacity=".3" filter="url(#${p}-shadow)"/>
        <circle cx="1350" cy="168" r="34" fill="url(#${p}-brass)"/>
        <circle cx="1350" cy="168" r="25" fill="none" stroke="#7a5e28" stroke-width="2"/>
        <circle cx="1350" cy="168" r="10" fill="#c8a45a" stroke="#7a5e28" stroke-width="1.5"/>
      </g>
      <!-- The envelope, addressed to Ada, stamped, to be walked to the post. -->
      <g transform="rotate(7 1270 700)">
        <rect x="1110" y="618" width="340" height="200" fill="#000" opacity=".35" filter="url(#${p}-shadow)"/>
        <rect x="1100" y="606" width="340" height="200" fill="url(#${p}-env)"/>
        <rect x="1376" y="618" width="50" height="58" fill="#efe6cc"/>
        <rect x="1382" y="624" width="38" height="46" fill="#a8382a"/>
        <ellipse cx="1401" cy="645" rx="13" ry="16" fill="#c45a4a"/>
        <path fill="#efe6cc" opacity=".9" d="M1396 656 C1394 650 1394 642 1397 637 C1400 632 1406 632 1408 637 C1409 640 1408 642 1410 645 L1407 646 C1408 650 1406 653 1403 654 L1404 658Z"/>
        <rect x="1376" y="618" width="50" height="58" fill="none" stroke="#e2d6b6" stroke-width="5" stroke-dasharray=".1 5.6" stroke-linecap="round"/>
        <text x="1150" y="716" font-family="Caveat, cursive" font-size="40" fill="#23283a">Miss Ada</text>
        <g fill="none" stroke="#23283a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${scrawl(1180, 756, 170, 0.85)}${scrawl(1200, 788, 140, 0.85)}</g>
      </g>
      <!-- The pen, laid down by the signature: its steel nib wet, the brass ferrule, the black holder. -->
      <g transform="translate(1012 764) rotate(-38)">
        <g opacity=".35" filter="url(#${p}-shadow)" transform="translate(6 14)"><rect x="40" y="-6" width="330" height="12" rx="6"/></g>
        <path fill="url(#${p}-holder)" d="M64 -6.5 L360 -4.6 C368 -4.6 370 4.6 360 4.6 L64 6.5Z"/>
        <path fill="none" stroke="#7a6a5c" stroke-width="1.2" opacity=".6" d="M70 -4 L356 -3"/>
        <rect x="40" y="-7" width="26" height="14" rx="2" fill="url(#${p}-brass)"/>
        <path fill="none" stroke="#6a5020" stroke-width="1" d="M48 -7 v14 M58 -7 v14"/>
        <path fill="url(#${p}-steel)" d="M0 0 L42 -6.4 L42 6.4Z"/>
        <path fill="none" stroke="#3a3c40" stroke-width="1" d="M2 0 L28 0"/>
        <circle cx="29" cy="0" r="1.7" fill="#3a3c40"/>
        <path fill="#1a1c2c" d="M0 0 L9 -1.4 L9 1.4Z"/>
      </g>
      <!-- Dawn through the window on the left: its four panes of light across the desk. -->
      <path fill="url(#${p}-dawn)" d="M-40 -40 H900 L560 940 H-40Z"/>
      <path fill="#f6e2b8" opacity=".14" filter="url(#${p}-light)" style="mix-blend-mode: screen" d="${panes}"/>
      <rect width="1600" height="900" fill="url(#${p}-dark)"/>
    </g>
  </svg>`;
};
