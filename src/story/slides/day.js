// The story's slides by day, for Day Shift [R19, design 20]. Each slide is drawn once, for the night;
// its day version is the same drawing in daylight colours, with the night's own details (rain, fog,
// lamplight, the dark around the edges) hidden by `.by-day .night-only` in story.css, and the day's
// own details laid in where the drawing leaves a `<!--day:name-->` mark.

const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);
const toHex = (rgb) => `#${rgb.map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, '0')).join('')}`;

function toHsl([r, g, b]) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h / 6, s, l];
}

function fromHsl([h, s, l]) {
  if (s === 0) return [l, l, l];
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const f = (t) => {
    t = (t + 1) % 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  return [f(h + 1 / 3), f(h), f(h - 1 / 3)];
}

// A night colour as it looks in the sun: much lighter, the darkest a little less so, so that
// shapes keep their order (what was darker is still darker), and a touch warmer.
export function sunlit(color) {
  const [h, s, l] = toHsl(hex(color));
  const light = Math.min(0.9, 0.3 + l * 2.3);
  return toHex(fromHsl([h, Math.min(0.65, s * 1.05), light]));
}

// Every #rrggbb in an SVG string in daylight colours; `keep` maps a colour to its own day colour.
export function inDaylight(svg, keep = {}) {
  return svg.replace(/#[0-9a-fA-F]{6}\b/g, (c) => keep[c.toLowerCase()] ?? sunlit(c));
}

// Lays the day's details into the marks the drawing left: `parts` maps a mark's name to markup.
export function withDayParts(svg, parts) {
  return svg.replace(/<!--day:([\w-]+)-->/g, (_, name) => parts[name] ?? '');
}

// The sky by day: clear blue, paler toward the roofs, and the sun's warmth from the upper right.
export const DAY_SKY = { '#0e0f12': '#5f93cf', '#1c1b1d': '#9cc0e4', '#3a3029': '#e8e4d4' };

// A night colour at first light, for the epilogue [R20.11]: a little lighter than at night, never
// bright, cooled towards a grey violet, so the drawing keeps its order and the dark keeps its weight.
export function dawnlit(color) {
  const [h, s, l] = toHsl(hex(color));
  // The short way round the colour wheel: browns go by red towards violet, never through green.
  let towards = 0.72 - h;
  if (towards > 0.5) towards -= 1;
  else if (towards < -0.5) towards += 1;
  const cool = (h + towards * 0.25 + 1) % 1;
  return toHex(fromHsl([cool, s * 0.7, Math.min(0.62, 0.04 + l * 1.45)]));
}

// Every #rrggbb in an SVG string at first light; `keep` maps a colour to its own dawn colour.
export function inDawn(svg, keep = {}) {
  return svg.replace(/#[0-9a-fA-F]{6}\b/g, (c) => keep[c.toLowerCase()] ?? dawnlit(c));
}
