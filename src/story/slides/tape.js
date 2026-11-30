// Morning 2's cutscene, slide 1 [R20.10, design 21].

// The paper tape in the operator's gloved hand, close; behind it, out of focus, the ninth pole in the fog.
// The tape runs out of the hand across the picture: the end of "WHO" in Vane's pencil, then its last
// answer, ROOMS PIANIST, only in dots and dashes, dead even.
import { encodeText, tapeMarks } from '../../core/morse.js';

export const TAPE_SLIDE_CODE = `${encodeText('WHO')} / / .-. --- --- -- ... / .--. .. .- -. .. ... -`;

export const tapeScene = () => {
  const p = 'tp'; // its own ids: the story player gives every slide the same prefix
  const U = 7; // one Morse unit on the tape, in the picture's pixels
  const X0 = 330;
  const { marks, length } = tapeMarks(TAPE_SLIDE_CODE);
  const ink = marks.map(({ at, len }) => `<rect x="${X0 + at * U}" y="-3.5" width="${len * U - 1}" height="7" rx="3"/>`).join('');
  const end = X0 + length * U + 60;
  return `
  <svg class="slide" data-scene="tape" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" style="--focus: 900px 500px; --zoom: 1.06">
    <defs>
      <linearGradient id="${p}-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#8e928e"/><stop offset=".55" stop-color="#bdbcb0"/><stop offset="1" stop-color="#8a8572"/>
      </linearGradient>
      <linearGradient id="${p}-paper" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#d8d0b6"/><stop offset=".25" stop-color="#f2ecda"/><stop offset=".8" stop-color="#e6dec6"/><stop offset="1" stop-color="#bfb69a"/>
      </linearGradient>
      <radialGradient id="${p}-dark" cx="900" cy="480" r="980" gradientUnits="userSpaceOnUse">
        <stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".6"/>
      </radialGradient>
      <filter id="${p}-blur" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="7"/></filter>
      <filter id="${p}-fog" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="22"/></filter>
      <filter id="${p}-shadow" x="-10%" y="-50%" width="120%" height="200%"><feGaussianBlur stdDeviation="10"/></filter>
    </defs>
    <g class="camera">
      <!-- Out of focus behind: the marsh, the ninth pole and its wire going into the fog. -->
      <g filter="url(#${p}-blur)">
        <rect width="1600" height="900" fill="url(#${p}-sky)"/>
        <path fill="#6e6a56" d="M0 610 C400 600 900 616 1600 604 V900 H0Z"/>
        <path fill="#575240" d="M0 700 C500 680 1000 720 1600 690 V900 H0Z"/>
        <rect x="1168" y="90" width="26" height="620" fill="#3a2e22"/>
        <rect x="1090" y="128" width="182" height="12" fill="#3a2e22"/>
        <path fill="none" stroke="#3a2e22" stroke-width="3" d="M-20 230 Q560 300 1240 122"/>
        <path fill="none" stroke="#3a2e22" stroke-width="3" opacity=".35" d="M1240 122 Q1420 190 1620 170"/>
        <path fill="#2e2a24" d="M380 640 v-120 h7 v120z M360 522 h47 v4 h-47z"/>
      </g>
      <ellipse class="fog" cx="1300" cy="470" rx="520" ry="160" fill="#cdcbc0" opacity=".55" filter="url(#${p}-fog)"/>
      <ellipse class="fog fog-mid" cx="500" cy="640" rx="900" ry="60" fill="#c4c2b6" opacity=".4" filter="url(#${p}-fog)"/>
      <!-- The tape, from the hand across the picture, a little curled, with its ink marks. -->
      <g transform="rotate(-7 300 560)">
        <rect x="250" y="${560 - 8 + 26}" width="${end - 250}" height="34" fill="#000" opacity=".3" filter="url(#${p}-shadow)"/>
        <path fill="url(#${p}-paper)" d="M250 543 H${end - 40} C${end} 543 ${end + 20} 520 ${end + 60} 512 L${end + 66} 546 C${end + 26} 554 ${end + 6} 577 ${end - 40} 577 H250Z"/>
        <g fill="#20243a" transform="translate(0 560)">${ink}</g>
        <g font-family="Caveat, cursive" fill="#5a5a5a" font-size="44" opacity=".8"><text x="${X0 - 6}" y="532">WHO</text></g>
      </g>
      <!-- The gloved hand holding it, coming in from the coat sleeve at the bottom left. -->
      <g class="hand">
        <path fill="#2c2a2a" d="M-40 900 L-40 700 C40 660 150 620 236 612 L300 700 C230 760 140 820 60 900Z"/>
        <path fill="none" stroke="#3e3a38" stroke-width="3" d="M-40 740 C40 700 140 660 236 640"/>
        <path fill="#3a2a1e" d="M226 604 C246 586 282 578 318 586 C346 592 362 604 368 620 L372 690 C350 712 300 716 266 704 C240 694 224 670 222 646Z"/>
        <path fill="#4a3624" d="M246 560 C262 540 300 534 330 546 C346 552 352 566 344 574 C320 572 290 574 262 584 C248 590 238 576 246 560Z"/>
        <g fill="#3e2c1e" stroke="#24180e" stroke-width="2">
          <path d="M300 604 C320 600 352 602 372 612 C380 624 374 636 362 636 C340 632 318 632 300 628Z"/>
          <path d="M296 630 C318 628 350 632 370 642 C376 654 370 664 358 664 C336 660 314 658 294 654Z"/>
          <path d="M290 656 C310 656 340 660 360 670 C366 680 360 690 348 690 C326 686 306 684 288 680Z"/>
        </g>
        <path fill="none" stroke="#6a5038" stroke-width="1.6" opacity=".6" d="M256 566 C280 556 312 554 334 560 M232 640 C240 664 256 684 280 696"/>
      </g>
      <rect width="1600" height="900" fill="url(#${p}-dark)"/>
    </g>
  </svg>`;
};
