// Morning 2's cutscene, slide 1 [R20.10, design 21].

// The paper tape in the operator's gloved hand, close, pinched between thumb and finger; behind it, out of
// focus, the causeway at mile nine in the fog. The tape runs out of the hand across the picture in a
// loose curve: the end of "WHO" in Vane's pencil, torn off, then the three pieces the wind took, fitted
// back on end to end, their torn edges overlapping (the last one wet, its ink run): its last answer,
// ROOMS PIANIST, only in dots and dashes, dead even. The tape's end twists over in the wind, and the
// earlier tape hangs down from the hand.
import { encodeText, tapeMarks } from '../../core/morse.js';

// The main tape's last question, and the three pieces found on the causeway (story/arc.js, Morning 2).
export const TAPE_SLIDE_PIECES = [encodeText('WHO'), '.-. --- ---', '-- ... / .--. ..', '.- -. .. ... -'];

// Points along a cubic Bézier, measured by length, for laying things along a curve.
export const tapeCurve = (P, n = 240) => {
  const at = (t) => {
    const u = 1 - t;
    return [0, 1].map((k) => u * u * u * P[0][k] + 3 * u * u * t * P[1][k] + 3 * u * t * t * P[2][k] + t * t * t * P[3][k]);
  };
  const pts = Array.from({ length: n + 1 }, (_, i) => at(i / n));
  const len = [0];
  for (let i = 1; i <= n; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  // The point s pixels along, and the unit normal there (pointing up and left of the way it runs).
  const point = (s) => {
    let i = 1;
    while (i < n && len[i] < s) i++;
    const f = Math.min(1, Math.max(0, (s - len[i - 1]) / (len[i] - len[i - 1] || 1)));
    const [ax, ay] = pts[i - 1];
    const [bx, by] = pts[i];
    const d = Math.hypot(bx - ax, by - ay) || 1;
    return { x: ax + (bx - ax) * f, y: ay + (by - ay) * f, nx: (by - ay) / d, ny: -(bx - ax) / d, angle: Math.atan2(by - ay, bx - ax) };
  };
  return { point, length: len[n] };
};

// The operator's gloved hand, close to the eye, so only the thumb and first finger come into the picture,
// from outside it on the left. Drawn in the tape's own frame at the pinch (x along the tape, y down across
// it, the tape y -19 to 19 there): the thumb in front of the tape, its tip pressing it, the first finger
// behind it, its tip showing over the tape's edge, and the web of the hand between them at the edge.
const TAPE_HAND = {
  web: 'M-380 -170 C-300 -110 -246 -56 -206 -12 C-246 22 -306 54 -380 66Z',
  // The first finger: knuckle, a bend at the middle joint, another at the last, its tip over the tape's edge.
  index: 'M-360 -236 C-290 -218 -224 -198 -172 -172 C-152 -162 -136 -158 -120 -150 C-80 -128 -42 -102 -16 -80 C-2 -68 16 -60 30 -48 C50 -30 56 -8 44 8 C34 20 14 22 0 14 C-30 -4 -60 -30 -90 -54 C-110 -70 -130 -76 -150 -86 C-200 -110 -280 -146 -360 -166Z',
  indexCreases: 'M-142 -160 C-136 -150 -134 -140 -136 -128 M-128 -154 C-122 -144 -120 -134 -122 -122 M-16 -80 C-10 -70 -8 -60 -10 -50',
  indexSeam: 'M-350 -220 C-260 -194 -190 -164 -132 -140 C-84 -118 -44 -90 -14 -66',
  // Where the tape's own shadow falls across the finger behind it.
  indexShade: 'M-120 -46 L90 -46 L90 -14 L-120 -14Z',
  // The thumb: wide at its root, narrower at its joint, then the pad of its tip pressing the tape.
  thumb: 'M-360 176 C-290 134 -216 98 -152 76 C-122 66 -106 64 -90 58 C-60 48 -30 40 -10 34 C20 26 42 16 44 -2 C46 -22 28 -34 8 -34 C-30 -34 -70 -24 -100 -14 C-120 -8 -140 -10 -170 0 C-230 20 -290 40 -360 50Z',
  thumbLight: 'M-340 56 C-270 34 -200 10 -164 -2 C-136 -10 -116 -12 -98 -18 C-62 -28 -24 -34 10 -32',
  thumbJoint: 'M-104 -12 C-96 10 -94 36 -98 58',
  thumbSeam: 'M-350 118 C-250 78 -160 44 -100 24 C-60 12 -30 4 -12 0',
};

export const tapeScene = () => {
  const p = 'tp'; // its own ids: the story player gives every slide the same prefix
  const U = 7; // one Morse unit on the tape, in the picture's pixels
  const W = 17; // half the tape's width at the hand; it narrows away from the eye (wide)
  let seed = 53;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const f = (v) => v.toFixed(1);
  // The tape's line, from the pinch in the hand out to its end, sagging a little and lifting in the wind.
  const tape = tapeCurve([[200, 652], [580, 524], [1030, 566], [1520, 376]]);
  const wide = (s) => W * (1.1 - 0.32 * Math.min(1, Math.max(0, s) / tape.length));
  // A point o half-widths across the tape (o = 1 its top edge, -1 its bottom), or o pixels when px.
  const at = (s, o = 0, px = false) => { const q = tape.point(s); const k = px ? o : o * wide(s); return [q.x + q.nx * k, q.y + q.ny * k]; };
  const line = (a, b, o = 0, step = 6) => {
    const out = [];
    for (let s = a; s < b; s += step) out.push(at(s, o));
    out.push(at(b, o));
    return out;
  };
  const d = (pts) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${f(x)} ${f(y)}`).join(' ');
  // A torn edge across the tape at s, from its top edge to its bottom.
  const tear = (s, down = true) => {
    const out = [];
    for (let k = 0; k <= 8; k++) {
      out.push(at(s + (k % 2 ? 2.5 : -2) + (rnd() - 0.5) * 4, 1 - k / 4));
    }
    return down ? out : out.reverse();
  };
  // One piece of tape from a to b; a torn end where torn.
  const piece = (a, b, { tornA = true, tornB = true } = {}) => [
    ...(tornA ? tear(a, false).slice(0, 1) : [at(a, -1)]),
    ...line(a, b, 1),
    ...(tornB ? tear(b) : [at(b, 1), at(b, -1)]),
    ...line(a, b, -1).reverse(),
    ...(tornA ? tear(a, false) : []),
  ];
  // The ink: each mark a short stroke laid along the tape, so it follows its curve.
  // pencil: the letters he wrote on the paper under each group, the marks then sitting higher up.
  const ink = (code, s0, pencil = '') => {
    const { marks, letters, length } = tapeMarks(code);
    const lift = pencil ? 0.32 : 0;
    const strokes = marks.map(({ at: m, len }) => {
      const a = s0 + m * U + 3.5;
      const b = Math.max(a + 0.01, s0 + (m + len) * U - 4.5);
      return d(line(a, b, lift, 4));
    }).join(' ');
    const written = [...pencil].map((ch, k) => {
      const mid = s0 + (letters[k].at + letters[k].len / 2) * U - 0.5;
      const [x, y] = at(mid, -0.5);
      const deg = (tape.point(mid).angle * 180) / Math.PI;
      return `<text x="${f(x)}" y="${f(y)}" transform="rotate(${f(deg)} ${f(x)} ${f(y)})">${ch}</text>`;
    }).join('');
    return { strokes, written, end: s0 + length * U };
  };
  // Lay the pieces end to end: the main tape torn after WHO, then the three found on the causeway.
  const LEAD = 22; // tape before the first mark of a piece
  const parts = [];
  let s = 0;
  TAPE_SLIDE_PIECES.forEach((code, i) => {
    const start = i ? s - 5 : -6; // each piece overlaps the one before by a few pixels
    const marks = ink(code, i ? start + LEAD : 40, i ? '' : 'WHO');
    const end = marks.end + (i === TAPE_SLIDE_PIECES.length - 1 ? 26 : 18);
    parts.push({ start, end, marks, wet: i === TAPE_SLIDE_PIECES.length - 1, main: !i, tilt: i ? (rnd() - 0.5) * 1.6 : 0 });
    s = end;
  });
  const last = parts.at(-1);
  // The last piece's end twists over in the wind, showing the back of the paper.
  const TWIST = 100;
  const twistFront = [];
  const twistBack = [];
  for (let k = 0; k <= 14; k++) {
    const t = k / 14;
    const sx = last.end + t * TWIST;
    const w = wide(sx) * Math.cos(t * t * (3 - 2 * t) * Math.PI * 0.85); // turning slowly, then over
    const lift = t * t * 22; // the end lifts as it turns over
    const up = at(sx, w + lift, true);
    const down = at(sx, -w + lift, true);
    (w >= 0 ? twistFront : twistBack).push([up, down]);
  }
  const band = (rows) => d([...rows.map((r) => r[0]), ...rows.map((r) => r[1]).reverse()]) + 'Z';
  const tail = band(twistFront.concat(twistBack.slice(0, 1)));
  const back = twistBack.length ? band([twistFront.at(-1), ...twistBack]) : '';
  const pieces = parts.map((pt, i) => {
    const pivot = at(pt.start);
    // The last piece runs on into its twisted end, so it has no torn edge there.
    const outline = d(piece(pt.start, pt.wet ? pt.end + 2 : pt.end, { tornA: !pt.main, tornB: !pt.wet })) + 'Z';
    return `<g transform="rotate(${f(pt.tilt)} ${f(pivot[0])} ${f(pivot[1])})">
          ${i ? `<path fill="#000" opacity=".18" transform="translate(-2 2)" d="${d(tear(pt.start, false))}"/>` : ''}
          <path fill="${pt.wet ? `url(#${p}-wet)` : `url(#${p}-paper)`}" d="${outline}"/>
          <path fill="none" stroke="#fffaf0" stroke-width="1.4" opacity=".7" d="${d(line(pt.start + 4, pt.wet ? pt.end + 2 : pt.end - 4, 0.9))}"/>
          <path fill="none" stroke="#9e9274" stroke-width="2" opacity=".55" d="${d(line(pt.start + 4, pt.wet ? pt.end + 2 : pt.end - 4, -0.94))}"/>
          ${pt.wet ? `<path fill="none" stroke="#20243a" stroke-width="12" stroke-linecap="round" opacity=".16" filter="url(#${p}-run)" d="${pt.marks.strokes}"/>` : ''}
          <path fill="none" stroke="#20243a" stroke-width="${pt.wet ? 7.6 : 7}" stroke-linecap="round" ${pt.wet ? `filter="url(#${p}-ink)" opacity=".85"` : ''} d="${pt.marks.strokes}"/>
          ${pt.marks.written ? `<g font-family="Caveat, cursive" font-size="23" fill="#4e4e4e" opacity=".85" text-anchor="middle" dominant-baseline="central">${pt.marks.written}</g>` : ''}
          ${pt.wet ? `<path fill="url(#${p}-wet)" d="${tail}"/>${back ? `<path fill="url(#${p}-back)" d="${back}"/>` : ''}` : ''}
        </g>`;
  }).join('');
  // The shadow the tape throws, soft, below it.
  const shadow = d(line(10, last.end + TWIST - 10, -1.8, 12));
  // The earlier tape, hanging down from the hand in a loose curl, with marks and pencil on it.
  const hang = tapeCurve([[178, 690], [150, 790], [218, 850], [166, 960]]);
  const hangAt = (s2, o = 0) => { const q = hang.point(s2); return [q.x + q.nx * o, q.y + q.ny * o]; };
  const hangLine = (a, b, o) => Array.from({ length: Math.ceil((b - a) / 6) + 1 }, (_, k) => hangAt(Math.min(b, a + k * 6), o));
  const hangOutline = d([...hangLine(0, hang.length, W - 1), ...hangLine(0, hang.length, -W + 1).reverse()]) + 'Z';
  const hangCode = tapeMarks(encodeText('THE WALTZ'));
  const hangInk = hangCode.marks.map(({ at: m, len }) => d(hangLine(40 + m * U + 3.5, Math.max(40 + m * U + 3.6, 40 + (m + len) * U - 4.5), 5.5))).join(' ');
  const hangPencil = [...'THEWALTZ'].map((ch, k) => {
    const mid = 40 + (hangCode.letters[k].at + hangCode.letters[k].len / 2) * U;
    if (mid > hang.length - 10) return '';
    const q = hang.point(mid);
    const [x, y] = hangAt(mid, -9);
    return `<text x="${f(x)}" y="${f(y)}" transform="rotate(${f((q.angle * 180) / Math.PI)} ${f(x)} ${f(y)})">${ch}</text>`;
  }).join('');

  // The hand, close to the eye and so drawn large, round the pinch at the tape's start.
  const pinch = tape.point(0);
  const frame = `translate(${f(pinch.x)} ${f(pinch.y)}) rotate(${f((pinch.angle * 180) / Math.PI)}) scale(1.1)`;
  const lit = (fill, k) => `<path fill="${fill}" filter="url(#${p}-rim)" d="${TAPE_HAND[k]}"/>`;
  // The background, out of focus: the causeway at mile nine in the fog.
  const reeds = (x0, x1, base, tall, n) => Array.from({ length: n }, () => {
    const x = x0 + rnd() * (x1 - x0);
    const h = tall * (0.5 + rnd() * 0.5);
    const lean = (rnd() - 0.3) * h * 0.35;
    const w = 2 + rnd() * 3;
    return `M${f(x - w)} ${base} Q${f(x + lean * 0.3)} ${f(base - h * 0.6)} ${f(x + lean)} ${f(base - h)} Q${f(x + lean * 0.3 + w * 0.8)} ${f(base - h * 0.6)} ${f(x + w)} ${base}Z`;
  }).join(' ');
  // The poles back towards the station, smaller and fainter in the fog, and the wire sagging between.
  const poles = [[700, 330, 640, 12, 92, 0.75], [430, 442, 626, 7, 58, 0.5], [262, 500, 618, 4, 34, 0.3], [160, 534, 614, 2.5, 20, 0.18]];
  const tops = [[1100, 134], ...poles.map(([x, top, , , arm]) => [x + arm / 2, top + 14])];
  const wire = tops.slice(1).map(([x, y], i) => {
    const [px, py] = tops[i];
    return `M${px} ${py} Q${f((px + x) / 2)} ${f(Math.max(py, y) + (px - x) * 0.12)} ${x} ${y}`;
  }).join(' ');
  const poleArt = poles.map(([x, top, foot, w, arm, o]) => `<g opacity="${o}"><rect x="${x - w / 2}" y="${top}" width="${w}" height="${foot - top}"/><rect x="${x - arm / 2}" y="${top + 12}" width="${arm}" height="${Math.max(2, w * 0.5)}"/></g>`).join('');
  return `
  <svg class="slide" data-scene="tape" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" style="--focus: 900px 500px; --zoom: 1.06">
    <defs>
      <linearGradient id="${p}-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#8e928e"/><stop offset=".55" stop-color="#bdbcb0"/><stop offset="1" stop-color="#8a8572"/>
      </linearGradient>
      <linearGradient id="${p}-water" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#8d8b7c" stop-opacity="0"/><stop offset=".3" stop-color="#9e9d90"/><stop offset="1" stop-color="#a9a89b"/>
      </linearGradient>
      <linearGradient id="${p}-paper" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#f4eedc"/><stop offset=".7" stop-color="#e9e1c8"/><stop offset="1" stop-color="#d6cdb0"/>
      </linearGradient>
      <linearGradient id="${p}-wet" x1="1150" y1="0" x2="1560" y2="0" gradientUnits="userSpaceOnUse">
        <stop offset="0" stop-color="#ddd3b4"/><stop offset=".45" stop-color="#c9bc98"/><stop offset=".7" stop-color="#d4c8a6"/><stop offset="1" stop-color="#c2b48e"/>
      </linearGradient>
      <linearGradient id="${p}-back" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#bdb192"/><stop offset="1" stop-color="#9c9072"/>
      </linearGradient>
      <radialGradient id="${p}-glove" cx="-260" cy="-60" r="220" gradientUnits="userSpaceOnUse">
        <stop offset="0" stop-color="#5e4530"/><stop offset=".6" stop-color="#3c2a1b"/><stop offset="1" stop-color="#21160d"/>
      </radialGradient>
      <linearGradient id="${p}-finger" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#6e5139"/><stop offset=".55" stop-color="#47321f"/><stop offset="1" stop-color="#271a10"/>
      </linearGradient>
      <linearGradient id="${p}-thumb" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#806046"/><stop offset=".5" stop-color="#553d29"/><stop offset="1" stop-color="#2e2014"/>
      </linearGradient>
      <clipPath id="${p}-index-clip"><path d="${TAPE_HAND.index}"/></clipPath>
      <!-- The fog's light along the hand's top edges, as on a lantern slide's cut-out. -->
      <filter id="${p}-rim" x="-10%" y="-10%" width="120%" height="120%">
        <feOffset in="SourceAlpha" dx="2.5" dy="3.5" result="o"/><feComposite in="SourceAlpha" in2="o" operator="out" result="e"/>
        <feGaussianBlur in="e" stdDeviation=".8" result="e2"/><feFlood flood-color="#e6dcc4" flood-opacity=".5"/>
        <feComposite in2="e2" operator="in" result="rim"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="rim"/></feMerge>
      </filter>
      <radialGradient id="${p}-dark" cx="900" cy="480" r="980" gradientUnits="userSpaceOnUse">
        <stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".6"/>
      </radialGradient>
      <filter id="${p}-blur" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="7"/></filter>
      <filter id="${p}-near" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="14"/></filter>
      <filter id="${p}-far" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3.5"/></filter>
      <filter id="${p}-fog" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="22"/></filter>
      <filter id="${p}-shadow" x="-10%" y="-50%" width="120%" height="200%"><feGaussianBlur stdDeviation="10"/></filter>
      <filter id="${p}-soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="4"/></filter>
      <filter id="${p}-ink" x="-5%" y="-50%" width="110%" height="200%"><feGaussianBlur stdDeviation=".9"/></filter>
      <filter id="${p}-run" x="-5%" y="-80%" width="110%" height="260%"><feGaussianBlur stdDeviation="3"/></filter>
    </defs>
    <g class="camera">
      <!-- Out of focus behind: the causeway at mile nine. The ninth pole, the poles back towards the station
           getting smaller in the fog, the wire going on to the right down to the broken tenth pole; the flats,
           the dyke, reeds, dead trees. -->
      <g filter="url(#${p}-blur)">
        <rect width="1600" height="900" fill="url(#${p}-sky)"/>
        <ellipse cx="420" cy="170" rx="380" ry="40" fill="#a9aba4" opacity=".6"/>
        <ellipse cx="1050" cy="250" rx="460" ry="34" fill="#c6c5ba" opacity=".5"/>
        <path fill="#7d7a68" d="M0 612 C300 604 600 608 900 606 C1200 604 1400 610 1600 604 V700 H0Z"/>
        <path fill="#6a6652" d="M0 640 C400 628 900 642 1600 630 V900 H0Z"/>
        <!-- A hawthorn bent by the wind back towards the station, low scrub on the far edge. -->
        <g fill="#4a4636" opacity=".55">
          <path d="M556 612 C552 590 548 572 540 560 C560 548 590 548 606 556 C596 566 576 572 566 590 C564 598 566 606 568 612Z"/>
          <ellipse cx="820" cy="606" rx="40" ry="8"/><ellipse cx="96" cy="610" rx="56" ry="9"/><ellipse cx="988" cy="604" rx="28" ry="6"/>
        </g>
        <!-- Two dead trees out on the flats to the right, going into the fog. -->
        <g fill="none" stroke="#4e4a3a" stroke-linecap="round">
          <path stroke-width="7" opacity=".45" d="M1398 616 L1392 520 M1394 556 L1366 528 M1393 538 L1420 506 M1392 520 L1384 490"/>
          <path stroke-width="4" opacity=".28" d="M1520 612 L1524 548 M1523 570 L1544 550 M1524 548 L1514 526"/>
        </g>
        <!-- The causeway under the operator's feet, the dyke along it on the right holding the grey sky. -->
        <path fill="#575240" d="M0 712 C500 690 1000 726 1600 700 V900 H0Z"/>
        <path fill="url(#${p}-water)" d="M760 790 C980 762 1300 748 1640 736 V820 C1300 830 1000 820 760 790Z"/>
        <rect x="1172" y="756" width="20" height="66" fill="#5a5444" opacity=".4"/>
        <!-- The poles back towards the station, and the wire between. -->
        <g fill="#3a2e22">${poleArt}</g>
        <path fill="none" stroke="#3a2e22" stroke-width="2.5" opacity=".7" d="${wire}"/>
        <!-- The ninth pole, its steps, the test set and mile post at its foot. -->
        <rect x="1168" y="90" width="26" height="620" fill="#3a2e22"/>
        <rect x="1090" y="128" width="182" height="12" fill="#3a2e22"/>
        <g fill="#3a2e22">${Array.from({ length: 9 }, (_, i) => `<rect x="${i % 2 ? 1194 : 1158}" y="${250 + i * 46}" width="10" height="4"/>`).join('')}</g>
        <rect x="1126" y="680" width="40" height="28" rx="3" fill="#4a3a2a"/>
        <path fill="none" stroke="#2a2420" stroke-width="2" d="M1140 680 C1150 600 1160 400 1172 140 M1150 680 C1162 560 1176 360 1186 140"/>
        <rect x="1214" y="650" width="16" height="62" fill="#6a6250"/>
        <!-- The wire on past the ninth pole, down to the broken tenth pole and along the ground into the fog. -->
        <path fill="none" stroke="#3a2e22" stroke-width="3" opacity=".6" d="M1272 134 Q1420 260 1488 520 Q1500 590 1620 604"/>
        <g fill="#3a2e22" opacity=".45">
          <path d="M1476 620 V470 L1482 460 L1486 472 L1492 458 L1496 470 V620Z"/>
          <path d="M1496 604 L1588 586 L1592 594 L1500 614Z"/>
        </g>
        <!-- Reeds along the dyke and at the front. -->
        <path fill="#4d4a36" opacity=".8" d="${reeds(860, 1080, 770, 120, 26)} ${reeds(1300, 1600, 748, 150, 30)}"/>
      </g>
      <!-- Crows far off over the flats, and the heron going away into the fog, slow. -->
      <g fill="#3a3a36" filter="url(#${p}-far)">
        <path d="M262 176 q10 -9 20 -2 q10 -9 20 0 q-10 -2 -20 6 q-10 -8 -20 -4Z"/>
        <path d="M318 150 q8 -7 16 -1 q8 -7 16 0 q-8 -2 -16 5 q-8 -6 -16 -4Z"/>
        <path d="M232 204 q7 -6 14 -1 q7 -6 14 0 q-7 -2 -14 4 q-7 -5 -14 -3Z"/>
        <g opacity=".45" transform="translate(1440 292) rotate(-8) scale(.8)">
          <path d="M-34 0 C-20 -4 6 -6 22 -2 C30 -4 38 -2 42 1 C34 2 26 2 20 3 C4 6 -18 4 -34 0Z"/>
          <path d="M-10 -2 C-14 -26 -30 -44 -52 -50 C-40 -36 -30 -18 -24 -1Z"/>
          <path d="M2 -3 C10 -22 26 -36 48 -42 C36 -28 24 -14 16 -2Z"/>
          <path fill="none" stroke="#3a3a36" stroke-width="2" d="M-34 0 L-56 4"/>
        </g>
      </g>
      <ellipse class="fog" cx="1300" cy="470" rx="520" ry="160" fill="#cdcbc0" opacity=".55" filter="url(#${p}-fog)"/>
      <ellipse class="fog fog-mid" cx="500" cy="640" rx="900" ry="60" fill="#c4c2b6" opacity=".4" filter="url(#${p}-fog)"/>
      <!-- Reeds close by at the front, too near to be sharp. -->
      <path fill="#3e3b2c" opacity=".85" filter="url(#${p}-near)" d="${reeds(1240, 1640, 940, 300, 22)} ${reeds(560, 760, 940, 180, 10)}"/>
      <!-- The tape. -->
      <path fill="none" stroke="#000" stroke-width="30" stroke-linecap="round" opacity=".22" filter="url(#${p}-shadow)" d="${shadow}"/>
      <path fill="url(#${p}-paper)" d="${hangOutline}"/>
      <path fill="none" stroke="#9e9274" stroke-width="2" opacity=".5" d="${d(hangLine(0, hang.length, -W + 2))}"/>
      <path fill="none" stroke="#20243a" stroke-width="7" stroke-linecap="round" d="${hangInk}"/>
      <g font-family="Caveat, cursive" font-size="23" fill="#4e4e4e" opacity=".85" text-anchor="middle" dominant-baseline="central">${hangPencil}</g>
      <!-- The gloved hand, from outside the picture: the first finger behind the tape and the web of the
           hand; the thumb comes after the tape. -->
      <g class="hand">
        <g transform="${frame}">
          ${lit(`url(#${p}-glove)`, 'web')}
          ${lit(`url(#${p}-finger)`, 'index')}
          <g clip-path="url(#${p}-index-clip)"><path fill="#000" opacity=".45" filter="url(#${p}-soft)" d="${TAPE_HAND.indexShade}"/></g>
          <path fill="none" stroke="#1a110a" stroke-width="1.8" stroke-linecap="round" opacity=".4" d="${TAPE_HAND.indexCreases}"/>
          <path fill="none" stroke="#8e6f50" stroke-width="1.3" stroke-dasharray="4 3" opacity=".5" d="${TAPE_HAND.indexSeam}"/>
        </g>
      </g>
      <!-- The tape comes out of the pinch, across the picture: the main tape, torn after WHO, and the pieces. -->
      ${pieces}
      <g class="hand">
        <g transform="${frame}">
          <path fill="#000" opacity=".4" filter="url(#${p}-soft)" transform="translate(5 9)" d="${TAPE_HAND.thumb}"/>
          ${lit(`url(#${p}-thumb)`, 'thumb')}
          <path fill="none" stroke="#a5845f" stroke-width="2.6" stroke-linecap="round" opacity=".5" d="${TAPE_HAND.thumbLight}"/>
          <path fill="none" stroke="#1a110a" stroke-width="1.8" stroke-linecap="round" opacity=".35" d="${TAPE_HAND.thumbJoint}"/>
          <path fill="none" stroke="#8e6f50" stroke-width="1.3" stroke-dasharray="4 3" opacity=".45" d="${TAPE_HAND.thumbSeam}"/>
        </g>
      </g>
      <rect width="1600" height="900" fill="url(#${p}-dark)"/>
    </g>
  </svg>`;
};
