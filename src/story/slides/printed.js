// The epilogue, slide 3 [R20.11, design 21].
import { SECTIONS, HARMONY } from '../../audio/scores.js';

// The first page of the waltz as engraved: the opening theme (A, then A2), the very notes the record
// plays [design 9]. MIDI numbers are placed on the staff by their spelling in E-flat minor.
const FIRST_PAGE = [...SECTIONS.A, ...SECTIONS.A2];
// Pitch class to [letter (C = 0 ... B = 6), octave shift, natural sign]: the six flats of the key, Cb a
// letter C an octave up, and the raised D of the dominant with its natural.
const SPELL = { 1: [1, 0], 2: [1, 0, true], 3: [2, 0], 5: [3, 0], 6: [4, 0], 8: [5, 0], 10: [6, 0], 11: [0, 1] };
const step = (midi) => { const [letter, up] = SPELL[midi % 12]; return (Math.floor(midi / 12) - 1 + up) * 7 + letter; };
const natural = (midi) => !!SPELL[midi % 12][2];
const TREBLE_BOTTOM = 30; // E4, the treble staff's bottom line, as a step
const BASS_BOTTOM = 18; // G2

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

  // The first page of the waltz, engraved: four systems of four bars, the melody in the treble and the
  // left hand's oom-pah-pah of each bar's chord in the bass, in E-flat minor and three-four time.
  const H = 2.5; // half a staff space: one step of the scale
  const SYS = 110; // from one system to the next
  const BASS_GAP = 45; // from the treble staff's top line to the bass staff's
  const lines = (x, top, w) => `<path d="${[0, 1, 2, 3, 4].map((l) => `M${x} ${f(top + l * 2 * H)} h${w}`).join(' ')}"/>`;
  // A note head (open for a half note), its stem, a dot, a flag for an eighth, ledger lines, a natural.
  const noteAt = (nx, st, { bottomY, bottomStep, beats, stem = true, up }) => {
    const ny = bottomY - (st - bottomStep) * H;
    const open = beats >= 2;
    const stemUp = up ?? st < bottomStep + 4; // below the middle line, the stem goes up
    let out = `<ellipse cx="${f(nx)}" cy="${f(ny)}" rx="3.2" ry="2.3" transform="rotate(-20 ${f(nx)} ${f(ny)})"${open ? ' fill="none" stroke-width="1.1"' : ''}/>`;
    for (let s = bottomStep - 2; s >= st; s -= 2) out += `<path d="M${f(nx - 5.5)} ${f(bottomY - (s - bottomStep) * H)} h11"/>`; // ledgers below
    for (let s = bottomStep + 10; s <= st; s += 2) out += `<path d="M${f(nx - 5.5)} ${f(bottomY - (s - bottomStep) * H)} h11"/>`; // and above
    if (stem) out += `<path d="M${f(nx + (stemUp ? 3 : -3))} ${f(ny)} v${stemUp ? -17 : 17}"/>`;
    if (stem && beats === 0.5) out += `<path fill="none" d="M${f(nx + (stemUp ? 3 : -3))} ${f(ny + (stemUp ? -17 : 17))} q5 ${stemUp ? 5 : -5} 4 ${stemUp ? 11 : -11}"/>`;
    if (beats === 1.5 || beats === 3) out += `<circle cx="${f(nx + 6)}" cy="${f(ny - (st % 2 === bottomStep % 2 ? H : 0))}" r="1"/>`;
    return out;
  };
  const naturalAt = (nx, ny) => `<path fill="none" stroke-width=".9" d="M${f(nx - 9)} ${f(ny - 6)} v9 l4 -1.5 M${f(nx - 5)} ${f(ny + 6)} v-9 l-4 1.5"/>`;
  // A flat, its bowl on the line or space it flattens.
  const flatAt = (fx, fy) => `<path fill="none" stroke-width=".9" d="M${f(fx)} ${f(fy - 9)} v9.5 q4.5 -4.5 4.5 -1.5 q0 2.5 -4.5 4"/>`;
  // The key's six flats, B E A D G C, as steps above each staff's bottom line.
  const keySig = (kx, bottomY, steps) => steps.map((s, i) => flatAt(kx + i * 4.6, bottomY - s * H)).join('');
  const TREBLE_KEY = [4, 7, 3, 6, 2, 5];
  const BASS_KEY = [2, 5, 1, 4, 0, 3];
  const trebleClef = (cx, top) => `<path fill="none" stroke-width="1.3" stroke-linecap="round" d="M${cx + 1} ${top + 25}
    C${cx + 2} ${top + 12} ${cx} ${top - 1} ${cx + 4} ${top - 6} C${cx + 8} ${top - 1} ${cx + 6} ${top + 6} ${cx - 3} ${top + 12}
    C${cx - 8} ${top + 17} ${cx - 5} ${top + 22} ${cx + 1} ${top + 22} C${cx + 7} ${top + 22} ${cx + 8} ${top + 15} ${cx + 1} ${top + 14}
    C${cx - 2} ${top + 14} ${cx - 2} ${top + 18} ${cx + 1} ${top + 18}"/>`;
  const bassClef = (cx, top) => `<path fill="none" stroke-width="1.4" stroke-linecap="round"
    d="M${cx - 2} ${top + 4} C${cx + 2} ${top - 1} ${cx + 9} ${top + 1} ${cx + 8} ${top + 7} C${cx + 7} ${top + 12} ${cx + 1} ${top + 16} ${cx - 3} ${top + 17}"/>`
    + `<circle cx="${cx - 1}" cy="${top + 4.5}" r="1.7"/><circle cx="${cx + 12}" cy="${top + 2.5}" r="1"/><circle cx="${cx + 12}" cy="${top + 7.5}" r="1"/>`;
  const page = (x, y, w) => {
    let out = `<text x="${x}" y="${y - 14}" font-family="Georgia, serif" font-style="italic" font-size="11" stroke="none">Tempo di Valse</text>`;
    for (let sys = 0; sys < 4; sys++) {
      const tTop = y + sys * SYS;
      const bTop = tTop + BASS_GAP;
      const tBottom = tTop + 8 * H;
      const bBottom = bTop + 8 * H;
      out += lines(x, tTop, w) + lines(x, bTop, w);
      out += `<path d="M${x} ${tTop} V${bBottom} M${x - 6} ${tTop} q-6 ${f((bBottom - tTop) / 2)} 0 ${f(bBottom - tTop)}" fill="none"/>`; // the brace
      out += trebleClef(x + 9, tTop) + bassClef(x + 9, bTop);
      out += keySig(x + 22, tBottom, TREBLE_KEY) + keySig(x + 22, bBottom, BASS_KEY);
      let start = x + 52;
      if (sys === 0) { // three-four, once
        out += `<g font-family="Georgia, serif" font-weight="bold" font-size="11" text-anchor="middle" stroke="none">${[tTop, bTop].map((t) => `<text x="${x + 56}" y="${t + 9}">3</text><text x="${x + 56}" y="${t + 19}">4</text>`).join('')}</g>`;
        out += `<text x="${x + 64}" y="${bTop - 6}" font-family="Georgia, serif" font-style="italic" font-weight="bold" font-size="11" stroke="none">p</text>`;
        start = x + 66;
      }
      const barW = (x + w - start) / 4;
      for (let b = 0; b < 4; b++) {
        const [chordName, melody] = FIRST_PAGE[sys * 4 + b];
        const bx = start + b * barW;
        const beatX = (beat) => bx + 9 + beat * ((barW - 14) / 3);
        out += `<path d="M${f(bx + barW)} ${tTop} V${bBottom}"/>`;
        let at = 0;
        for (const [m, beats] of melody) {
          const nx = beatX(at);
          if (natural(m)) out += naturalAt(nx, tBottom - (step(m) - TREBLE_BOTTOM) * H);
          out += noteAt(nx, step(m), { bottomY: tBottom, bottomStep: TREBLE_BOTTOM, beats });
          at += beats;
        }
        // Oom-pah-pah: the bass note on one, the chord on two and on three.
        const { bass, chord } = HARMONY[chordName];
        out += noteAt(beatX(0), step(bass), { bottomY: bBottom, bottomStep: BASS_BOTTOM, beats: 1, up: true });
        for (const beat of [1, 2]) {
          for (const m of chord) { // lowest first
            if (natural(m)) out += naturalAt(beatX(beat), bBottom - (step(m) - BASS_BOTTOM) * H);
            out += noteAt(beatX(beat), step(m), { bottomY: bBottom, bottomStep: BASS_BOTTOM, beats: 1, stem: false });
          }
          const top = bBottom - (step(chord.at(-1)) - BASS_BOTTOM) * H;
          const low = bBottom - (step(chord[0]) - BASS_BOTTOM) * H;
          out += `<path d="M${f(beatX(beat) - 3)} ${f(top)} V${f(low + 17)}"/>`; // one stem, down from the top note
        }
      }
    }
    return out;
  };

  // Primroses: five heart-shaped petals, notched at the tip, pale yellow, round a deeper yellow star and a
  // green eye; long crinkled leaves; slender stalks; a glass jar with its water line.
  const petal = 'M0 0 C-5 -2 -9 -9 -7 -14.5 C-5.5 -18 -1.8 -17.5 0 -14.2 C1.8 -17.5 5.5 -18 7 -14.5 C9 -9 5 -2 0 0Z';
  const primrose = (x, y, size, turn) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${size})">`
    + [0, 72, 144, 216, 288].map((a) => `<path d="${petal}" transform="rotate(${a})" fill="#f7eba6" stroke="#dcc56a" stroke-width=".7"/>`).join('')
    + [0, 72, 144, 216, 288].map((a) => `<path d="M0 0 L-1.6 -6 L0 -7.5 L1.6 -6Z" transform="rotate(${a})" fill="#e6b52e"/>`).join('')
    + '<circle r="2" fill="#8fa84a"/><circle cx="-.6" cy="-.6" r=".7" fill="#c8d88a"/></g>';
  // A bud: the yellow just showing at the tip of its green cup.
  const bud = (x, y, turn) => `<g transform="translate(${x} ${y}) rotate(${turn})"><path fill="#f2e08c" d="M0 -14 C-3 -10 -3.5 -4 -2.5 0 H2.5 C3.5 -4 3 -10 0 -14Z"/>`
    + '<path fill="#7ea14e" d="M-3.6 -3 C-3 2 -2 6 0 7 C2 6 3 2 3.6 -3 L2 -1 L1 -4 L0 -1.5 L-1 -4 L-2 -1Z"/></g>';
  // A primrose leaf: spoon-shaped, wide near the tip, its edge crinkled and its veins pressed in.
  const leaf = (x, y, len, turn, shade) => `<g transform="translate(${x} ${y}) rotate(${turn})">`
    + `<path fill="${shade}" stroke="#3f6a2e" stroke-width=".8" d="M0 0 C-4 -${len * 0.3} -13 -${len * 0.55} -12 -${len * 0.78} C-11.5 -${len * 0.9} -6 -${len} 0 -${len}`
    + ` C6 -${len} 11.5 -${len * 0.9} 12 -${len * 0.78} C13 -${len * 0.55} 4 -${len * 0.3} 0 0Z"/>`
    + `<path fill="none" stroke="#a9c47a" stroke-width="1" d="M0 -2 V-${len * 0.95}"/>`
    + `<path fill="none" stroke="#3f6a2e" stroke-width=".6" opacity=".7" d="${[0.4, 0.55, 0.7, 0.84].map((k) => `M0 -${len * k} l-9 -${len * 0.08} M0 -${len * k} l9 -${len * 0.08}`).join(' ')}"/></g>`;
  const primroses = () => {
    // Where each stalk ends, and the flower or bud at its tip: [x, y, size, turn] for a flower, [x, y, 'bud', turn].
    const tips = [[-58, -96, 1.05, 8], [-8, -114, 1.15, -14], [40, -92, 1, 20], [-82, -52, .95, -24], [82, -46, 1, 30],
      [16, -66, 1.1, 4], [-32, -74, 1, 40], [62, -112, 'bud', 22], [-46, -128, 'bud', -18]];
    const stalks = tips.map(([x, y]) => `<path d="M${f(x * 0.12)} 46 C${f(x * 0.2)} 10 ${f(x * 0.7)} ${f(y * 0.4)} ${x} ${y}"/>`).join('');
    const inside = tips.map(([x]) => `<path d="M${f(x * 0.12 + 3)} 88 L${f(x * 0.16 + 2)} 14"/>`).join(''); // seen through the glass, bent by the water
    return `
        <ellipse cx="4" cy="100" rx="70" ry="13" fill="#1a110a" opacity=".55" filter="url(#${p}-shadow)"/>
        <!-- The jar: the stalks in the water, the glass over them. -->
        <g stroke="#6f8f52" stroke-width="2.2" fill="none" opacity=".55">${inside}</g>
        <path fill="#bcd2cc" opacity=".22" d="M-44 34 h88 v46 q0 18 -18 18 h-52 q-18 0 -18 -18z"/>
        <path fill="#d6e6e0" opacity=".32" d="M-44 0 h88 v80 q0 18 -18 18 h-52 q-18 0 -18 -18z"/>
        <path fill="none" stroke="#e8f2ee" stroke-width="1.4" opacity=".6" d="M-44 34 q44 6 88 0"/>
        <path fill="none" stroke="#f4faf8" stroke-width="5" stroke-linecap="round" opacity=".45" d="M-32 10 V78"/>
        <path fill="none" stroke="#f4faf8" stroke-width="2" stroke-linecap="round" opacity=".35" d="M34 16 V70"/>
        <ellipse cx="0" cy="0" rx="44" ry="6" fill="none" stroke="#e4eeea" stroke-width="2" opacity=".7"/>
        <!-- The leaves, some leaning out over the rim, the stalks, then the flowers. -->
        ${leaf(-6, 2, 62, -26, '#62903f')}${leaf(6, 4, 58, 22, '#6e9a4a')}
        ${leaf(-34, 4, 66, -112, '#6e9a4a')}${leaf(34, 6, 62, 116, '#79a552')}
        <g stroke="#7d9c58" stroke-width="2.2" fill="none" stroke-linecap="round">${stalks}</g>
        ${tips.map(([x, y, size, turn]) => (size === 'bud' ? bud(x, y, turn) : primrose(x, y, size, turn))).join('')}`;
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

      <!-- The jar of primroses by the window, top left: a bunch picked that morning, in a glass jar of
           water, the crinkled leaves curling over its rim. -->
      <g transform="translate(250 250) scale(.9)">${primroses()}</g>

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
