// Morning 1's cutscene, slide 2 [R20.8, R20.9, design 21].

// His record, taken off the phonograph and held up to the window in the grey morning: a black disc,
// its grooves catching the light, and on its paper label, in his hand, "Our waltz. E. & M. Vane, Excelsior
// Rooms, June 1899". Behind it the marsh, the rain on the glass and the line's poles going away.
export const labelScene = () => {
  const CX = 820;
  const CY = 470;
  const grooves = Array.from({ length: 34 }, (_, i) => `<circle r="${140 + i * 8}" />`).join('');
  // Raindrops on the glass, from a seed so they come out the same every time.
  let s = 7;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const drops = Array.from({ length: 70 }, () => {
    const x = Math.round(rnd() * 1600);
    const y = Math.round(rnd() * 900);
    const r = (1.5 + rnd() * 3).toFixed(1);
    return `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${(r * 1.3).toFixed(1)}"/>`;
  }).join('');

  return `
  <svg class="slide" data-scene="label" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" style="--focus: ${CX}px ${CY}px; --zoom: 1.16">
    <defs>
      <linearGradient id="lr-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#8e979c"/><stop offset=".55" stop-color="#b9bcb6"/><stop offset="1" stop-color="#9c9a8a"/>
      </linearGradient>
      <linearGradient id="lr-marsh" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#5d6052"/><stop offset="1" stop-color="#2e2f26"/>
      </linearGradient>
      <radialGradient id="lr-disc" cx=".38" cy=".3" r=".9">
        <stop offset="0" stop-color="#2c2a28"/><stop offset=".5" stop-color="#121110"/><stop offset="1" stop-color="#060505"/>
      </radialGradient>
      <!-- The grooves catch the window's light in two soft wedges. -->
      <linearGradient id="lr-sheen" x1="0" y1="0" x2="1" y2="1">
        <stop offset=".1" stop-color="#d8dcdc" stop-opacity="0"/><stop offset=".3" stop-color="#d8dcdc" stop-opacity=".22"/>
        <stop offset=".45" stop-color="#d8dcdc" stop-opacity="0"/><stop offset=".7" stop-color="#d8dcdc" stop-opacity=".12"/>
        <stop offset=".85" stop-color="#d8dcdc" stop-opacity="0"/>
      </linearGradient>
      <radialGradient id="lr-label" cx=".4" cy=".35" r=".8">
        <stop offset="0" stop-color="#e6dcc0"/><stop offset="1" stop-color="#c4b48e"/>
      </radialGradient>
      <radialGradient id="lr-dark" cx="${CX}" cy="${CY}" r="900" gradientUnits="userSpaceOnUse">
        <stop offset=".45" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".7"/>
      </radialGradient>
      <filter id="lr-blur" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="6"/></filter>
      <filter id="lr-shadow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="14"/></filter>
    </defs>
    <g class="camera">
      <!-- Outside, out of focus: low cloud, the marsh, the poles going away to mile nine. -->
      <g filter="url(#lr-blur)">
        <rect width="1600" height="900" fill="url(#lr-sky)"/>
        <path fill="url(#lr-marsh)" d="M0 560 C300 548 700 566 1000 552 C1250 542 1450 556 1600 548 V900 H0Z"/>
        <g stroke="#3a3a32" stroke-linecap="round">
          <path stroke-width="10" d="M210 300 V600"/><path stroke-width="7" d="M560 420 V580"/>
          <path stroke-width="5" d="M1180 470 V566"/><path stroke-width="3" d="M1420 506 V556"/>
          <path stroke-width="2" fill="none" d="M210 320 Q385 380 560 432 Q870 470 1180 478 Q1300 494 1420 510"/>
        </g>
      </g>
      <!-- Rain on the glass. -->
      <g fill="#e6eaea" opacity=".35">${drops}</g>
      <!-- The window's frame: a sash bar across, the sill below. -->
      <rect x="0" y="118" width="1600" height="26" fill="#1d150e"/>
      <rect x="-20" y="790" width="1640" height="120" fill="#22170e"/>
      <rect x="-20" y="782" width="1640" height="12" fill="#3a2716"/>

      <!-- The record, held up to the light. -->
      <g transform="rotate(-8 ${CX} ${CY})">
        <circle cx="${CX + 18}" cy="${CY + 26}" r="420" fill="#000" opacity=".55" filter="url(#lr-shadow)"/>
        <circle cx="${CX}" cy="${CY}" r="420" fill="url(#lr-disc)"/>
        <g transform="translate(${CX} ${CY})" fill="none" stroke="#2a2826" stroke-width="1.4" opacity=".9">${grooves}</g>
        <circle cx="${CX}" cy="${CY}" r="418" fill="url(#lr-sheen)"/>
        <circle cx="${CX}" cy="${CY}" r="420" fill="none" stroke="#3a3836" stroke-width="3"/>
        <!-- His paper label, pasted on a little off true, in his hand. -->
        <circle cx="${CX}" cy="${CY}" r="128" fill="url(#lr-label)"/>
        <circle cx="${CX}" cy="${CY}" r="120" fill="none" stroke="#7a2a1e" stroke-width="2" opacity=".6"/>
        <circle cx="${CX}" cy="${CY}" r="7" fill="#0a0908"/>
        <g font-family="Caveat, cursive" fill="#23283a" text-anchor="middle" transform="rotate(5 ${CX} ${CY})">
          <text x="${CX}" y="${CY - 54}" font-size="38" font-weight="700">Our waltz.</text>
          <text x="${CX}" y="${CY - 14}" font-size="32">E. &amp; M. Vane</text>
          <text x="${CX}" y="${CY + 48}" font-size="25">Excelsior Rooms,</text>
          <text x="${CX}" y="${CY + 78}" font-size="25">June 1899</text>
        </g>
      </g>
      <rect width="1600" height="900" fill="url(#lr-dark)"/>
    </g>
  </svg>`;
};
