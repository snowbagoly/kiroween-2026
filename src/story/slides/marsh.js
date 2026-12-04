// Morning 2's scene: the causeway at mile nine by grey day, in fog [R20.10, design 21].
//
// The line of poles comes in from the left, smaller and smaller back towards the station; the ninth pole
// stands in the middle, with a mile post "9" at its foot and no station anywhere. After it the wire runs
// on to the right to the tenth pole, snapped and bowed over to the ground, and into a bank of fog. The causeway is the track under the
// operator's feet; a dyke of still brown water runs along its near side. Nothing moves but the fog and
// the wire. The things Vane left (his lantern, his boots, his watch and the test set) are drawn here
// once (MARSH_FINDS) and used both in the scene and on their close-ups (office/morning.js).

// The far edge of the causeway, where the poles stand: it comes in from the left horizon, is nearest at
// the ninth pole (x 780), and goes away to the right into the fog.
// Beyond the frame (seen on a screen wider or taller than the picture) it runs on, flat to the horizon.
const marshFarEdge = (x) => {
  if (x < -40) return 576 - 8 * Math.min(1, (-40 - x) / 600);
  return Math.max(556, x <= 780 ? 576 + 136 * ((x + 40) / 820) ** 2.2 : 712 - 140 * ((x - 780) / 840) ** 0.8);
};
// Its near edge on the right, where the bank drops into the dyke; on the left it is under the viewer's feet.
// The bank is not a ruled line: it wavers in and out a little, less the further off it is.
export const marshNearEdge = (x) => {
  if (x <= 820) return 940;
  const straight = 940 - 350 * ((x - 820) / 820);
  const waver = 7 * Math.sin(x / 41) + 4 * Math.sin(x / 17 + 1.3) + 2.5 * Math.sin(x / 7.3 + 0.4);
  return Math.max(566, straight + waver * Math.min(1, Math.max(0.15, (straight - 560) / 260)));
};
const MARSH_HORIZON = 545;
const marshNum = (v) => Math.round(v * 10) / 10;

// The poles, from the ninth back towards the station: where each stands and how tall it is (taller the
// nearer, by its depth below the horizon).
// The last few are beyond the frame, for a screen wider than the picture.
export const MARSH_POLES = [780, 520, 330, 190, 80, -10, -90, -160, -225].map((x, k) => {
  const y = marshFarEdge(x);
  return { k: 9 - k, x, y, h: 3.25 * (y - MARSH_HORIZON) };
});

// His lantern, a hurricane lantern on its side in the reeds, burnt dry, its glass smoked.
function marshLantern(p) {
  return { viewBox: '0 0 220 150', body: `
    <defs><radialGradient id="${p}-soot" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="#6a6258"/><stop offset=".6" stop-color="#3a342e"/><stop offset="1" stop-color="#1e1a16"/></radialGradient></defs>
    <filter id="${p}-soft" x="-30%" y="-200%" width="160%" height="500%"><feGaussianBlur stdDeviation="5"/></filter>
    <ellipse cx="112" cy="126" rx="70" ry="8" fill="#1e1a12" opacity=".5" filter="url(#${p}-soft)"/>
    <g transform="translate(112 96) rotate(-82)">
      <path fill="none" stroke="#2a2622" stroke-width="3" d="M-27 38 C-52 -96 52 -96 27 38"/>
      <rect x="-33" y="28" width="66" height="22" rx="6" fill="#5b4e3e" stroke="#2a221a" stroke-width="2"/>
      <path fill="#7a6a52" d="M-30 31 h60 v4 h-60z" opacity=".6"/>
      <ellipse cx="0" cy="0" rx="25" ry="31" fill="url(#${p}-soot)"/>
      <path fill="none" stroke="#d8d4c8" stroke-width="2" opacity=".35" d="M-14 -18 q-6 14 0 30"/>
      <g fill="none" stroke="#2a2622" stroke-width="2.2"><path d="M-25 -28 q-8 28 0 56"/><path d="M25 -28 q8 28 0 56"/><path d="M0 -31 v62"/><path d="M-24 0 h48"/></g>
      <path fill="#4e4334" stroke="#2a221a" stroke-width="2" d="M-22 -30 h44 l-8 -12 h-28z"/>
      <rect x="-8" y="-52" width="16" height="11" rx="2" fill="#3e352a" stroke="#2a221a" stroke-width="1.5"/>
    </g>
    <g fill="none" stroke="#2e2a1e" stroke-width="2.4" stroke-linecap="round">
      <path d="M18 140 q4 -40 -6 -76"/><path d="M30 140 q-2 -30 10 -58"/><path d="M196 140 q-6 -34 4 -70"/><path d="M182 140 q2 -26 -10 -50"/><path d="M60 140 q6 -16 2 -30"/><path d="M160 140 q-4 -18 2 -28"/>
    </g>` };
}

// His boots, side by side at the edge of the dyke, laces undone, the water still. On the close-up they
// stand on the soft bank above the brown water, their reflection in it; in the scene (`ground: false`)
// they stand straight on the causeway, with only a soft shadow and the mud trodden up round the soles.
function marshBoots(p, { ground = true } = {}) {
  const boot = (dx, dy, fill) => `<g transform="translate(${dx} ${dy})">
      <path fill="${fill}" stroke="#140d07" stroke-width="2" d="M4 0 h34 l3 64 c18 2 38 7 45 16 c3 5 1 10 -3 10 h-80 c-3 0 -4 -2 -4 -5z"/>
      <path fill="#120b06" d="M0 86 h86 c1 3 -1 7 -4 7 h-79 c-2 0 -3 -3 -3 -7z"/>
      <path fill="none" stroke="#7a5a3a" stroke-width="1.4" opacity=".6" d="M10 6 q-2 30 0 56"/>
      <g fill="none" stroke="#c9b58c" stroke-width="1.3"><path d="M36 14 l6 6 l-6 6 l6 6 l-6 6 l6 6"/></g>
      <path fill="none" stroke="#c9b58c" stroke-width="1.3" d="M42 8 c8 -6 14 4 10 12 c-3 6 4 10 8 6 M36 8 c-6 -8 -16 0 -12 8"/>
      <path fill="#5a4a34" opacity=".8" d="M2 84 q6 -5 12 -1 q6 -4 11 0 q8 -3 14 1 v4 h-37z"/>
    </g>`;
  const boots = `${boot(28, 14, '#3c2818')}${boot(64, 20, '#4a3220')}`;
  const shadow = `<filter id="${p}-soft" x="-30%" y="-200%" width="160%" height="500%"><feGaussianBlur stdDeviation="4"/></filter>
    <ellipse cx="112" cy="113" rx="84" ry="6" fill="#140d07" opacity=".55" filter="url(#${p}-soft)"/>`;
  // Mud trodden up round the soles: a few soft lumps in the causeway's own browns.
  const clumps = `<g fill="#4a3f2c" opacity=".9"><path d="M20 112 q10 -7 22 -2 q4 4 -4 6 q-10 2 -18 -4z"/><path d="M118 116 q10 -6 20 -1 q2 4 -6 5 q-8 1 -14 -4z"/><path d="M150 117 q8 -4 16 0 q-2 4 -8 4 q-6 0 -8 -4z"/></g>
    <g fill="#6a5d44" opacity=".7"><path d="M26 110 q6 -3 12 0 q-6 2 -12 0z"/><path d="M124 114 q6 -3 11 0 q-5 2 -11 0z"/></g>`;
  if (!ground) return { viewBox: '0 0 220 150', body: `${shadow}${boots}${clumps}` };
  return { viewBox: '0 0 220 150', body: `
    <defs>
      <linearGradient id="${p}-bank" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5e523c"/><stop offset="1" stop-color="#3a3022"/></linearGradient>
      <linearGradient id="${p}-water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6e6656"/><stop offset=".35" stop-color="#4a3c2a"/><stop offset="1" stop-color="#2a2018"/></linearGradient>
      <!-- The ground fades out at its edges into the card, with no hard box round it. -->
      <radialGradient id="${p}-fade" cx="110" cy="118" r="112" gradientUnits="userSpaceOnUse" gradientTransform="translate(110 118) scale(1 .36) translate(-110 -118)">
        <stop offset=".55" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
      </radialGradient>
      <mask id="${p}-ground" maskUnits="userSpaceOnUse" x="0" y="80" width="220" height="80"><rect x="0" y="80" width="220" height="80" fill="url(#${p}-fade)"/></mask>
      <clipPath id="${p}-in-water"><path d="M0 128 C36 122 84 129 132 124 C170 120 196 126 220 122 V150 H0Z"/></clipPath>
    </defs>
    <g mask="url(#${p}-ground)">
      <path fill="url(#${p}-bank)" d="M0 102 C30 97 52 104 82 100 C118 95 150 103 186 98 C204 96 214 99 220 98 V150 H0Z"/>
      <path fill="url(#${p}-water)" d="M0 128 C36 122 84 129 132 124 C170 120 196 126 220 122 V150 H0Z"/>
      <g clip-path="url(#${p}-in-water)"><g transform="translate(0 252) scale(1 -1)" opacity=".2">${boots}</g></g>
      <path fill="none" stroke="#a9a698" stroke-width="1" opacity=".4" d="M24 134 h40 M110 131 h56 M64 142 h46"/>
    </g>
    ${shadow}${boots}${clumps}` };
}

// His watch, hanging open from the pole's step by its chain: the hands at three, and in the lid
// "E. from M. Ever yours." [R20.10].
function marshWatch(p) {
  const ticks = Array.from({ length: 12 }, (_, i) => {
    const a = (i * Math.PI) / 6;
    return `<path d="M${marshNum(160 + 34 * Math.sin(a))} ${marshNum(130 - 34 * Math.cos(a))} L${marshNum(160 + 39 * Math.sin(a))} ${marshNum(130 - 39 * Math.cos(a))}"/>`;
  }).join('');
  return { viewBox: '0 0 240 200', body: `
    <defs><radialGradient id="${p}-gold" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#f0d68e"/><stop offset=".6" stop-color="#c49a46"/><stop offset="1" stop-color="#7a5a20"/></radialGradient></defs>
    <rect x="106" y="0" width="34" height="10" rx="3" fill="#2a2622"/>
    <path fill="none" stroke="#b89448" stroke-width="3" stroke-dasharray="3 2" d="M122 8 C112 40 150 50 160 80"/>
    <circle cx="160" cy="82" r="6" fill="none" stroke="url(#${p}-gold)" stroke-width="3"/>
    <rect x="155" y="84" width="10" height="7" rx="2" fill="url(#${p}-gold)"/>
    <circle cx="160" cy="130" r="44" fill="url(#${p}-gold)" stroke="#6a4a18" stroke-width="2"/>
    <circle cx="160" cy="130" r="40" fill="#efe8d6"/>
    <g stroke="#2a2218" stroke-width="2">${ticks}</g>
    <path stroke="#1a140c" stroke-width="3.4" stroke-linecap="round" d="M160 130 L184 130"/>
    <path stroke="#1a140c" stroke-width="2.2" stroke-linecap="round" d="M160 130 L160 98"/>
    <circle cx="160" cy="130" r="3" fill="#1a140c"/>
    <path fill="url(#${p}-gold)" stroke="#6a4a18" stroke-width="2" d="M116 122 h-4 v16 h4z"/>
    <circle cx="70" cy="130" r="44" fill="url(#${p}-gold)" stroke="#6a4a18" stroke-width="2"/>
    <circle cx="70" cy="130" r="37" fill="#d6b465" stroke="#a07c32" stroke-width="1.2"/>
    <g font-family="Caveat, cursive" fill="#5a3e12" text-anchor="middle" font-size="15">
      <text x="70" y="125">E. from M.</text><text x="70" y="145">Ever yours.</text>
    </g>` };
}

// The ninth pole up close: its cross-arm, one glass insulator carrying the one iron wire, the iron steps,
// the test set's leads clipped up to the wire, and the mile post "9" at its foot.
function marshPosts() {
  return { viewBox: '0 0 200 260', body: `
    <path fill="none" stroke="#2a2420" stroke-width="1.8" d="M0 30 Q50 40 132 22 Q170 30 200 38"/>
    <rect x="92" y="6" width="16" height="250" fill="#4e3a26"/><rect x="92" y="6" width="5" height="250" fill="#6a5034"/>
    <rect x="40" y="30" width="120" height="9" rx="2" fill="#3e2c1c"/>
    <path fill="#7fa8a2" stroke="#4e7470" d="M124 30 q8 -16 16 0z"/><rect x="51" y="20" width="4" height="10" fill="#2a2420"/>
    <g fill="#2a2420">${[96, 126, 156, 186].map((y, i) => `<rect x="${i % 2 ? 108 : 82}" y="${y}" width="10" height="4" rx="1"/>`).join('')}</g>
    <path fill="none" stroke="#1e1a16" stroke-width="1.2" d="M134 24 C120 60 112 140 104 250 M138 26 C126 64 118 140 112 250"/>
    <rect x="130" y="20" width="10" height="6" rx="1" fill="#8a7a5a"/>
    <path fill="#e6e1d2" stroke="#6a6458" stroke-width="1.5" d="M124 256 V196 l14 -8 l14 8 V256z"/>
    <text x="138" y="240" text-anchor="middle" font-family="IM Fell English SC, serif" font-size="38" fill="#1e1a16">9</text>
    <path fill="none" stroke="#3a3426" stroke-width="2" stroke-linecap="round" d="M70 258 q2 -14 -4 -24 M78 258 q0 -10 6 -18 M166 258 q-2 -14 4 -22 M176 258 q2 -8 -2 -16"/>` };
}

// The tenth pole, close: snapped two-fifths up, its top bowed over to the bank on its splinters, the
// wire dragged down into the grass. Below, in the still water, it stands whole, the wire tied on.
function marshBroken(p) {
  const pole = (fill, extra = '') => `<g fill="${fill}"${extra}>
      <path d="M66 140 L66.6 96 L68 90 L70 97 L72 88 L73.4 96 L74 140Z"/>
      <g transform="rotate(120 70 96)">
        <path d="M66.6 96 L67 30 H73 L73.4 96 L72 104 L70 98 L68 106Z"/>
        <rect x="48" y="35" width="44" height="3.4"/><rect x="81" y="31" width="5" height="4"/>
      </g>
    </g>`;
  return { viewBox: '0 0 200 290', body: `
    <defs>
      <linearGradient id="${p}-water" x1="0" y1="140" x2="0" y2="290" gradientUnits="userSpaceOnUse">
        <stop offset="0" stop-color="#9a9584"/><stop offset=".5" stop-color="#746652"/><stop offset="1" stop-color="#5a4a38"/>
      </linearGradient>
      <filter id="${p}-ripple" x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence type="fractalNoise" baseFrequency=".01 .12" numOctaves="2" seed="4"/>
        <feDisplacementMap in="SourceGraphic" scale="4" xChannelSelector="R" yChannelSelector="G"/>
      </filter>
    </defs>
    <path fill="none" stroke="#2a2420" stroke-width="1.6" d="M0 12 Q60 70 117 139 Q150 140 200 138"/>
    ${pole('#4e3a26')}
    <path fill="#6a6248" d="M0 138 Q40 134 90 137 Q140 140 200 135 V150 H0Z"/>
    <path fill="none" stroke="#3a3426" stroke-width="1.6" stroke-linecap="round" d="M28 140 q1 -10 -3 -16 M34 140 q0 -8 4 -13 M150 139 q-1 -12 3 -18 M158 139 q2 -7 -1 -12"/>
    <rect y="148" width="200" height="142" fill="url(#${p}-water)"/>
    <g filter="url(#${p}-ripple)" opacity=".75">
      <g fill="#1e170e">
        <rect x="66" y="150" width="8" height="106"/>
        <rect x="48" y="242" width="44" height="4"/><rect x="81" y="246" width="5" height="4"/>
      </g>
      <path fill="none" stroke="#1e170e" stroke-width="1.4" d="M84 249 Q40 262 0 284"/>
    </g>
    <path fill="none" stroke="#b4b1a3" stroke-width="1" stroke-linecap="round" opacity=".35" d="M14 170 q8 -1.5 16 0 M110 178 q10 -2 20 0 M40 200 q12 -2 24 0 M136 214 q9 -1.6 18 0 M20 236 q14 -2 28 0 M120 250 q12 -2 24 0 M60 272 q14 -2 28 0 M150 280 q10 -2 20 0"/>
    <path fill="none" stroke="#c4c0b0" stroke-width="1.2" opacity=".5" d="M0 149 Q60 147 120 150 Q160 151 200 148"/>` };
}

// The linesman's test set: a leather case with its lid up, a small key, and a pocket inker, a clockwork
// tape register, its paper tape run out over the front. Two leads go up to the wire. A sounder only
// clicks; the inker writes the dots and dashes on the tape.
function marshTestSet() {
  return { viewBox: '0 0 200 140', body: `
    <path fill="none" stroke="#1e1a16" stroke-width="1.4" d="M150 98 C160 60 176 28 196 0 M158 100 C168 64 182 30 200 6"/>
    <rect x="26" y="8" width="150" height="66" rx="4" fill="#4a2e1a" stroke="#24160c" stroke-width="2"/>
    <rect x="34" y="14" width="134" height="54" rx="2" fill="#6a2a22"/>
    <rect x="20" y="70" width="162" height="60" rx="4" fill="#5c3a22" stroke="#24160c" stroke-width="2"/>
    <path fill="none" stroke="#a88458" stroke-width="1" stroke-dasharray="4 3" d="M26 76 h150 v48 h-150z"/>
    <rect x="34" y="80" width="62" height="38" rx="2" fill="#1e1a16"/>
    <rect x="40" y="86" width="22" height="10" rx="1" fill="#b89448"/>
    <circle cx="66" cy="74" r="16" fill="#e8e0c8" stroke="#8a7a5a" stroke-width="1.5"/><circle cx="66" cy="74" r="5" fill="#8a7a5a"/>
    <rect x="118" y="104" width="52" height="12" rx="2" fill="#2a2016"/>
    <path fill="none" stroke="#c49a46" stroke-width="4" stroke-linecap="round" d="M122 98 L164 94"/>
    <ellipse cx="166" cy="93" rx="7" ry="4" fill="#1a140c"/>
    <path fill="none" stroke="#ebe3cc" stroke-width="7" d="M96 100 C122 100 108 132 140 136 C168 140 184 128 200 134"/>
    <g fill="#23283a">${[104, 112, 124, 150, 158, 176].map((x, i) => `<rect x="${x}" y="${i < 3 ? 99 : 134.5}" width="${i % 3 === 1 ? 7 : 3}" height="2" rx="1"/>`).join('')}</g>` };
}

// The pictures of what Vane left, by name: a close-up's `picture` (office/morning.js) and the scene.
export const MARSH_FINDS = {
  posts: marshPosts,
  broken: marshBroken,
  lantern: marshLantern,
  boots: marshBoots,
  watch: marshWatch,
  testset: marshTestSet,
};

const marshDraw = (cls, find, p, x, y, w, h, opts) => {
  const { viewBox, body } = MARSH_FINDS[find](`${p}-${find}`, opts);
  return `<g class="${cls}"><svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="${viewBox}" overflow="visible">${body}</svg></g>`;
};

// A pole of height h standing at (x, y): its shaft, cross-arm and the insulator that carries the wire.
// Returns the markup and where the wire is tied on.
function marshPole({ x, y, h }, fill) {
  const w = Math.max(2, h / 34);
  const arm = y - h * 0.94;
  const span = h * 0.2;
  const tie = { x: x + span * 0.62, y: arm - h * 0.025 };
  return {
    tie,
    body: `<path fill="${fill}" d="M${marshNum(x - w / 2)} ${marshNum(y)} L${marshNum(x - w * 0.4)} ${marshNum(y - h)} H${marshNum(x + w * 0.4)} L${marshNum(x + w / 2)} ${marshNum(y)}Z"/>
      <rect fill="${fill}" x="${marshNum(x - span)}" y="${marshNum(arm)}" width="${marshNum(span * 2)}" height="${marshNum(Math.max(1, h * 0.016))}"/>
      <rect fill="${fill}" x="${marshNum(tie.x - w * 0.35)}" y="${marshNum(tie.y)}" width="${marshNum(w * 0.7)}" height="${marshNum(arm - tie.y)}"/>`,
  };
}

// A colour between the pole's own and the fog's, the further away the more fog.
const marshFogged = (k) => {
  const near = [42, 34, 26];
  const fog = [176, 175, 164];
  const f = Math.min(0.86, (9 - k) * 0.19);
  return `rgb(${near.map((c, i) => Math.round(c + (fog[i] - c) * f)).join(' ')})`;
};

// The scene's camera, for things lying flat on the ground: the eye 1.6 m up, looking level, the horizon at
// y 545. A point on the ground (X across, Z away, in metres) and the screen, both ways. The poles keep to
// it too: a pole's height is 3.25 times its depth below the horizon, so about 5 m.
const MARSH_FOCAL = 600;
const MARSH_EYE = 1.6;
const MARSH_CX = 800;
const marshToGround = ([x, y]) => [((x - MARSH_CX) * MARSH_EYE) / (y - MARSH_HORIZON), (MARSH_FOCAL * MARSH_EYE) / (y - MARSH_HORIZON)];
const marshToScreen = ([gx, gz]) => [MARSH_CX + (gx * MARSH_FOCAL) / gz, MARSH_HORIZON + (MARSH_FOCAL * MARSH_EYE) / gz];

// A point on a cubic curve.
const marshCubic = ([a, b, c, d], t) => {
  const u = 1 - t;
  return [0, 1].map((i) => u * u * u * a[i] + 3 * u * u * t * b[i] + 3 * u * t * t * c[i] + t * t * t * d[i]);
};

// Vane's bootprints in the wet causeway [R20.10]: from the station side along the track to the ninth pole,
// once round it, and on to his boots at the edge of the dyke, where they stop. None go further. The way he
// went is drawn on the screen, then walked on the ground: a step about 0.7 m, left and right feet a hand
// apart with the toes turned out a little, now and then none where the ground was firm. Each print (a
// sole and a heel, with the mud pushed up round it) is laid on the ground and seen through the camera, so
// the near ones are large and open and the far ones small and flat. From a seed, the same every time.
// The way Vane walked, on the screen: along the track, once round the ninth pole, on to his boots. As
// points on the ground (X across, Z away, in metres), 120 to a curve.
function marshWalk() {
  const deg = Math.PI / 180;
  const ring = (a0, a1) => {
    const pt = (a) => [792 + 64 * Math.cos(a), 727 + 15 * Math.sin(a)];
    const k = (4 / 3) * Math.tan((a1 - a0) / 4);
    const d = (a) => [-64 * Math.sin(a), 15 * Math.cos(a)];
    const [p0, p3] = [pt(a0), pt(a1)];
    return [p0, [p0[0] + k * d(a0)[0], p0[1] + k * d(a0)[1]], [p3[0] - k * d(a1)[0], p3[1] - k * d(a1)[1]], p3];
  };
  const loop = [150, 60, -30, -120, -210, -300].map((a, i, all) => (i ? ring(all[i - 1] * deg, a * deg) : null)).filter(Boolean);
  const curves = [
    [[20, 648], [200, 690], [420, 752], [600, 770]],
    [[600, 770], [650, 774], [700, 752], loop[0][0]],
    ...loop,
    [loop.at(-1)[3], [900, 760], [930, 806], [962, 826]],
  ];
  return curves.flatMap((c) => Array.from({ length: 120 }, (_, i) => marshToGround(marshCubic(c, i / 120))));
}

function marshFootprints() {
  const path = marshWalk();
  let s = 5;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  // Walk the path on the ground, a step at a time.
  const steps = [];
  let left = 0;
  for (let i = 1; i < path.length; i++) {
    const [x0, z0] = path[i - 1];
    const [x1, z1] = path[i];
    left -= Math.hypot(x1 - x0, z1 - z0);
    if (left <= 0) {
      steps.push({ at: path[i], dir: Math.atan2(z1 - z0, x1 - x0) });
      left = 0.62 + rnd() * 0.12;
    }
  }
  // The last print is right by his boots, where he stepped out of them.
  const end = path.at(-1);
  const last = steps.at(-1);
  if (Math.hypot(end[0] - last.at[0], end[1] - last.at[1]) > 0.12) {
    const prev = path.at(-2);
    steps.push({ at: end, dir: Math.atan2(end[1] - prev[1], end[0] - prev[0]) });
  }
  const ellipse = ([cx, cz], a, b, turn) => Array.from({ length: 14 }, (_, i) => {
    const t = (i / 14) * Math.PI * 2;
    const u = a * Math.cos(t);
    const v = b * Math.sin(t);
    return marshToScreen([cx + u * Math.cos(turn) - v * Math.sin(turn), cz + u * Math.sin(turn) + v * Math.cos(turn)]);
  });
  const shape = (pts) => `M${pts.map(([x, y]) => `${marshNum(x)} ${marshNum(y)}`).join(' L')}Z`;
  return steps.map(({ at: [gx, gz], dir }, i) => {
    const firm = i > 1 && i < steps.length - 3 && rnd() < 0.12;
    const side = i % 2 ? 1 : -1;
    const turn = dir + side * (0.12 + rnd() * 0.06);
    const fx = gx - Math.sin(dir) * 0.1 * side;
    const fz = gz + Math.cos(dir) * 0.1 * side;
    const at = (d) => [fx + Math.cos(turn) * d, fz + Math.sin(turn) * d];
    const sole = (k) => shape(ellipse(at(0.05), 0.13 * k, 0.055 * k, turn));
    const heel = (k) => shape(ellipse(at(-0.12), 0.05 * k, 0.045 * k, turn));
    const [sx, sy] = marshToScreen([fx, fz]);
    if (firm) return '';
    const near = Math.min(1, (sy - MARSH_HORIZON) / 280);
    return `<g data-at="${marshNum(sx)} ${marshNum(sy)}" opacity="${(0.35 + near * 0.55).toFixed(2)}">
      <path fill="#7a7058" opacity=".45" d="${sole(1.35)} ${heel(1.4)}"/><path fill="#2c251a" d="${sole(1)} ${heel(1)}"/>${near > 0.75 ? `<path fill="#8e8a7c" opacity=".35" d="${shape(ellipse(at(0.07), 0.06, 0.02, turn))}"/>` : ''}</g>`;
  }).join('');
}

// Starlings sitting along a span of wire, from a seed: small, dark, a little apart.
// The cart track along the causeway, on the screen: from the station side, past the ninth pole's foot,
// and on along the bank to the right.
const MARSH_TRACK = [
  [[-840, 596], [-500, 606], [-220, 624], [-40, 640]],
  [[-40, 640], [200, 700], [520, 790], [760, 820]],
  [[760, 820], [960, 842], [1100, 780], [1240, 700]],
];

// A point h metres above the ground (X across, Z away), through the scene's camera.
const marshLift = ([gx, gz], h = 0) => [MARSH_CX + (gx * MARSH_FOCAL) / gz, MARSH_HORIZON + ((MARSH_EYE - h) * MARSH_FOCAL) / gz];

// The causeway's top underfoot [design 21]: rough turf all over it, the cart track's two wheel ruts with
// rain standing in them and grass between, and a linesman's clutter in the grass (a spare cross-arm
// rotting, a coil of old wire, a few stones). Everything is laid out on the
// ground through the scene's camera, so it is small and close-packed far off and larger near by. The
// turf is a few thousand tufts in a dozen paths, by distance and tone: cheap to draw, and it never moves.
// No turf grows in the ruts, where he trod, or at the ninth pole's foot. From a seed, the same every time.
function marshGround() {
  let s = 31;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const n = marshNum;
  const pathOf = (pts) => pts.map(([x, y]) => `${n(x)} ${n(y)}`).join(' L');
  // The track's middle on the ground, and how far a point is from it (up to 1.5 m; further is Infinity).
  // The track runs left to right across the screen, so only the pieces near the point's x are looked at.
  const trackOnScreen = MARSH_TRACK.flatMap((c, k) => Array.from({ length: k === 2 ? 81 : 80 }, (_, i) => marshCubic(c, i / 80)));
  const track = trackOnScreen.map(marshToGround);
  const fromTrack = ([gx, gz], x) => {
    const reach = (1.5 * MARSH_FOCAL) / gz;
    let best = Infinity;
    let lo = 0;
    for (let hi = trackOnScreen.length; lo < hi;) { const mid = (lo + hi) >> 1; if (trackOnScreen[mid][0] < x - reach) lo = mid + 1; else hi = mid; }
    for (let i = Math.max(1, lo); i < track.length && trackOnScreen[i - 1][0] <= x + reach; i++) {
      const [ax, az] = track[i - 1];
      const [bx, bz] = track[i];
      const [dx, dz] = [bx - ax, bz - az];
      const t = Math.max(0, Math.min(1, ((gx - ax) * dx + (gz - az) * dz) / (dx * dx + dz * dz)));
      best = Math.min(best, Math.hypot(gx - ax - t * dx, gz - az - t * dz));
    }
    return best;
  };
  const walk = marshWalk().filter((_, i) => i % 3 === 0);
  const trodden = ([gx, gz]) => walk.some(([x, z]) => Math.abs(x - gx) < 0.3 && Math.abs(z - gz) < 0.3);
  const normal = (i) => {
    const [a, b] = [track[Math.max(0, i - 1)], track[Math.min(track.length - 1, i + 1)]];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [-(b[1] - a[1]) / len, (b[0] - a[0]) / len];
  };
  const along = (i, off) => { const [nx, nz] = normal(i); return [track[i][0] + nx * off, track[i][1] + nz * off]; };

  // The two wheel ruts, a cart's width apart (1.4 m), each a hand and a half wide, wavering a little.
  const ruts = [-0.7, 0.7].map((o) => {
    const w = (i) => 0.11 * (1 + 0.3 * Math.sin(i * 0.37 + o * 3) + 0.15 * Math.sin(i * 1.3));
    const a = track.map((_, i) => marshLift(along(i, o - w(i))));
    const b = track.map((_, i) => marshLift(along(i, o + w(i))));
    return { fill: `M${pathOf(a)} L${pathOf(b.reverse())}Z`, sheen: `M${pathOf(a)}` };
  });
  // Rain standing in the ruts, holding the grey sky.
  const puddles = [[40, -0.7, 0.8], [96, 0.7, 0.45], [128, -0.7, 0.5], [150, 0.7, 0.35], [176, -0.7, 0.3]].map(([i, o, len]) => {
    const [cx, cz] = along(i, o);
    const [nx, nz] = normal(i);
    const [ux, uz] = [nz, -nx];
    const pts = Array.from({ length: 16 }, (_, k) => {
      const t = (k / 16) * Math.PI * 2;
      const r = 1 + (rnd() - 0.5) * 0.35;
      const [u, v] = [Math.cos(t) * len * r, Math.sin(t) * 0.085 * r];
      return marshLift([cx + ux * u + nx * v, cz + uz * u + nz * v]);
    });
    return `M${pathOf(pts)}Z`;
  });

  // The turf: row after row of tufts, a few blades each. A blade is drawn as the reeds are
  // (office/scenery.js): thin, filled, tapering to a point and bending a little with the wind.
  const LAYERS = [0.45, 0.85, 1.3, Infinity];
  const TONES = [['#6e6a56', '#7a745c', '#8a8368'], ['#57523e', '#6a6348', '#857b59'], ['#4a4532', '#605940', '#7a7052'], ['#3f3a2a', '#57503a', '#756b4e']];
  const tufts = LAYERS.map(() => TONES[0].map(() => []));
  const cotton = [];
  let count = 0;
  for (let y = 580; y < 1000;) {
    const d = (y - MARSH_HORIZON) / 200;
    const li = LAYERS.findIndex((l) => d < l);
    const step = 11 + (d < 0.85 ? 18 : 15) * d;
    for (let x = -840 + rnd() * step; x < 2440; x += step * (0.55 + rnd() * 0.9)) {
      const ty = y + (rnd() - 0.5) * 5 * d;
      if (ty < marshFarEdge(x) + 2 * d || (x > 820 && ty > marshNearEdge(x) - 3 * d)) continue;
      if (((x - 792) / 125) ** 2 + ((ty - 727) / 34) ** 2 < 1) continue; // trodden bare at the pole's foot
      const g = marshToGround([x, ty]);
      // Slow waves over the ground: here a bare, wet patch, there the grass grows thick.
      const lush = Math.sin(g[0] * 0.9 + 1.3) + 0.8 * Math.sin(g[1] * 1.7 + g[0] * 0.4) + 0.5 * Math.sin(g[0] * 2.9 - g[1] * 2.1);
      if (lush < -1 + rnd() * 0.5) continue;
      const t = fromTrack(g, x);
      if (Math.abs(t - 0.7) < 0.19 || trodden(g)) continue;
      const tone = rnd() < 0.55 ? 0 : rnd() < 0.88 ? 1 : 2;
      const tall = (10 + rnd() * 12) * d * (lush > 0.9 ? 1.3 : 1) * (t < 0.45 ? 0.75 : 1);
      // Far off a tuft is two or three blades; near by a few more.
      const blades = [2, 3, 3, 4][li] + Math.floor(rnd() * [2, 2, 3, 3][li]);
      const spread = [6, 8, 10, 12][li] * d;
      const w = Math.max(0.35, 0.8 * d); // half the blade's width at its foot
      for (let k = 0; k < blades; k++) {
        const bx = x + (rnd() - 0.5) * spread;
        if (bx > 820 && ty > marshNearEdge(bx) - 2 * d) continue; // not over the bank's edge
        const height = tall * (0.55 + rnd() * 0.6);
        const bend = (rnd() - 0.4) * 0.45 * height;
        const my = ty - height * 0.6;
        tufts[li][tone].push(`M${n(bx - w)} ${n(ty)}Q${n(bx + bend * 0.2)} ${n(my)} ${n(bx + bend)} ${n(ty - height)}Q${n(bx + bend * 0.25 + w * 0.8)} ${n(my)} ${n(bx + w)} ${n(ty)}Z`);
      }
      count += 1;
      // Bog cotton, its white heads up out of the thicker grass.
      if (lush > 0.5 && d < 1.1 && rnd() < 0.07) {
        const top = ty - tall * (1.3 + rnd() * 0.4);
        cotton.push(`<path d="M${n(x)} ${n(ty)} L${n(x + 2 * d)} ${n(top)}"/><circle cx="${n(x + 2 * d)}" cy="${n(top)}" r="${n(2.3 * d)}"/>`);
      }
    }
    y += (2.2 + 8.5 * d) * (0.8 + rnd() * 0.4);
  }
  // Under the turf, the ground is never one colour: soft patches, darker where it lies wet, paler where
  // the grass has dried, each a flat ellipse on the ground.
  const mottle = Array.from({ length: 90 }, () => {
    const [x, y] = [-840 + rnd() * 3280, 585 + rnd() ** 1.4 * 400];
    if (y < marshFarEdge(x) + 4 || (x > 820 && y > marshNearEdge(x) - 6)) return '';
    const d = (y - MARSH_HORIZON) / 200;
    const rx = (40 + rnd() * 70) * Math.min(d, 1);
    const wet = rnd() < 0.6;
    return `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(rx * 0.16)}" fill="${wet ? '#463f2e' : '#8a8063'}" opacity="${wet ? 0.16 : 0.08}"/>`;
  }).join('');
  const turf = mottle + tufts.map((byTone, li) => byTone.map((d, ti) => (d.length ? `<path fill="${TONES[li][ti]}" d="${d.join('')}"/>` : '')).join('')).join('');

  // The clutter. A spare cross-arm rotting in the grass, its pins up, lying aslant.
  const plank = (() => {
    const c = marshToGround([300, 670]);
    const ang = 0.42;
    const [u, v] = [[Math.cos(ang), Math.sin(ang)], [-Math.sin(ang), Math.cos(ang)]];
    const at = (a, b) => [c[0] + u[0] * a + v[0] * b, c[1] + u[1] * a + v[1] * b];
    const [L, W, H] = [0.95, 0.055, 0.085];
    const nearB = at(0, -W)[1] < at(0, W)[1] ? -W : W;
    const top = [at(-L, -W), at(L, -W), at(L, W), at(-L, W)].map((g) => marshLift(g, H));
    const side = [marshLift(at(-L, nearB)), marshLift(at(L, nearB)), marshLift(at(L, nearB), H), marshLift(at(-L, nearB), H)];
    const endA = marshLift(at(-L, 0))[0] < marshLift(at(L, 0))[0] ? -L : L;
    const end = [marshLift(at(endA, -W)), marshLift(at(endA, W)), marshLift(at(endA, W), H), marshLift(at(endA, -W), H)];
    const pins = [-0.72, -0.42, 0.42, 0.72].map((a) => {
      const [p0, p1] = [marshLift(at(a, 0), H), marshLift(at(a, 0), H + 0.07)];
      return `M${n(p0[0])} ${n(p0[1])} L${n(p1[0] + 0.4)} ${n(p1[1])}`;
    }).join(' ');
    const grain = [-0.02, 0.02].map((b) => `M${pathOf([marshLift(at(-L * 0.9, b), H), marshLift(at(L * 0.85, b), H)])}`).join(' ');
    return `<path fill="#3a3326" opacity=".45" d="M${pathOf([at(-L, -W - 0.05), at(L, -W - 0.05), at(L, W + 0.05), at(-L, W + 0.05)].map((g) => marshLift(g)))}Z"/>
        <path fill="#4a4134" d="M${pathOf(side)}Z"/><path fill="#433a2e" d="M${pathOf(end)}Z"/><path fill="#6c624f" d="M${pathOf(top)}Z"/>
        <path fill="none" stroke="#5a5142" stroke-width=".8" d="${grain}"/>
        <path fill="none" stroke="#2e2a24" stroke-width="2.2" stroke-linecap="round" d="${pins}"/>`;
  })();
  // A coil of old line wire, gone dull, its end trailing off through the grass.
  const coil = (() => {
    const c = marshToGround([548, 718]);
    const rings = [[0.27, 0, 0], [0.24, 0.03, 0.01], [0.25, -0.02, 0.02], [0.22, 0.01, -0.01]].map(([r, ox, oz], k) => {
      const pts = Array.from({ length: 28 }, (_, i) => {
        const t = (i / 28) * Math.PI * 2;
        return marshLift([c[0] + ox + Math.cos(t) * r, c[1] + oz + Math.sin(t) * r * 0.9], 0.02 + k * 0.012);
      });
      return `M${pathOf(pts)}Z`;
    }).join(' ');
    const trail = [[0.25, 0], [0.5, -0.08], [0.8, -0.02], [1.05, -0.14]].map(([a, b]) => marshLift([c[0] + a, c[1] + b], 0.01));
    return `<path fill="none" stroke="#2e2c28" stroke-width="1.7" d="${rings} M${pathOf(trail)}"/>
        <path fill="none" stroke="#7a7466" stroke-width=".6" opacity=".6" d="${rings}"/>`;
  })();
  // A few stones, pale and wet.
  const stones = [[-180, 668, 0.14], [-60, 700, 0.1], [110, 760, 0.16], [440, 712, 0.11], [612, 845, 0.18], [1120, 742, 0.12], [-420, 640, 0.15]].map(([x, y, r]) => {
    const px = (r * MARSH_FOCAL * (y - MARSH_HORIZON)) / (MARSH_FOCAL * MARSH_EYE);
    return `<ellipse cx="${x}" cy="${n(y + px * 0.18)}" rx="${n(px * 1.15)}" ry="${n(px * 0.32)}" fill="#3a3428" opacity=".5"/>
        <path fill="#736e60" d="M${n(x - px)} ${n(y)} q${n(px * 0.1)} ${n(-px * 0.55)} ${n(px * 0.9)} ${n(-px * 0.58)} q${n(px * 0.9)} 0 ${n(px * 1.1)} ${n(px * 0.58)}z"/>
        <path fill="#9a9688" opacity=".6" d="M${n(x - px * 0.6)} ${n(y - px * 0.3)} q${n(px * 0.5)} ${n(-px * 0.3)} ${n(px * 0.9)} ${n(-px * 0.2)}"/>`;
  }).join('');
  return {
    count,
    ruts: ruts.map((r) => `<path fill="#463d2c" opacity=".7" d="${r.fill}"/><path fill="none" stroke="#9e9a8a" stroke-width="1" opacity=".22" d="${r.sheen}"/>`).join('')
      + `<g fill="#9c9a8c" opacity=".36">${puddles.map((d) => `<path d="${d}"/>`).join('')}</g>`,
    turf,
    cotton: cotton.join(''),
    clutter: plank + coil + stones,
  };
}

// A heron's wing raised, from its shoulder at (0, 0): long and broad, the leading edge curving up and
// back to a rounded tip, and the dark flight feathers at its end.
const MARSH_HERON_WING = 'M4 0 C4.6 -9 1.6 -21 -5 -29.5 C-7.4 -31.4 -10.4 -30.6 -10.6 -27.6 C-11.4 -20 -12.4 -9.6 -9.4 0Z';
const MARSH_HERON_TIP = 'M-5 -29.5 C-7.4 -31.4 -10.4 -30.6 -10.6 -27.6 C-10.9 -24 -11.3 -20.6 -11.6 -17.4 C-8.6 -20.4 -5.6 -25 -3.4 -27.4Z';

// Three crows that now and then cross far off, from the station side [design 21]. Each is seen from
// below as it passes: a small head, a wedge of tail, and broad wings with fingered tips that pivot at
// the shoulders. Each flaps in its own time, a few beats and then a short glide on level wings, bobs a
// little with each beat, and drifts loosely about in the flock. Their keyframes are made here from a
// seed, in the picture's own <style>, and run only when the player has not asked for reduced motion.
// The crossing itself (css/morning.css, m-crows) moves the whole flock. Only small transforms move.
function marshCrows(p) {
  let s = 47;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const f = (v) => v.toFixed(2);
  const WING = 'M0 -.7 C-3 -1.7 -7 -1.9 -10.4 -1.1 L-11.6 -.5 L-10.7 -.1 L-11.5 .4 L-10.5 .6 L-11 1.1 L-9.6 1.2 C-6.4 1.5 -3 1.7 0 1.3Z';
  const BODY = 'M-2.2 -.6 C-1.6 -1.7 1.4 -1.8 2.5 -1.1 C3.1 -1.5 4 -1.2 4.1 -.7 L5.2 -.4 L4 0 C3.6 .7 2.6 .9 1.6 1 C.4 1.2 -.8 1.1 -1.8 .9 L-4.6 1.9 L-4.9 .4 L-4.3 .1Z';
  const css = [];
  const birds = [[-900, 250, 1], [-846, 232, 0.9], [-958, 271, 0.84]].map(([x, y, k], i) => {
    const name = `${p}-crow${i}`;
    const beat = 0.34 + rnd() * 0.1;
    const beats = 4 + Math.floor(rnd() * 3);
    const glide = 0.6 + rnd() * 0.9;
    const cycle = beats * beat + glide;
    const pc = (t) => `${f((100 * t) / cycle)}%`;
    // A beat: from wings up, a quick downstroke, a slower upstroke; then the glide, wings level.
    const wing = [];
    const bob = [];
    for (let j = 0; j < beats; j++) {
      const t = j * beat;
      wing.push(`${pc(t)}{transform:rotate(30deg);animation-timing-function:ease-in}`, `${pc(t + beat * 0.42)}{transform:rotate(-26deg);animation-timing-function:ease-in-out}`);
      bob.push(`${pc(t)}{transform:translateY(.5px)}`, `${pc(t + beat * 0.42)}{transform:translateY(-.9px)}`);
    }
    wing.push(`${pc(beats * beat + 0.12)}{transform:rotate(4deg)}`, `${pc(cycle - 0.1)}{transform:rotate(2deg);animation-timing-function:ease-in}`, '100%{transform:rotate(30deg)}');
    bob.push(`${pc(beats * beat + 0.12)}{transform:translateY(0)}`, '100%{transform:translateY(.5px)}');
    // Drifting about in the flock: a slow loop through three points a few pixels off.
    const drift = Array.from({ length: 3 }, () => `translate(${f((rnd() - 0.5) * 22)}px,${f((rnd() - 0.5) * 14)}px)`);
    const delay = `-${f(rnd() * cycle)}s`;
    css.push(`@keyframes ${name}-wing{${wing.join('')}}`, `@keyframes ${name}-bob{${bob.join('')}}`,
      `@keyframes ${name}-drift{0%,100%{transform:none}33%{transform:${drift[0]}}66%{transform:${drift[1]}}}`,
      `.main-scene .${name}-wing{animation:${name}-wing ${f(cycle)}s linear ${delay} infinite}`,
      `.main-scene .${name}-bob{animation:${name}-bob ${f(cycle)}s linear ${delay} infinite}`,
      `.main-scene .${name}-drift{animation:${name}-drift ${f(9 + rnd() * 5)}s ease-in-out infinite}`);
    return `<g transform="translate(${x} ${y}) scale(${k})"><g class="${name}-drift"><g class="${name}-bob">
          <g class="${name}-wing"><path d="${WING}"/></g><g transform="scale(-1 1)"><g class="${name}-wing"><path d="${WING}"/></g></g>
          <path d="${BODY}"/>
        </g></g></g>`;
  });
  return `<style>@media (prefers-reduced-motion: no-preference){${css.join('')}}</style>${birds.join('')}`;
}

// A torn scrap of the inker's paper tape lying out on the marsh [R20.10]: a pale strip, a little
// twisted, a few ink marks on it, torn at both ends. `item` names it (data-gives), so it can go from
// the scene once it is taken (office/morning.js). Wet, it lies darker and half in the water.
function marshScrap(item, x, y, { len = 34, angle = 0, twist = 0.3, wet = false } = {}) {
  const n = marshNum;
  const h = 5.5;
  const c = Math.cos(twist);
  const top = `M0 0 L${len * 0.3} ${-h * c * 0.2} L${len * 0.62} ${h * 0.1} L${len} ${-h * 0.15}`;
  const edge = `L${len + 1.2} ${h * 0.4} L${len - 0.8} ${h * 0.7} L${len + 0.6} ${h * c} L${len * 0.62} ${h * (c + 0.1)} L${len * 0.3} ${h * c * 0.9} L0 ${h} L1.2 ${h * 0.6} L-0.8 ${h * 0.3}Z`;
  const marks = [[4, 3], [10, 1], [13.5, 3], [20, 1], [23.5, 1], [27, 3]].filter(([at]) => at < len - 3)
    .map(([at, w]) => `<rect x="${n(at)}" y="${n(h * 0.42)}" width="${n(w * 1.6)}" height="1.3" rx=".6"/>`).join('');
  return `<g class="scrap" data-gives="${item}" transform="translate(${n(x)} ${n(y)}) rotate(${n(angle)})">
        <path fill="#000" opacity=".22" transform="translate(1.5 2)" d="${top} ${edge}"/>
        <path fill="${wet ? '#c9c0a4' : '#efe8d2'}" d="${top} ${edge}"/>
        <g fill="#2a2d3a" opacity="${wet ? 0.55 : 0.8}">${marks}</g>
      </g>`;
}

// A page torn from his log, on the ground beside the boots with a stone on it [R20.10, design 21]: ruled
// paper with a red margin, a few lines of his hand, and the stone that keeps the wind off it.
function marshPage(x, y) {
  const n = marshNum;
  const lines = [6, 12, 18, 24, 30].map((dy, i) => `<path d="M9 ${dy} H${n(52 - (i % 2) * 7)}" fill="none" stroke="#2a2d3a" stroke-width="1.2" opacity=".62"/>`).join('');
  return `<g class="marsh-page"><g transform="translate(${n(x)} ${n(y)}) rotate(-7)">
        <path fill="#000" opacity=".25" transform="translate(2 3)" d="M0 0 H62 L60 41 H1Z"/>
        <path fill="#e9e1c8" d="M0 0 H62 L60 41 H1Z"/>
        <path d="M6 0 V41" fill="none" stroke="#a5453a" stroke-width=".9" opacity=".7"/>
        ${lines}
        <ellipse cx="44" cy="30" rx="10" ry="6.5" fill="#6d675c"/><ellipse cx="42" cy="28" rx="6" ry="3.2" fill="#8a8476" opacity=".7"/>
      </g></g>`;
}

function marshBirds(a, b, sag, n, colour, seed) {
  let s = seed;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const f = Math.max(0.35, Math.abs(a.x - b.x) / 300);
  return Array.from({ length: n }, (_, i) => {
    const t = (i + 0.6 + rnd() * 0.5) / (n + 0.6);
    const u = 1 - t;
    const x = u * u * b.tie.x + 2 * u * t * ((a.tie.x + b.tie.x) / 2) + t * t * a.tie.x;
    const y = u * u * b.tie.y + 2 * u * t * sag + t * t * a.tie.y;
    const flip = rnd() < 0.5 ? -1 : 1;
    return `<path fill="${colour}" transform="translate(${marshNum(x)} ${marshNum(y)}) scale(${(f * flip).toFixed(2)} ${f.toFixed(2)})" d="M-4 -1 q0 -4 4 -4.5 q2 -2.5 4 -.5 l2 .2 l-1.8 1 q.5 3 -3 4.4 q-2 .6 -4 .4 l-3.5 2z"/>`;
  }).join('');
}

// Out on the flats to the right, going into the fog: dead trees, each further off and fainter, a stunted
// willow on the dyke's bank nearer by, and scrub out beyond the causeway (many short twiggy stems fanned
// from one root over a low dark tuft). Grown by office/scenery.js (data-tree), from seeds, so they are the
// same every time. All of it lies behind the fog bank, so it fades the further right it is.
function marshScrub(p) {
  const trees = [
    { x: 1196, y: 627, length: 50, seed: 63, lean: 0.55, depth: 6, thin: 0.85, angle: 1.4, colour: '#3e3a2f' },
    { x: 1330, y: 611, length: 30, seed: 62, lean: -0.25, depth: 6, thin: 0.8, colour: '#4c493e' },
    { x: 1486, y: 598, length: 19, seed: 61, lean: 0.15, depth: 5, thin: 0.75, colour: '#5c594e' },
    // Back towards the station, a hawthorn bent by the wind on the causeway's far edge.
    { x: 196, y: 586, length: 20, seed: 64, lean: 0.7, depth: 6, thin: 0.8, angle: 1.25, colour: '#6a675c' },
  ];
  // The willow on the dyke's bank, nearer by: short, thick and leaning out over the water, its head a
  // tangle. It stands in front of the causeway, so it is drawn after it (`near`).
  const willow = { x: 1452, y: marshNum(marshNearEdge(1452) - 2), length: 30, seed: 67, lean: -0.6, depth: 7, thin: 1.1, angle: 1.75, colour: '#2e2b23' };
  const bushes = [[962, 664, 15, '#3a372e'], [1092, 646, 17, '#403d33'], [1238, 628, 13, '#4a473d'], [1392, 612, 12, '#56534a'], [1524, 600, 10, '#615e55'],
    [-420, 571, 8, '#86837a'], [136, 580, 7, '#7c796e'], [404, 608, 9, '#706d62']];
  const tree = ({ colour, ...t }) => `<g fill="none" stroke="${colour}" stroke-linecap="round" data-tree='${JSON.stringify(t)}'></g>`;
  const bush = ([x, y, size, colour], i) => {
    const stems = Array.from({ length: 9 }, (_, k) => ({
      x: x + (k - 4) * size * 0.18, y, length: size * (0.55 + ((k * 37 + i * 11) % 10) / 22), angle: 0.95 + k * 0.15,
      seed: 90 + i * 9 + k, lean: 0, depth: 4, thin: 0.4,
    }));
    return `<path fill="${colour}" opacity=".85" d="M${x - size * 1.1} ${y} q${size * 0.2} ${-size * 0.45} ${size * 0.6} ${-size * 0.4} q${size * 0.4} ${-size * 0.5} ${size * 0.8} ${-size * 0.2} q${size * 0.5} ${-size * 0.3} ${size * 0.8} ${size * 0.2} q${size * 0.3} ${size * 0.1} ${size * 0.3} ${size * 0.4}z"/>
      <g fill="none" stroke="${colour}" stroke-linecap="round" data-tree='${JSON.stringify(stems)}'></g>`;
  };
  // The willow has an id, so the water can show it again, upside down (marshScene).
  const { colour, ...w } = willow;
  const near = `<g id="${p}-willow" fill="none" stroke="${colour}" stroke-linecap="round" data-tree='${JSON.stringify(w)}'></g>`;
  return { far: trees.map(tree).join('') + bushes.map(bush).join(''), near, willowAt: w };
}

// The epilogue's marker at the ninth pole's foot [R20.11]: there is no grave, for there is no body, so
// the operator has made a cross of the broken tenth pole's old crossarm, its pin holes still in it, and
// stood it in a little cairn. The photograph from behind the clock (Vane standing, M. laughing) hangs
// on it in a small black frame, bound on with a twist of telegraph wire, and the last Michaelmas daisies
// stand in a jam jar at its foot, with a few laid down on the stones. Drawn about its foot at (0, 0).
function marshMarker() {
  const daisy = (x, y, r = 3.2) => {
    const petals = Array.from({ length: 8 }, (_, i) => `<ellipse cx="0" cy="${marshNum(-r * 0.62)}" rx="${marshNum(r * 0.26)}" ry="${marshNum(r * 0.5)}" transform="rotate(${i * 45})"/>`).join('');
    return `<g transform="translate(${x} ${y})"><g fill="#a58fcf">${petals}</g><circle r="${marshNum(r * 0.32)}" fill="#e2c34a"/></g>`;
  };
  const stems = [[-23, -15, -30, -33], [-21, -15, -20, -38], [-19, -15, -12, -31], [-22, -15, -26, -24], [-20, -15, -16, -25]];
  return `
    <!-- Its shadow, and the cairn it stands in. -->
    <ellipse cx="6" cy="2" rx="40" ry="5" fill="#2a2418" opacity=".45"/>
    <g stroke="#4a463c" stroke-width=".8">
      <ellipse cx="-14" cy="-1" rx="9" ry="5.4" fill="#8c887a"/><ellipse cx="13" cy="-.5" rx="10" ry="5.6" fill="#7c786a"/>
      <ellipse cx="0" cy="1" rx="8" ry="4.6" fill="#9a968a"/><ellipse cx="-5" cy="-6" rx="7" ry="4.4" fill="#86826f"/>
      <ellipse cx="8" cy="-6.5" rx="6.4" ry="4" fill="#948f80"/><ellipse cx="24" cy="1.5" rx="5.4" ry="3.4" fill="#706c60"/>
    </g>
    <!-- The cross: the upright and the bar, both cut from the old crossarm, grey with weather. -->
    <g stroke="#3a3127" stroke-width="1">
      <path fill="#7a6e5c" d="M-4.6 -8 L-4.2 -106 H4.2 L4.6 -8Z"/>
      <path fill="#857864" d="M-31 -84 H31 V-76 H-31Z"/>
    </g>
    <g fill="none" stroke="#5e5446" stroke-width=".6" opacity=".7"><path d="M-1.6 -10 V-104"/><path d="M1.8 -12 V-100"/><path d="M-29 -80.6 H29"/></g>
    <g fill="#2e261e"><circle cx="0" cy="-97" r="1.4"/><circle cx="-23" cy="-80" r="1.4"/><circle cx="23" cy="-80" r="1.4"/><circle cx="0" cy="-30" r="1.4"/></g>
    <!-- Telegraph wire wound round the crossing, and on down to hold the frame. -->
    <g fill="none" stroke="#56585a" stroke-width=".9" stroke-linecap="round">
      <path d="M-5.6 -85 L5.6 -75 M-5.6 -82 L5.6 -72.5 M-5.6 -78.5 L5.6 -86.5 M-5.6 -75.5 L5.6 -83.6"/>
      <path d="M-6 -60.6 Q-6.4 -68 -3.6 -73.6 M6 -60.6 Q6.4 -68 3.6 -73.6"/>
    </g>
    <!-- The photograph in its frame: sepia, a man standing, a woman seated beside a little table. -->
    <g transform="rotate(-3 0 -50)">
      <rect x="-9.5" y="-62" width="19" height="25" rx="1" fill="#17130f"/>
      <rect x="-7.4" y="-59.8" width="14.8" height="20.6" fill="#b89c70"/>
      <path fill="#5a4630" d="M-4.6 -39.2 V-49 q0 -3 1.6 -3.4 q-1.6 -1.6 0 -3.4 q1.8 -.8 2.4 1.2 q-.4 1.6 -1.4 2.2 q1.8 .4 1.8 3.4 V-39.2Z"/>
      <path fill="#7a6248" d="M0 -39.2 q.4 -5.6 2.6 -6.4 q-1.4 -1.6 .2 -3.2 q1.8 -.6 2.2 1.2 q-.2 1.4 -1.2 2 q2.6 1 2.2 6.4Z"/>
      <path fill="#d8c8a2" d="M2.6 -44.4 h4 v1 h-4z"/>
      <path fill="none" stroke="#fff" stroke-width=".7" opacity=".45" d="M-6 -42 L3 -58"/>
    </g>
    <!-- The jam jar of Michaelmas daisies, and a few laid down on the stones. -->
    <g fill="none" stroke="#4e6a3a" stroke-width=".9" stroke-linecap="round">${stems.map(([x0, y0, x1, y1]) => `<path d="M${x0} ${y0} Q${(x0 + x1) / 2 + 1.5} ${(y0 + y1) / 2} ${x1} ${y1}"/>`).join('')}
      <path d="M6 -3 Q14 -6 22 -5 M8 -1 Q16 -2 25 1"/></g>
    <path fill="#c9d6d0" fill-opacity=".45" stroke="#e4ece6" stroke-width=".8" d="M-27 -16 H-14 L-14.6 -1 Q-20.5 1 -26.4 -1Z"/>
    <path fill="none" stroke="#fff" stroke-width=".7" opacity=".5" d="M-24.6 -13 V-4"/>
    ${stems.map(([, , x, y]) => daisy(x, y)).join('')}${daisy(22.6, -5.6, 2.8)}${daisy(25.6, .6, 2.8)}`;
}

// `mended` (the epilogue's mile nine [R20.11]): the same causeway on the fourteenth of November, a clear
// cold day with a little mist left. The linesman has been: the tenth pole stands again, the wire runs on,
// and the starlings sit the whole line, the last span too. Vane's things are gone, and at the ninth
// pole's foot is the marker the operator made him (marshMarker).
export const marshScene = (p = 'mm', { mended = false } = {}) => {
  const scrub = marshScrub(p);
  // The causeway: its far edge, and on the right its near edge above the dyke.
  // Well past the frame on every side, so a screen of another shape sees the marsh go on, not its edges.
  const xs = Array.from({ length: 165 }, (_, i) => -840 + i * 20);
  const far = xs.map((x) => `${x} ${marshNum(marshFarEdge(x))}`).join(' L');
  // The bank's edge, closely enough to follow its wavering.
  const nearXs = Array.from({ length: 271 }, (_, i) => 820 + i * 6);
  const near = nearXs.map((x) => `${x} ${marshNum(marshNearEdge(x))}`).join(' L');
  const causeway = `M${far} L2440 1300 L-840 1300Z`;
  const dyke = `M820 1300 L${near} L2440 1300Z`;
  // The poles and the one wire from each to the next; the ninth is drawn on its own, nearer.
  const poles = MARSH_POLES.map((pole) => ({ ...pole, ...marshPole(pole, pole.k === 9 ? '#2e2218' : marshFogged(pole.k)) }));
  const far9 = poles.slice(1);
  const ninth = poles[0];
  const spans = poles.slice(0, -1).map((a, i) => {
    const b = poles[i + 1];
    const sag = (a.tie.y + b.tie.y) / 2 + Math.abs(a.tie.x - b.tie.x) * 0.09;
    return `<path class="wire-span" stroke="${marshFogged(b.k)}" d="M${marshNum(b.tie.x)} ${marshNum(b.tie.y)} Q${marshNum((a.tie.x + b.tie.x) / 2)} ${marshNum(sag)} ${marshNum(a.tie.x)} ${marshNum(a.tie.y)}"/>`;
  }).join('');
  // Starlings on the wire all the way back to the eighth pole; on the last span, to the ninth, none.
  const birds = poles.slice(1, 4).map((a, i) => {
    const b = poles[i + 2];
    const sag = (a.tie.y + b.tie.y) / 2 + Math.abs(a.tie.x - b.tie.x) * 0.09;
    return `<g class="starlings">${marshBirds(a, b, sag, [5, 4, 3][i], marshFogged(b.k + 0.5), 40 + i)}</g>`;
  }).join('');
  const t = ninth.tie;
  const lastSpanSag = (ninth.tie.y + poles[1].tie.y) / 2 + Math.abs(ninth.tie.x - poles[1].tie.x) * 0.09;
  // A tenth and an eleventh pole, on the causeway's far edge to the right, in the fog. Above, the tenth
  // is snapped two-fifths up and its top bowed over to the ground, the wire dragged down with it; the
  // eleventh is lost in the fog. The still water shows them both standing whole all the same, each
  // mirrored about the water's level at its distance (a little below the causeway's top), straight below
  // where it stands [R20.10].
  const phantoms = [1260, 1560].map((x) => {
    const y = marshFarEdge(x);
    const h = 3.25 * (y - MARSH_HORIZON);
    return { x, y, h, tie: { x: x + h * 0.2 * 0.62, y: y - h * 0.94 - h * 0.025 } };
  });
  const sagY = (a, b) => (a.y + b.y) / 2 + Math.abs(a.x - b.x) * 0.09;
  const beyond = { x: 2100, y: phantoms[1].tie.y + 70 };
  const wireOn = [t, phantoms[0].tie, phantoms[1].tie, beyond];
  // Mended: the tenth and eleventh stand on the causeway as the water always showed them, the wire tied
  // on, and the birds back on the last span and the next.
  const standing = phantoms.map((ph, i) => marshPole(ph, marshFogged(8.4 - i * 0.8)).body).join('');
  const wireMended = wireOn.slice(0, -1).map((a, i) => {
    const b = wireOn[i + 1];
    return `M${marshNum(a.x)} ${marshNum(a.y)} Q${marshNum((a.x + b.x) / 2)} ${marshNum(sagY(a, b))} ${marshNum(b.x)} ${marshNum(b.y)}`;
  }).join(' ');
  const birdsBack = `<g class="starlings">${marshBirds(ninth, poles[1], lastSpanSag, 7, marshFogged(8.7), 48)}</g>
      <g class="starlings">${marshBirds(phantoms[0], ninth, sagY(t, phantoms[0].tie), 5, marshFogged(8.4), 49)}</g>`;
  // The broken tenth: the stump with a splintered top, and the top half still hanging on by its
  // splinters, turned 120 degrees about the break so its cross-arm lies by the ground.
  const broken = (() => {
    const { x, y, h } = phantoms[0];
    const w = h / 34;
    const snap = y - h * 0.4;
    const turn = 120;
    const a = (turn * Math.PI) / 180;
    const turned = ([px, py]) => {
      const [vx, vy] = [px - x, py - snap];
      return { x: x + vx * Math.cos(a) - vy * Math.sin(a), y: snap + vx * Math.sin(a) + vy * Math.cos(a) };
    };
    const n = marshNum;
    const jag = (sign) => [[-0.5, 0.6], [-0.2, 2.2], [0.05, 0.4], [0.3, 1.6], [0.5, 0.2]]
      .map(([u, d]) => `${n(x + u * w)} ${n(snap - sign * d * w)}`).join(' L');
    const top = { x: phantoms[0].tie.x, y: phantoms[0].tie.y };
    const arm = y - h * 0.94;
    const span = h * 0.2;
    const fill = marshFogged(8.4);
    return {
      tie: turned([top.x, top.y]),
      body: `<path fill="${fill}" d="M${n(x - w / 2)} ${n(y)} L${n(x - w * 0.46)} ${n(snap)} L${jag(1)} L${n(x + w * 0.46)} ${n(snap)} L${n(x + w / 2)} ${n(y)}Z"/>
        <g transform="rotate(${turn} ${n(x)} ${n(snap)})" fill="${fill}">
          <path d="M${n(x - w * 0.46)} ${n(snap)} L${n(x - w * 0.4)} ${n(y - h)} H${n(x + w * 0.4)} L${n(x + w * 0.46)} ${n(snap)} L${jag(-1).split(' L').reverse().join(' L')}Z"/>
          <rect x="${n(x - span)}" y="${n(arm)}" width="${n(span * 2)}" height="${n(Math.max(1, h * 0.016))}"/>
          <rect x="${n(top.x - w * 0.35)}" y="${n(top.y)}" width="${n(w * 0.7)}" height="${n(arm - top.y)}"/>
        </g>`,
    };
  })();
  // The wire above: from the ninth down to the fallen insulator, then along the ground into the fog.
  const fallen = broken.tie;
  // A scrap of the tape snagged on the fallen wire, near the insulator, hanging down in the wind.
  const snag = (() => {
    const u = 0.86;
    const c = { x: (t.x + fallen.x) / 2, y: (t.y + fallen.y) / 2 + 30 };
    return { x: (1 - u) ** 2 * t.x + 2 * (1 - u) * u * c.x + u * u * fallen.x, y: (1 - u) ** 2 * t.y + 2 * (1 - u) * u * c.y + u * u * fallen.y };
  })();
  const wireAbove = `M${marshNum(t.x)} ${marshNum(t.y)} Q${marshNum((t.x + fallen.x) / 2)} ${marshNum((t.y + fallen.y) / 2 + 30)} ${marshNum(fallen.x)} ${marshNum(fallen.y)}`
    + ` Q${marshNum(fallen.x + 140)} ${marshNum(fallen.y + 4)} ${marshNum(fallen.x + 360)} ${marshNum(marshFarEdge(fallen.x + 360) - 3)}`;
  const level = (x) => marshFarEdge(x) + 10;
  const mirrorY = (x, y) => 2 * level(x) - y;
  const mirroredWire = wireOn.slice(0, -1).map((a, i) => {
    const b = wireOn[i + 1];
    const c = { x: (a.x + b.x) / 2, y: sagY(a, b) };
    return Array.from({ length: 41 }, (_, k) => {
      const u = k / 40;
      const x = (1 - u) ** 2 * a.x + 2 * (1 - u) * u * c.x + u * u * b.x;
      const y = (1 - u) ** 2 * a.y + 2 * (1 - u) * u * c.y + u * u * b.y;
      return `${marshNum(x)} ${marshNum(mirrorY(x, y))}`;
    }).join(' L');
  }).map((d) => `M${d}`).join(' ');
  const mirroredPoles = phantoms.map(({ x, y, h, tie }) => {
    const w = h / 34;
    const top = mirrorY(x, y - h);
    const base = mirrorY(x, y);
    const arm = mirrorY(x, y - h * 0.94);
    const span = h * 0.2;
    return `<path d="M${marshNum(x - w / 2)} ${marshNum(base)} L${marshNum(x - w * 0.4)} ${marshNum(top)} H${marshNum(x + w * 0.4)} L${marshNum(x + w / 2)} ${marshNum(base)}Z"/>
      <rect x="${marshNum(x - span)}" y="${marshNum(arm)}" width="${marshNum(span * 2)}" height="${marshNum(Math.max(1, h * 0.016))}"/>
      <rect x="${marshNum(tie.x - w * 0.35)}" y="${marshNum(arm)}" width="${marshNum(w * 0.7)}" height="${marshNum(mirrorY(x, tie.y) - arm)}"/>`;
  }).join('');
  // The water's face: short wavering ripples, closer together and smaller the further off; a little
  // duckweed along the bank; reeds in clumps at the water's edge. From seeds, the same every time.
  let rs = 17;
  const rr = () => { rs = (rs * 16807) % 2147483647; return rs / 2147483647; };
  const ripples = [[], []]; // faint and fainter
  for (let y = 590; y < 1280; y += 4 + (y - MARSH_HORIZON) * 0.05 + rr() * 6) {
    const d = (y - MARSH_HORIZON) / 200;
    for (let k = 0, n = 3 + Math.floor(rr() * 4); k < n; k++) {
      const x = 820 + rr() * 1600;
      const dy = (rr() - 0.5) * 3 * d;
      if (y + dy < marshNearEdge(x) + 5 * d) continue;
      const len = (5 + rr() * rr() * 46) * d;
      const lift = (rr() - 0.5) * 1.6 * d;
      ripples[rr() < 0.6 ? 1 : 0].push(`M${marshNum(x)} ${marshNum(y + dy)} q${marshNum(len / 2)} ${marshNum(-0.9 * d + lift)} ${marshNum(len)} ${marshNum(lift)}`);
    }
  }
  // The bank's pale wet rim, in pieces where the mud lies wet, broken where it has dried.
  const rim = [];
  let piece = [];
  for (const x of nearXs) {
    const wet = Math.sin(x / 23) + Math.sin(x / 9.1 + 2) * 0.6 + Math.sin(x / 57 + 1) * 0.5;
    if (wet > -0.35) piece.push(`${x} ${marshNum(marshNearEdge(x) - 0.6)}`);
    else if (piece.length) { if (piece.length > 1) rim.push(`M${piece.join(' L')}`); piece = []; }
  }
  if (piece.length > 1) rim.push(`M${piece.join(' L')}`);
  // Duckweed in small drifts against the bank: a few specks to a drift, flat on the water.
  const weed = Array.from({ length: 14 }, () => {
    const x0 = 860 + rr() * 1400;
    const edge = marshNearEdge(x0);
    const d = (edge - MARSH_HORIZON) / 200;
    return Array.from({ length: 6 + Math.floor(rr() * 8) }, () => {
      const x = x0 + (rr() - 0.5) * 40 * d;
      const rx = (1.2 + rr() * 3.5) * d;
      return `<ellipse cx="${marshNum(x)}" cy="${marshNum(marshNearEdge(x) + (2 + rr() * 9) * d)}" rx="${marshNum(rx)}" ry="${marshNum(Math.max(0.5, rx * 0.35))}"/>`;
    }).join('');
  }).join('');
  const bankReeds = [1132, 1344, 1566, 1724, 1960, 2200].map((x, i) => {
    const base = marshNearEdge(x) + 2;
    const d = (base - MARSH_HORIZON) / 200;
    return { x: [marshNum(x - 30 * d), marshNum(x + 30 * d)], base: marshNum(base), h: [marshNum(6 * d), marshNum(24 * d)], n: 16, seed: 120 + i, cattail: 0.2 };
  });
  const wl = scrub.willowAt.y + 3;
  // Mile post 8 at the eighth pole's foot, back towards the station; the causeway's turf, ruts and
  // clutter (marshGround).
  const ground = marshGround();
  const eighth = MARSH_POLES.find((pole) => pole.k === 8);
  const post8 = `<g class="milepost-8" transform="translate(${marshNum(eighth.x)} ${marshNum(eighth.y)}) scale(${marshNum(eighth.h / ninth.h)}) translate(-780 -712)">
        <path fill="#b9b5a6" stroke="#77715f" stroke-width="2" d="M812 724 V666 l16 -9 l16 9 V724z"/>
        <text x="828" y="708" text-anchor="middle" font-family="IM Fell English SC, serif" font-size="34" fill="#4e483c">8</text>
      </g>`;
  // Iron steps up the ninth pole, one each side in turn; the watch hangs from the one at 392.
  const steps = [650, 610, 570, 530, 490, 450, 392].map((y, i) => `<rect x="${i % 2 ? 788 : 762}" y="${y}" width="10" height="3.4" rx="1"/>`).join('');

  return `
  <svg class="slide${mended ? ' mended' : ''}" data-scene="marsh" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" style="--focus: 780px 520px">
    <defs>
      <linearGradient id="${p}-sky" x1="0" y1="0" x2="0" y2="900" gradientUnits="userSpaceOnUse">
        ${mended ? '<stop offset="0" stop-color="#8e9aa2"/><stop offset=".35" stop-color="#b4bab6"/><stop offset=".6" stop-color="#d6d2c2"/>'
    : '<stop offset="0" stop-color="#8f9490"/><stop offset=".35" stop-color="#aeb0a8"/><stop offset=".6" stop-color="#c8c6ba"/>'}
      </linearGradient>
      <linearGradient id="${p}-flats" x1="0" y1="${MARSH_HORIZON}" x2="0" y2="760" gradientUnits="userSpaceOnUse">
        <stop offset="0" stop-color="#8e8a78"/><stop offset=".5" stop-color="#6e6a56"/><stop offset="1" stop-color="#4e4a3a"/>
      </linearGradient>
      <linearGradient id="${p}-track" x1="0" y1="600" x2="0" y2="900" gradientUnits="userSpaceOnUse">
        <stop offset="0" stop-color="#7c745c"/><stop offset=".4" stop-color="#5e563f"/><stop offset="1" stop-color="#3c3626"/>
      </linearGradient>
      <linearGradient id="${p}-water" x1="0" y1="600" x2="0" y2="900" gradientUnits="userSpaceOnUse">
        <stop offset="0" stop-color="#8a8576"/><stop offset=".3" stop-color="#5a4a36"/><stop offset="1" stop-color="#33281c"/>
      </linearGradient>
      <!-- The wire fades into the fog after the ninth pole, past the broken tenth. -->
      <linearGradient id="${p}-wire-fade" x1="${marshNum(t.x)}" y1="0" x2="1720" y2="0" gradientUnits="userSpaceOnUse">
        <stop offset="0" stop-color="#2a2420"/><stop offset=".55" stop-color="#2a2420" stop-opacity=".5"/><stop offset="1" stop-color="#2a2420" stop-opacity="0"/>
      </linearGradient>
      <radialGradient id="${p}-bank" cx="1480" cy="520" r="640" gradientUnits="userSpaceOnUse" gradientTransform="translate(1480 520) scale(1 .42) translate(-1480 -520)">
        <stop offset="0" stop-color="#cfcdc2" stop-opacity=".97"/><stop offset=".5" stop-color="#cfcdc2" stop-opacity=".75"/><stop offset="1" stop-color="#cfcdc2" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="${p}-beyond" x1="1600" y1="0" x2="2150" y2="0" gradientUnits="userSpaceOnUse">
        <stop offset="0" stop-color="#cfcdc2" stop-opacity="0"/><stop offset="1" stop-color="#cfcdc2" stop-opacity=".85"/>
      </linearGradient>
      <filter id="${p}-blur" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="14"/></filter>
      <!-- The dyke's still water, and the faint ripple that runs over what it shows. -->
      <clipPath id="${p}-dyke"><path d="${dyke}"/></clipPath>
      <filter id="${p}-ripple" x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence type="fractalNoise" baseFrequency=".004 .09" numOctaves="2" seed="4"/>
        <feDisplacementMap in="SourceGraphic" scale="7" xChannelSelector="R" yChannelSelector="G"/>
      </filter>
      <filter id="${p}-cloud" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency=".0018 .008" numOctaves="4" seed="11"/>
        <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1.6 0 0 0 -.6"/>
        <feComposite in="SourceGraphic" operator="in"/>
      </filter>
    </defs>
    <g class="camera">
      <rect x="-840" y="-500" width="3280" height="1800" fill="url(#${p}-sky)"/>
      ${mended ? `<!-- A low winter sun, pale through the cloud. -->
      <ellipse cx="300" cy="440" rx="260" ry="120" fill="#f0e6c8" opacity=".35" filter="url(#${p}-blur)"/>
      <circle cx="300" cy="440" r="26" fill="#f6efd8" opacity=".75" filter="url(#${p}-blur)"/>` : ''}
      <g class="clouds"><rect x="-1000" y="-500" width="3600" height="1020" fill="#7d817e" filter="url(#${p}-cloud)" opacity="${mended ? '.45' : '.7'}"/></g>
      <!-- Now and then three crows cross far off, from the station side (css/morning.css). -->
      <g class="marsh-crows" fill="#3a3a36">${marshCrows(p)}</g>
      <!-- The far side of the marsh, hardly there: a low bank and a few bare trees. -->
      <path fill="#a6a496" d="M-840 ${MARSH_HORIZON + 6} Q-400 ${MARSH_HORIZON - 2} -40 ${MARSH_HORIZON + 8} Q200 ${MARSH_HORIZON - 4} 420 ${MARSH_HORIZON + 2} Q700 ${MARSH_HORIZON - 6} 980 ${MARSH_HORIZON + 3} Q1300 ${MARSH_HORIZON - 3} 1640 ${MARSH_HORIZON + 4} Q2000 ${MARSH_HORIZON - 2} 2440 ${MARSH_HORIZON + 5} V600 H-840Z"/>
      <!-- The last town, the one the train passed, far off on the horizon: too far to be any help. -->
      <g class="far-town" fill="#93918a" transform="translate(560 ${MARSH_HORIZON + 4}) scale(.5) translate(-380 -470)">
        <path d="M380 470 V456 h12 l8 -8 l8 8 v-4 h16 v-10 l9 -7 l9 7 v12 h12 v-16 h5 v-6 h5 v6 h2 v16 h22 l8 -8 l8 8 v-4 h18 v14 h14 l10 -6 l10 6 V470Z"/>
        <path d="M520 466 V426 h11 V466Z"/><path d="M519 426 l6.5 -26 l6.5 26z"/>
        <path fill="none" stroke="#a8a69c" stroke-width="3" opacity=".7" d="M454 434 c-4 -10 6 -14 2 -24 c-3 -8 4 -12 10 -16"/>
      </g>
      <g fill="none" stroke="#9c9a8c" stroke-linecap="round" data-tree='[{"x": 300, "y": 548, "length": 14, "seed": 31, "lean": -0.2, "depth": 5, "thin": 0.8}, {"x": 590, "y": 546, "length": 11, "seed": 32, "lean": 0.1, "depth": 5, "thin": 0.8}]'></g>
      <ellipse class="fog fog-far" cx="800" cy="${MARSH_HORIZON + 10}" rx="1800" ry="22" fill="#cbc9bd" opacity=".8" filter="url(#${p}-blur)"/>
      <path fill="url(#${p}-flats)" d="M-840 ${MARSH_HORIZON + 6} C300 ${MARSH_HORIZON + 2} 900 ${MARSH_HORIZON + 8} 2440 ${MARSH_HORIZON + 4} V1300 H-840Z"/>
      <!-- Pools of still water out on the flats, holding the grey sky. -->
      <g fill="#a4a396" opacity=".55">
        <path d="M120 566 C220 562 330 566 380 570 C300 574 200 574 120 566Z"/>
        <path d="M560 580 C660 574 760 578 820 584 C720 590 620 590 560 580Z"/>
        <path d="M1040 572 C1140 566 1260 570 1320 576 C1220 582 1100 582 1040 572Z"/>
      </g>
      <g class="reeds reeds-far" fill="#6c6856" data-reeds='[{"x": [-820, 760], "base": 600, "h": [3, 9], "n": 240, "seed": 71, "depth": 40}, {"x": [820, 2420], "base": 598, "h": [3, 9], "n": 200, "seed": 72, "depth": 30}]'></g>
      <!-- A heron far off in the fog, standing in the water, quite still; when the tape is read it lifts
           off and flies away into the fog (css/morning.css, .heron-off). -->
      <g class="heron">
        <!-- Standing in the edge of the pool, hunched, neck drawn in, its dagger bill out; its reflection
             under it in the water. -->
        <g class="heron-stand" transform="translate(1062 577)">
          <g transform="translate(0 2) scale(1 -.6)" opacity=".22">
            <path fill="#8a8a80" d="M-13 -25 C-9 -31 3 -39 11 -37 C15 -35 13 -29 7 -27 C1 -23 -7 -21 -13 -25Z"/>
            <path fill="none" stroke="#8a8a80" stroke-width="1.2" d="M-1 0 L0 -24 M3 0 L3 -24"/>
          </g>
          <path fill="none" stroke="#a6a498" stroke-width=".8" opacity=".6" d="M-12 1.5 h28"/>
          <path fill="none" stroke="#7a7a72" stroke-width="1.1" d="M-1 0 L0 -24 M3 0 L3 -24"/>
          <path fill="#8a8a80" d="M-13 -25 C-9 -31 3 -39 11 -37 C15 -35 13 -29 7 -27 C1 -23 -7 -21 -13 -25Z"/>
          <path fill="#76766e" d="M-13 -25 C-8 -29 0 -33 7 -33 C4 -29 -2 -25 -13 -25Z"/>
          <path fill="none" stroke="#9c9b91" stroke-width="3.2" stroke-linecap="round" d="M10 -35 C14 -39 8 -42 11 -47"/>
          <ellipse cx="12" cy="-48.5" rx="3.2" ry="2.6" fill="#9c9b91"/>
          <path fill="none" stroke="#5e5e58" stroke-width=".9" stroke-linecap="round" d="M9.8 -48.4 q-3.6 .8 -6.8 3"/>
          <path fill="#a49c78" d="M14.6 -49.4 L23 -47.6 L14.6 -47.4Z"/>
          <path fill="#6a6a62" d="M9 -34 q1 4 -1 8 q-2 -4 1 -8z"/>
        </g>
        <!-- In flight: neck drawn back into its shoulders, the pouch of it under the bill, long broad
             wings with dark tips, the far one behind the body; the legs hang at the jump and then fold
             back to trail (css/morning.css). Each wing pivots at its shoulder. -->
        <g transform="translate(1062 552)"><g class="heron-fly" fill="#8a8a80"><g class="heron-bob">
          <g transform="translate(1 -1.8) scale(.86)"><g class="heron-wing heron-wing-far"><path fill="#66665f" d="${MARSH_HERON_WING}"/></g></g>
          <g transform="translate(-10 .8)"><g class="heron-legs"><path fill="none" stroke="#7a7a72" stroke-width="1" stroke-linecap="round" d="M0 0 L-16 1.2 M.5 .9 L-15 3 M-16 1.2 l-2.4 -.8 M-15 3 l-2.4 .2"/></g></g>
          <path d="M-12 0 C-7 -4 5 -4.6 10 -2.6 C13 -1.5 13.5 1.6 10.4 2.6 C4 4 -6 3 -12 0Z"/>
          <path fill="#7e7e76" d="M7.5 1.4 C10 5 14 5.2 15.2 2.2 C15.4 .4 13.4 -.6 11.4 -.8Z"/>
          <path fill="#9c9b91" d="M11.6 -2.4 C14.6 -4.8 17.8 -3.2 17.6 -.8 L26 .6 L17 1.6 C15 2.2 12.8 1 11.6 -2.4Z"/>
          <g transform="translate(2.5 -2)"><g class="heron-wing heron-wing-near"><path fill="#7e7e76" d="${MARSH_HERON_WING}"/><path fill="#55554f" d="${MARSH_HERON_TIP}"/></g></g>
        </g></g></g>
      </g>
      <g class="marsh-scrub">${scrub.far}</g>
      <!-- The line of poles, back towards the station, each fainter in the fog. -->
      <g class="far-poles">${far9.map((pole) => `<g class="far-pole">${pole.body}</g>`).join('')}</g>
      ${mended ? `<!-- The tenth and eleventh poles, standing again. -->
      <g class="mended-poles">${standing}</g>` : ''}
      <g class="marsh-wire" fill="none" stroke-width="1.6">${spans}
        <path class="wire-span" stroke="url(#${p}-wire-fade)" d="${mended ? wireMended : wireAbove}"/>
      </g>
      ${mended ? birdsBack : `<!-- The tenth pole, snapped, its top bowed over to the ground. -->
      <g class="broken-pole">${broken.body}</g>
      ${marshScrap('tape2', snag.x, snag.y, { len: 26, angle: 74, twist: 0.9 })}`}
      ${birds}
      <ellipse class="fog fog-mid" cx="360" cy="618" rx="700" ry="26" fill="#c2c0b4" opacity=".55" filter="url(#${p}-blur)"/>
      <!-- The causeway, and the dyke along its near side. -->
      <path fill="url(#${p}-track)" d="${causeway}"/>
      <path fill="none" stroke="#8e866c" stroke-width="2" opacity=".5" d="M${far}"/>
      <!-- The causeway's top: the cart track's ruts with rain in them, the turf, the clutter in the grass,
           bog cotton, and mile post 8 back at the eighth pole. -->
      <g class="ruts">${ground.ruts}</g>
      <g class="turf">${ground.turf}</g>
      <g class="clutter">${ground.clutter}</g>
      <g class="bog-cotton" fill="#e4e2d8" stroke="#5a5646" stroke-width=".8">${ground.cotton}</g>
      ${post8}
      <path fill="url(#${p}-water)" d="${dyke}"/>
      <g clip-path="url(#${p}-dyke)">
        <!-- In the still water the tenth pole stands whole, the wire tied on, and an eleventh beyond. -->
        <g class="tenth-pole" filter="url(#${p}-ripple)">
          <g fill="#261f16" opacity=".7">${mirroredPoles}</g>
          <path fill="none" stroke="#2e261c" stroke-width="1.5" opacity=".7" d="${mirroredWire}"/>
          <!-- The willow on the bank, upside down in the water. -->
          <use href="#${p}-willow" opacity=".3" transform="translate(0 ${marshNum(2 * wl)}) scale(1 -1)"/>
        </g>
        <path fill="none" stroke="#b4b1a3" stroke-width="1.1" stroke-linecap="round" opacity=".3" d="${ripples[0].join(' ')}"/>
        <path fill="none" stroke="#b4b1a3" stroke-width=".9" stroke-linecap="round" opacity=".16" d="${ripples[1].join(' ')}"/>
        <g fill="#454428" opacity=".55">${weed}</g>
      </g>
      <!-- The bank: trodden mud along the water, and a pale wet rim, broken here and there. -->
      <path fill="none" stroke="#3a3023" stroke-width="7" stroke-linejoin="round" opacity=".45" d="M${near}"/>
      <path fill="none" stroke="#a9a698" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" opacity=".42" d="${rim.join(' ')}"/>
      <g class="reeds reeds-bank" fill="#3a3528" data-reeds='${JSON.stringify(bankReeds)}'></g>
      <g class="marsh-willow">${scrub.near}</g>
      ${mended ? '' : `<g class="footprints">${marshFootprints()}</g>`}
      <!-- The ninth pole: its steps, the wire tied on, and the mile post at its foot. -->
      <g class="ninth-pole">
        ${ninth.body}
        <g fill="#241a12">${steps}</g>
        <g class="milepost">
          <path fill="#dcd7c6" stroke="#5a5446" stroke-width="1.5" d="M812 724 V666 l16 -9 l16 9 V724z"/>
          <text x="828" y="708" text-anchor="middle" font-family="IM Fell English SC, serif" font-size="34" fill="#1e1a16">9</text>
        </g>
      </g>
      ${mended ? `<!-- The marker the operator made him, where the test set stood. -->
      <g class="marsh-marker" transform="translate(706 756) scale(1.55)">${marshMarker()}</g>` : `${marshDraw('marsh-watch', 'watch', p, 752, 386, 84, 70)}
      <!-- The test set at the pole's foot, its leads up the pole to the wire, its tape over the grass. -->
      <path fill="none" stroke="#1e1a16" stroke-width="1.1" d="M752 700 C768 600 774 400 ${marshNum(t.x - 2)} ${marshNum(t.y + 6)} M756 702 C772 600 778 400 ${marshNum(t.x + 2)} ${marshNum(t.y + 6)}"/>
      ${marshDraw('marsh-testset', 'testset', p, 650, 686, 118, 83)}
      <path fill="none" stroke="#e4dcc4" stroke-width="5" opacity=".9" d="M768 764 C800 782 760 800 812 812 C860 822 880 806 910 824"/>
      ${marshDraw('marsh-boots', 'boots', p, 950, 748, 146, 100, { ground: false })}
      ${marshPage(1116, 796)}
      ${marshDraw('marsh-lantern', 'lantern', p, 160, 762, 170, 116)}
      <!-- The rest of the tape, torn off and blown along the causeway: in the reeds by the lantern, and at
           the water's edge by the boots (the third hangs on the broken pole's wire). -->
      ${marshScrap('tape1', 292, 790, { len: 40, angle: -18, twist: 0.5 })}
      ${marshScrap('tape3', 1052, 822, { len: 38, angle: 8, twist: 0.2, wet: true })}`}
      <!-- The fog bank on the right that the wire and the causeway go into, and a low fog over the dyke. -->
      <rect class="fog fog-bank" x="700" y="200" width="1900" height="600" fill="url(#${p}-bank)"${mended ? ' opacity=".42"' : ''}/>
      <!-- Past the frame on the right (a wide screen), the fog thickens to the edge: a veil, no shape. -->
      <rect class="fog fog-beyond" x="1560" y="-500" width="900" height="1800" fill="url(#${p}-beyond)"${mended ? ' opacity=".5"' : ''}/>
      <ellipse class="fog fog-low" cx="1300" cy="800" rx="520" ry="26" fill="#c8c6ba" opacity=".3" filter="url(#${p}-blur)"/>
      <g class="reeds reeds-near" fill="#2e2a1f" data-reeds='[{"x": [-830, 420], "base": 905, "h": [40, 130], "n": 190, "seed": 75, "cattail": 0.15}, {"x": [1380, 2430], "base": 905, "h": [50, 150], "n": 190, "seed": 76, "cattail": 0.15}]'></g>
    </g>
  </svg>`;
};
