// Slide 1 of the story [R17.1], and by day for Day Shift [R19.3].
import { inDaylight, withDayParts, DAY_SKY } from './day.js';

// 1. The Excelsior Rooms, shut for the winter: a wet street at night, the doors chained, a bill pasted
// across them, and one last light upstairs, over the shrouded piano, that goes out as the letter
// says "and their piano with them" (see story.css).
// By day the same front in the sun: SOLD OUT across the poster, nothing on the door, flowers in boxes under the ballroom
// windows, the doors not chained, and no rain, fog or lamplight.
// `spring` (by day, for the epilogue [R20.11]): the Rooms open again at Easter, pasted across the bill.
export const hallScene = (_prefix = 'of', { day = false, spring = false } = {}) => {
  const svg = `
  <svg class="slide${day ? ' by-day' : ''}" data-scene="hall" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" style="--focus: 920px 440px">
    <defs>
      <linearGradient id="ha-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#0e0f12"/><stop offset=".22" stop-color="#1c1b1d"/><stop offset=".36" stop-color="#3a3029"/>
      </linearGradient>
      <filter id="ha-cloud" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency=".0018 .01" numOctaves="4" seed="17"/>
        <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  2.6 0 0 0 -.95"/>
        <feComposite in="SourceGraphic" operator="in"/>
      </filter>
      <!-- Stucco, gone dark with the rain; the lamp warms it from the left. -->
      <linearGradient id="ha-stucco" x1="0" y1="130" x2="0" y2="730" gradientUnits="userSpaceOnUse">
        <stop offset="0" stop-color="#3a3129"/><stop offset=".6" stop-color="#2c251f"/><stop offset="1" stop-color="#1e1915"/>
      </linearGradient>
      <linearGradient id="ha-glass" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#2a2a2c"/><stop offset=".5" stop-color="#121315"/><stop offset="1" stop-color="#0b0b0c"/>
      </linearGradient>
      <!-- The last light in the building, upstairs in the ballroom. -->
      <linearGradient id="ha-room" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#7a4e24"/><stop offset=".45" stop-color="#d79a52"/><stop offset="1" stop-color="#a86a30"/>
      </linearGradient>
      <radialGradient id="ha-halo">
        <stop offset="0" stop-color="#f0b466" stop-opacity=".45"/><stop offset="1" stop-color="#f0b466" stop-opacity="0"/>
      </radialGradient>
      <!-- The street lamp: a gas flame in a glass lantern. -->
      <radialGradient id="ha-gaslight" cx="232" cy="446" r="620" gradientUnits="userSpaceOnUse">
        <stop offset="0" stop-color="#ffd896" stop-opacity=".55"/><stop offset=".18" stop-color="#e9a95a" stop-opacity=".26"/>
        <stop offset=".6" stop-color="#c88442" stop-opacity=".09"/><stop offset="1" stop-color="#c88442" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="ha-flame">
        <stop offset="0" stop-color="#fff2c8"/><stop offset=".35" stop-color="#ffd27a" stop-opacity=".9"/><stop offset="1" stop-color="#e9a64a" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="ha-streak" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#e9b062" stop-opacity=".55"/><stop offset="1" stop-color="#e9b062" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="ha-road" x1="0" y1="800" x2="0" y2="900" gradientUnits="userSpaceOnUse">
        <stop offset="0" stop-color="#1d1915"/><stop offset="1" stop-color="#0d0b09"/>
      </linearGradient>
      <!-- Cobbles: rounded setts, wet, catching a little light on their tops. -->
      <pattern id="ha-setts" width="34" height="14" patternUnits="userSpaceOnUse">
        <rect x="1" y="1" width="31" height="11" rx="4" fill="#2a241e" opacity=".55"/>
        <path d="M5 3 h20" stroke="#5a4c3c" stroke-width="1" opacity=".35"/>
      </pattern>
      <pattern id="ha-rusticated" width="1600" height="26" patternUnits="userSpaceOnUse">
        <rect width="1600" height="2" y="24" fill="#16120f" opacity=".7"/>
      </pattern>
      <pattern id="ha-balusters" width="16" height="30" patternUnits="userSpaceOnUse">
        <path fill="#2e2620" d="M5 30 v-4 q-3 -4 0 -9 q-2 -5 0 -9 v-8 h6 v8 q2 4 0 9 q3 5 0 9 v4z"/>
      </pattern>
      <!-- Rain: the same tiles as the station's, so the drizzle animation fits them. -->
      <pattern id="ha-rain" width="76" height="280" patternUnits="userSpaceOnUse">
        <path stroke="#cbbb98" stroke-width="1" d="M14 20 l-6 22 M52 90 l-6 22 M30 170 l-6 22 M70 220 l-6 22 M40 4 l-6 22 M8 128 l-6 22"/>
      </pattern>
      <pattern id="ha-rain-near" href="#ha-rain" patternTransform="scale(1.6)"/>
      <clipPath id="ha-lamp-rain"><circle cx="232" cy="470" r="200"/></clipPath>
      <radialGradient id="ha-contact">
        <stop offset="0" stop-color="#000" stop-opacity=".8"/><stop offset="1" stop-color="#000" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="ha-dark" cx="820" cy="520" r="980" gradientUnits="userSpaceOnUse">
        <stop offset=".35" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".72"/>
      </radialGradient>
      <filter id="ha-soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3"/></filter>
    </defs>
    <g class="camera">
      <rect width="1600" height="900" fill="url(#ha-sky)"/>
      <g class="clouds">
        <rect x="-200" y="0" width="2000" height="600" fill="#0f1013" filter="url(#ha-cloud)" mask="url(#ln-cloud-mask)"/>
      </g>
      <!--day:sun-->
      <!-- The town behind: roofs and chimney pots, a tower, and a few windows still lit. -->
      <path fill="#221d19" d="M-20 330 V262 h60 v-18 h10 v18 h70 l30 -24 l30 24 h40 v-30 h8 v-8 h14 v8 h8 v30 h60 V330Z
        M1240 330 V250 h40 v-14 h8 v14 h50 l40 -30 l40 30 h30 v-22 h10 v22 h60 v-16 h12 v16 h40 v-40 h18 v-50 l14 -24 l14 24 v50 h18 v40 h50 V330Z"/>
      <g fill="#c89050" opacity=".55"><rect x="96" y="290" width="5" height="7"/><rect x="1352" y="276" width="5" height="7"/><rect x="1512" y="240" width="4" height="6"/></g>
      <g class="smoke" fill="#5a5048" filter="url(#ln-blur)">
        <ellipse cx="212" cy="214" rx="14" ry="8" opacity=".3"/><ellipse cx="240" cy="196" rx="26" ry="10" opacity=".2"/><ellipse cx="290" cy="182" rx="38" ry="11" opacity=".12"/>
      </g>

      <!-- Next door, left and right: plain terraces, dark. -->
      <path fill="#15110e" d="M-20 730 V150 H120 V118 h14 v-10 h40 v10 h14 V150 H336 V730Z"/>
      <!--day:bricks-left-->
      <!--day:chimney-left-->
      <g fill="#0c0a08">
        <rect x="40" y="200" width="56" height="88"/><rect x="190" y="200" width="56" height="88"/>
        <rect x="40" y="350" width="56" height="88"/><rect x="190" y="350" width="56" height="88"/>
        <rect x="30" y="540" width="120" height="140"/>
      </g>
      <!--day:terrace-left-->
      <path fill="#14100d" d="M1264 730 V176 H1440 V150 h12 v-8 h36 v8 h12 V176 H1620 V730Z"/>
      <!--day:bricks-right-->
      <g fill="#0c0a08">
        <rect x="1330" y="226" width="56" height="86"/><rect x="1490" y="226" width="56" height="86"/>
        <rect x="1330" y="372" width="56" height="86"/><rect x="1490" y="372" width="56" height="86"/>
        <rect x="1310" y="548" width="66" height="182"/><rect x="1440" y="560" width="130" height="120"/>
      </g>
      <!--day:terrace-right-->

      <!-- The Excelsior Rooms. -->
      <rect x="340" y="160" width="920" height="570" fill="url(#ha-stucco)"/>
      <rect x="340" y="512" width="920" height="218" fill="url(#ha-rusticated)"/>
      <!-- Parapet and pediment, with a lyre in the gable. -->
      <rect x="352" y="128" width="896" height="30" fill="url(#ha-balusters)"/>
      <rect x="346" y="124" width="908" height="7" fill="#3e352c"/>
      <path fill="#352d26" d="M640 128 L800 62 L960 128Z"/>
      <path fill="none" stroke="#4a3f34" stroke-width="5" d="M632 130 L800 58 L968 130"/>
      <g fill="none" stroke="#4e4236" stroke-width="3" stroke-linecap="round">
        <path d="M786 120 C770 108 772 88 786 84 M814 120 C830 108 828 88 814 84 M786 120 H814"/>
        <path stroke-width="1.2" d="M792 118 V92 M800 118 V90 M808 118 V92 M786 92 H814"/>
      </g>
      <!-- Cornice, and the name in the frieze, in raised letters. -->
      <rect x="330" y="158" width="940" height="14" fill="#4a3f34"/>
      <rect x="330" y="172" width="940" height="6" fill="#120e0b" opacity=".7"/>
      <text x="801.5" y="211.5" text-anchor="middle" font-family="IM Fell English SC, serif" font-size="34" letter-spacing="12" fill="#120e0b" opacity=".8">EXCELSIOR ROOMS</text>
      <text x="800" y="210" text-anchor="middle" font-family="IM Fell English SC, serif" font-size="34" letter-spacing="12" fill="#5e5040">EXCELSIOR ROOMS</text>
      <rect x="340" y="226" width="920" height="5" fill="#40362d"/>

      <!-- Pilasters between the ballroom windows. -->
      <g fill="#352c25">
        <rect x="346" y="231" width="18" height="281"/><rect x="514" y="231" width="18" height="281"/><rect x="699" y="231" width="18" height="281"/>
        <rect x="883" y="231" width="18" height="281"/><rect x="1068" y="231" width="18" height="281"/><rect x="1236" y="231" width="18" height="281"/>
      </g>
      <!-- The ballroom's tall arched windows, dark; two with their inside shutters closed. -->
      <defs>
      <g id="ha-arch">
        <path fill="none" stroke="#4a3f34" stroke-width="8" d="M-50 222 V48 A50 50 0 0 1 50 48 V222"/>
        <path fill="url(#ha-glass)" d="M-46 222 V48 A46 46 0 0 1 46 48 V222Z"/>
        <rect x="-56" y="222" width="112" height="9" fill="#40362d"/>
      </g>
      </defs>
      <use href="#ha-arch" x="438" y="248"/><use href="#ha-arch" x="615" y="248"/><use href="#ha-arch" x="800" y="248"/>
      <use href="#ha-arch" x="985" y="248"/><use href="#ha-arch" x="1162" y="248"/>
      <!--day:flowers-->
      <!--day:dressing-->
      <g class="night-only" fill="#2a221b" stroke="#1a1410" stroke-width="2">
        <path d="M398 470 V300 H478 V470Z M438 300 V470"/>
        <path d="M1122 470 V300 H1202 V470Z M1162 300 V470"/>
      </g>
      <g fill="none" stroke="#1a1612" stroke-width="3">
        <path d="M615 254 V470 M569 330 H661 M569 400 H661 M800 254 V470 M754 330 H846 M754 400 H846"/>
      </g>
      <!-- The one still lit: through the glass, the chandelier in its holland bag, and the piano
           under a dust sheet. It goes out with the letter. -->
      <g class="hall-light night-only">
        <circle cx="985" cy="370" r="150" fill="url(#ha-halo)"/>
        <path fill="url(#ha-room)" d="M939 470 V296 A46 46 0 0 1 1031 296 V470Z"/>
        <path fill="#3a2412" d="M985 250 V300 M976 300 q9 -6 18 0 q8 22 -9 40 q-17 -18 -9 -40z"/>
        <path stroke="#3a2412" stroke-width="1.6" d="M985 250 V300"/>
        <!-- The ballroom floor, and the grand piano in profile: its lid propped open on the stick,
             three legs and the pedal lyre, and a dust sheet half drawn over the keyboard end. -->
        <rect x="939" y="462" width="92" height="8" fill="#6a4220"/>
        <g fill="#1e1009">
          <path d="M954 431 L1020 401 L1026 431Z"/>
          <path d="M948 431 H1016 Q1027 431 1027 437 Q1027 444 1016 444 H948Z"/>
          <rect x="953" y="444" width="4.5" height="19"/><rect x="1015" y="444" width="4.5" height="19"/>
          <rect x="986" y="444" width="4" height="19"/>
          <path d="M979 444 h3 v13 h-3z M993 444 h-3 v13 h3z M978 457 h16 v2.5 h-16z"/>
        </g>
        <path stroke="#1e1009" stroke-width="2" d="M1007 431 L1010 409"/>
        <!-- Lamplight caught on the lid's polished underside and the rim of the case. -->
        <path fill="none" stroke="#b07a42" stroke-width="1.4" d="M958 430 L1019 403.5"/>
        <path fill="none" stroke="#8a5a2c" stroke-width="1" d="M950 432.5 H1015 Q1025 432.5 1026 437"/>
        <!-- The keyboard end, and the dust sheet thrown over it, falling to the floor in folds. -->
        <path fill="#d9bf92" d="M941 433 C946 427 962 426 974 430 C977 436 977 442 975 447 L971 445 L967 452 L962 447 L958 458 L952 451 L948 465 L943 463 C940 452 939 440 941 433Z"/>
        <path fill="none" stroke="#a07c4c" stroke-width="1" d="M948 432 C949 442 948 452 946 462 M957 431 C958 440 959 448 958 456 M966 431 C967 437 968 443 967 450"/>
        <path fill="none" stroke="#f0dcb4" stroke-width="1" opacity=".7" d="M943 432 C950 428 962 428 972 431"/>
      </g>
      <path fill="none" stroke="#1a1612" stroke-width="3" d="M985 254 V470 M939 330 H1031 M939 400 H1031"/>

      <!-- String course, then the ground floor. -->
      <rect x="336" y="506" width="928" height="12" fill="#40362d"/>
      <rect x="336" y="518" width="928" height="5" fill="#120e0b" opacity=".6"/>
      <!-- Ground-floor windows, their shutters closed and barred for the season. -->
      <defs>
      <g id="ha-shutter">
        <rect x="-4" y="-4" width="108" height="128" fill="#3a3129"/>
        <rect width="100" height="120" fill="#24170e"/>
        <path stroke="#140d07" stroke-width="2" d="M50 0 V120 M12 0 V120 M25 0 V120 M38 0 V120 M62 0 V120 M75 0 V120 M88 0 V120"/>
        <rect x="-6" y="54" width="112" height="9" fill="#1a110a"/>
      </g>
      </defs>
      <g class="night-only"><use href="#ha-shutter" x="392" y="562"/><use href="#ha-shutter" x="1108" y="562"/>
      <use href="#ha-shutter" x="948" y="562"/></g>
      <!--day:windows-->

      <!-- The bill board by the door: tonight's dancing, with CLOSED pasted across it, and the corner
           torn away where it named the man at the pianoforte. -->
      <g transform="translate(-42 0)">
      <rect x="550" y="548" width="124" height="148" fill="#1a110a"/>
      <g transform="rotate(-1 612 620)">
        <path fill="#b9a988" d="M558 556 H666 V672 L640 688 L628 676 L604 690 H558Z"/>
        <g font-family="IM Fell English SC, serif" fill="#2a2018" text-anchor="middle">
          <text x="612" y="574" font-size="10" textLength="88" lengthAdjust="spacingAndGlyphs">EXCELSIOR ROOMS</text>
          <text x="612" y="598" font-size="19" textLength="84" lengthAdjust="spacingAndGlyphs">DANCING</text>
          <text x="612" y="612" font-size="8" textLength="80" lengthAdjust="spacingAndGlyphs">every evening at eight</text>
          <text x="612" y="638" font-size="8" textLength="62" lengthAdjust="spacingAndGlyphs">at the Pianoforte</text>
        </g>
        <path stroke="#2a2018" stroke-width=".8" d="M576 580 H648 M590 620 H634"/>
        <rect x="584" y="645" width="58" height="6" fill="#2a2018" opacity=".25"/>
      </g>
      <g class="poster-flap">
        <path fill="#a8987a" d="M640 688 L666 672 L670 694 Z"/>
      </g>
      <!--day:bill-->
      <g class="night-only" transform="rotate(-14 612 620)">
        <rect x="548" y="606" width="128" height="22" fill="#8e3a26"/>
        <text x="612" y="621.5" text-anchor="middle" font-family="IM Fell English SC, serif" font-size="12" textLength="116" lengthAdjust="spacingAndGlyphs" fill="#e2d2b0">CLOSED FOR THE SEASON</text>
      </g>
      </g>

      <!-- The entrance: fanlight, panelled doors chained shut, and a bill pasted across them. -->
      <path fill="#3e352c" d="M712 700 V582 A88 88 0 0 1 888 582 V700 H872 V588 A72 72 0 0 0 728 588 V700Z"/>
      <path fill="#0f0c0a" d="M728 588 A72 72 0 0 1 872 588Z"/>
      <path fill="none" stroke="#3e352c" stroke-width="3" d="M800 588 V518 M800 588 L750 538 M800 588 L850 538 M800 588 L732 568 M800 588 L868 568"/>
      <rect x="728" y="586" width="144" height="6" fill="#3e352c"/>
      <rect x="732" y="592" width="136" height="108" fill="#1c120a"/>
      <g fill="none" stroke="#0e0905" stroke-width="2">
        <path d="M800 592 V700"/>
        <rect x="742" y="604" width="46" height="36"/><rect x="742" y="650" width="46" height="40"/>
        <rect x="812" y="604" width="46" height="36"/><rect x="812" y="650" width="46" height="40"/>
      </g>
      <g fill="#8a6a36"><circle cx="792" cy="646" r="3"/><circle cx="808" cy="646" r="3"/></g>
      <g class="night-only">
      <path fill="none" stroke="#6a6258" stroke-width="2.4" stroke-dasharray="5 2" d="M786 640 Q800 656 814 640 M786 652 Q800 666 814 652"/>
      <path fill="#4a443c" d="M794 660 h12 v12 h-12z"/><path fill="none" stroke="#4a443c" stroke-width="2" d="M796 660 v-4 a4 4 0 0 1 8 0 v4"/>
      </g>
      <g class="night-only" transform="rotate(2 800 626)">
        <rect x="772" y="602" width="56" height="44" fill="#cdbf9c"/>
        <g font-family="IM Fell English SC, serif" fill="#2a2018" text-anchor="middle">
          <text x="800" y="616" font-size="10" textLength="42" lengthAdjust="spacingAndGlyphs">CLOSED</text>
          <text x="800" y="625" font-size="5.5">for the</text>
          <text x="800" y="633" font-size="6.5" textLength="48" lengthAdjust="spacingAndGlyphs">WINTER SEASON</text>
          <text x="800" y="641" font-size="5" textLength="46" lengthAdjust="spacingAndGlyphs">re-opening at Easter</text>
        </g>
      </g>
      <!-- Steps up to the door, wet. -->
      <rect x="716" y="700" width="168" height="10" fill="#3a3129"/><rect x="706" y="710" width="188" height="10" fill="#332b24"/>
      <rect x="696" y="720" width="208" height="10" fill="#2c251f"/>
      <path stroke="#7a6a54" stroke-width="1" opacity=".4" d="M716 700.5 H884 M706 710.5 H894 M696 720.5 H904"/>

      <!-- The canopy over the entrance: iron and glass, its lamp unlit. -->
      <path fill="#1a1612" d="M640 522 H960 V542 H640Z"/>
      <path fill="#1a1612" d="M640 542 l8 10 l8 -10 l8 10 l8 -10 l8 10 l8 -10 l8 10 l8 -10 l8 10 l8 -10 l8 10 l8 -10 l8 10 l8 -10 l8 10 l8 -10 l8 10 l8 -10 l8 10 l8 -10 l8 10 l8 -10 l8 10 l8 -10 l8 10 l8 -10 l8 10 l8 -10 l8 10 l8 -10 l8 10 l8 -10 l8 10 l8 -10 l8 10 l8 -10 l8 10 l8 -10 l8 10 l8 -10Z"/>
      <path stroke="#4a4038" stroke-width="1.2" opacity=".6" d="M642 523 H958"/>
      <path stroke="#100d0b" stroke-width="2" d="M800 552 V566"/>
      <path fill="#100d0b" d="M790 566 h20 l-3 24 h-14z M788 564 h24 v4 h-24z"/>
      <!--day:awning-->

      <!-- Area railings along the front. -->
      <g fill="#0d0b09">
        <rect x="344" y="694" width="340" height="4"/><rect x="916" y="694" width="340" height="4"/>
      </g>
      <path stroke="#0d0b09" stroke-width="2.4" d="M350 690 V738 M362 690 V738 M374 690 V738 M386 690 V738 M398 690 V738 M410 690 V738 M422 690 V738 M434 690 V738 M446 690 V738 M458 690 V738 M470 690 V738 M482 690 V738 M494 690 V738 M506 690 V738 M518 690 V738 M530 690 V738 M542 690 V738 M554 690 V738 M566 690 V738 M578 690 V738 M590 690 V738 M602 690 V738 M614 690 V738 M626 690 V738 M638 690 V738 M650 690 V738 M662 690 V738 M674 690 V738
        M922 690 V738 M934 690 V738 M946 690 V738 M958 690 V738 M970 690 V738 M982 690 V738 M994 690 V738 M1006 690 V738 M1018 690 V738 M1030 690 V738 M1042 690 V738 M1054 690 V738 M1066 690 V738 M1078 690 V738 M1090 690 V738 M1102 690 V738 M1114 690 V738 M1126 690 V738 M1138 690 V738 M1150 690 V738 M1162 690 V738 M1174 690 V738 M1186 690 V738 M1198 690 V738 M1210 690 V738 M1222 690 V738 M1234 690 V738 M1246 690 V738"/>

      <!-- The pavement, the kerb and the road, all wet. -->
      <rect x="-20" y="730" width="1640" height="66" fill="#26201b"/>
      <path stroke="#15110e" stroke-width="1.5" d="M-20 752 H1620 M-20 774 H1620 M60 730 V752 M180 730 V752 M300 730 V752 M420 730 V752 M540 730 V752 M660 730 V752 M940 730 V752 M1060 730 V752 M1180 730 V752 M1300 730 V752 M1420 730 V752 M1540 730 V752
        M0 752 V774 M120 752 V774 M240 752 V774 M360 752 V774 M480 752 V774 M600 752 V774 M720 752 V774 M840 752 V774 M960 752 V774 M1080 752 V774 M1200 752 V774 M1320 752 V774 M1440 752 V774 M1560 752 V774
        M60 774 V796 M180 774 V796 M300 774 V796 M420 774 V796 M540 774 V796 M660 774 V796 M780 774 V796 M900 774 V796 M1020 774 V796 M1140 774 V796 M1260 774 V796 M1380 774 V796 M1500 774 V796"/>
      <ellipse cx="800" cy="732" rx="120" ry="6" fill="url(#ha-contact)" opacity=".7"/>
      <!-- A puddle on the flags, holding the lamp. -->
      <ellipse class="night-only" cx="420" cy="772" rx="110" ry="8" fill="#3a3229" opacity=".9"/>
      <rect x="-20" y="796" width="1640" height="8" fill="#4a4034"/>
      <rect x="-20" y="804" width="1640" height="96" fill="url(#ha-road)"/>
      <rect x="-20" y="804" width="1640" height="96" fill="url(#ha-setts)"/>
      <!-- Leaves gathered in the gutter. -->
      <g fill="#5c3b1d">
        <path d="M120 806 c4 -4 10 -3 12 0 c-3 3 -9 4 -12 0z"/><path fill="#7a5428" d="M470 805 c5 -5 12 -4 14 0 c-3 4 -10 5 -14 0z"/>
        <path d="M486 808 c3 -3 8 -3 10 0 c-2 3 -7 3 -10 0z"/><path fill="#4a3220" d="M1010 806 c4 -4 10 -3 12 0 c-3 3 -9 4 -12 0z"/>
        <path fill="#7a5428" d="M1390 805 c5 -5 12 -4 14 0 c-3 4 -10 5 -14 0z"/><path d="M760 724 c3 -3 8 -3 10 0 c-2 3 -7 3 -10 0z"/>
      </g>

      <!-- Reflections in the wet road: the street lamp, and the last window until it goes out. -->
      <g class="glimmer night-only">
        <rect x="216" y="808" width="32" height="92" fill="url(#ha-streak)"/>
        <rect x="380" y="768" width="60" height="2" fill="#e9b062" opacity=".5"/><rect x="396" y="773" width="34" height="1.6" fill="#e9b062" opacity=".35"/>
      </g>
      <g class="hall-light night-only"><rect x="972" y="808" width="26" height="70" fill="url(#ha-streak)" opacity=".5"/></g>

      <!--day:carriage-->
      <!-- The canopy's columns, out at the kerb. -->
      <g fill="#100d0b">
        <rect x="656" y="542" width="7" height="256"/><rect x="937" y="542" width="7" height="256"/>
        <rect x="652" y="790" width="15" height="8"/><rect x="933" y="790" width="15" height="8"/>
        <path d="M663 548 q18 2 26 -6 h-4 q-6 4 -22 2z M937 548 q-18 2 -26 -6 h4 q6 4 22 2z"/>
      </g>

      <!-- The street lamp. -->
      <g fill="#0e0b09">
        <path d="M222 802 L226 770 L228 486 H236 L238 770 L242 802Z"/>
        <rect x="210" y="796" width="44" height="8"/>
        <rect x="206" y="478" width="52" height="4"/>
        <path d="M212 470 L218 420 H246 L252 470Z" opacity=".35"/>
        <path d="M208 472 h48 v6 h-48z M214 420 h36 l-6 -10 h-24z M228 410 l4 -10 l4 10z"/>
        <path fill="none" stroke="#0e0b09" stroke-width="2.2" d="M212 470 L218 420 M252 470 L246 420 M232 420 V470"/>
      </g>
      <!--day:lamp-glass-->
      <g class="gaslight night-only">
        <ellipse cx="232" cy="450" rx="9" ry="14" fill="url(#ha-flame)"/>
        <rect width="1600" height="900" fill="url(#ha-gaslight)"/>
      </g>
      <ellipse cx="232" cy="802" rx="40" ry="5" fill="url(#ha-contact)"/>

      <ellipse class="fog night-only" cx="800" cy="760" rx="1000" ry="26" fill="#6a5c4a" opacity=".22" filter="url(#ln-blur)"/>
      <!--day:sunbeams-->
      <rect class="night-only" width="1600" height="900" fill="url(#ha-dark)"/>
    </g>
    <!-- Rain, and brighter where it falls through the lamplight. -->
    <g class="night-only">
    <g class="drizzle drizzle-far" opacity=".1"><rect x="-200" y="-400" width="2000" height="1600" fill="url(#ha-rain)"/></g>
    <g class="drizzle drizzle-near" opacity=".14"><rect x="-200" y="-500" width="2000" height="1700" fill="url(#ha-rain-near)"/></g>
    <g clip-path="url(#ha-lamp-rain)">
      <g class="drizzle drizzle-near" opacity=".4"><rect x="-200" y="-500" width="2000" height="1700" fill="url(#ha-rain-near)"/></g>
    </g>
    </g>
    <g class="leaves">
      <path class="leaf" fill="#7a5428" style="--y: 610px; --dur: 8.0s; --delay: -1.5s" d="M0 0 c5.8 -7.3 14.6 -5.8 17.5 0 c-4.4 5.8 -13.1 7.3 -17.5 0z"/>
      <path class="leaf" fill="#5c3b1d" style="--y: 430px; --dur: 9.4s; --delay: -6.0s" d="M0 0 c3.9 -4.8 9.6 -3.9 11.6 0 c-2.9 3.9 -8.7 4.8 -11.6 0z"/>
      <path class="leaf" fill="#4a3220" style="--y: 720px; --dur: 7.2s; --delay: -3.1s" d="M0 0 c5.1 -6.3 12.7 -5.1 15.2 0 c-3.8 5.1 -11.4 6.3 -15.2 0z"/>
      <path class="leaf" fill="#7a5428" style="--y: 300px; --dur: 10.4s; --delay: -8.2s" d="M0 0 c3.3 -4.1 8.2 -3.3 9.9 0 c-2.5 3.3 -7.4 4.1 -9.9 0z"/>
      <path class="leaf" fill="#5c3b1d" style="--y: 780px; --dur: 8.8s; --delay: -4.6s" d="M0 0 c4.6 -5.8 11.6 -4.6 13.9 0 c-3.5 4.6 -10.5 5.8 -13.9 0z"/>
    </g>
  </svg>`;
  if (!day) return svg;
  return withDayParts(inDaylight(svg, HALL_KEEP), spring ? { ...HALL_DAY, bill: HALL_SPRING_BILL } : HALL_DAY);
};

// Colours kept as they are by day: the sky's own, the clouds white, the print on the bills.
const HALL_KEEP = {
  ...DAY_SKY, '#0f1013': '#ffffff', '#2a2018': '#2a2018',
  // Cream stucco in the sun, and the tall windows full of sky.
  '#3a3129': '#efe2c4', '#2c251f': '#e2d2ae', '#1e1915': '#cdbb94',
  '#2a2a2c': '#b7cfe6', '#121315': '#86a5c4', '#0b0b0c': '#6a87a6',
  // The name in the frieze stays dark enough to read; the terraces either side are brick, their windows sky.
  '#5e5040': '#7a5f3c',
  // The doors painted green, the fanlight's glass full of sky, the lyre in the gable gilded.
  '#1c120a': '#2f5a3e', '#0f0c0a': '#9cbad6', '#4e4236': '#c39a3e', '#15110e': '#a86e56', '#14100d': '#9a6450', '#0c0a08': '#86a2c0',
};

// The sun's glare in one window, each window its own. Four kinds, taken in turn so that neighbours
// differ: thin streaks leaning to the right; one broad soft wash; a bright corner where the sky is
// caught, with a streak below it; or only a faint line. Where, how wide and how bright come from
// `seed`. `shape` is the glass's outline, so the glare stays inside it.
function hallGlare(shape, x, y, w, h, seed) {
  let n = Math.imul(seed ^ 0x9e3779b9, 2654435761) >>> 0;
  const rnd = () => { n ^= n << 13; n >>>= 0; n ^= n >>> 17; n ^= n << 5; n >>>= 0; return n / 4294967296; };
  const band = (at, width, lean, top, glow) => {
    const x0 = x + at * w;
    const x1 = x0 + width * w;
    const yTop = y + top * h;
    return `<path opacity="${glow.toFixed(2)}" d="M${x0.toFixed(1)} ${y + h} L${(x0 + lean * w).toFixed(1)} ${yTop.toFixed(1)} H${(x1 + lean * w).toFixed(1)} L${x1.toFixed(1)} ${y + h}Z"/>`;
  };
  const kind = seed % 4;
  let glare = '';
  if (kind === 0) {
    let at = 0.02 + rnd() * 0.2;
    for (let k = 0; k < 2 + Math.floor(rnd() * 2) && at < 0.8; k++) {
      const width = 0.05 + rnd() * 0.12;
      glare += band(at, width, 0.25 + rnd() * 0.2, rnd() * 0.3, (k ? 0.16 : 0.34) + rnd() * 0.12);
      at += width + 0.1 + rnd() * 0.2;
    }
  } else if (kind === 1) {
    glare = band(0.05 + rnd() * 0.15, 0.35 + rnd() * 0.2, 0.3 + rnd() * 0.15, 0, 0.16 + rnd() * 0.1);
  } else if (kind === 2) {
    const reach = 0.35 + rnd() * 0.2;
    glare = `<path opacity="${(0.3 + rnd() * 0.12).toFixed(2)}" d="M${x} ${y + h * reach} V${y} H${(x + w * (0.5 + rnd() * 0.3)).toFixed(1)}Z"/>`
      + band(0.45 + rnd() * 0.2, 0.06 + rnd() * 0.06, 0.25, 0.4 + rnd() * 0.2, 0.2);
  } else {
    glare = band(0.2 + rnd() * 0.5, 0.04 + rnd() * 0.04, 0.3, 0.1 + rnd() * 0.3, 0.14 + rnd() * 0.08);
  }
  return `<defs><clipPath id="ha-glare-${seed}">${shape}</clipPath></defs><g clip-path="url(#ha-glare-${seed})" fill="#ffffff">${glare}</g>`;
}

// A chimney stack by day: brick, a stone cap, a row of clay pots, and a little smoke from one.
function hallChimney(x, y, w, h, pots) {
  const gap = w / pots;
  const potsSvg = Array.from({ length: pots }, (_, k) => {
    const px = x + gap * k + gap / 2;
    return `<path fill="#b5653e" d="M${px - 5} ${y - 4} L${px - 4} ${y - 20} H${px + 4} L${px + 5} ${y - 4}Z"/>
      <rect x="${px - 6}" y="${y - 23}" width="12" height="4" fill="#c97a52"/><rect x="${px - 5}" y="${y - 6}" width="10" height="3" fill="#8e4a2c"/>`;
  }).join('');
  const px = x + gap / 2;
  return `<g>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#ha-brick)"/>
    <rect x="${x - 4}" y="${y - 5}" width="${w + 8}" height="7" fill="#e6d8b8"/>
    <rect x="${x - 4}" y="${y + 2}" width="${w + 8}" height="2" fill="#9a8a6a" opacity=".5"/>
    ${potsSvg}
    <g class="smoke" fill="#f2ede4" opacity=".55" filter="url(#ln-blur)">
      <ellipse cx="${px}" cy="${y - 34}" rx="8" ry="6"/><ellipse cx="${px + 14}" cy="${y - 52}" rx="14" ry="8" opacity=".7"/><ellipse cx="${px + 36}" cy="${y - 66}" rx="20" ry="9" opacity=".45"/>
    </g>
  </g>`;
}

// A sash window in a brick wall by day: stone lintel and sill, white frame, glazing bars, sky in
// the glass with two streaks of glare (as in the hall's windows).
function hallSash(x, y, w, h, seed) {
  const bars = w > 80 ? `M${x + w / 3} ${y} V${y + h} M${x + (2 * w) / 3} ${y} V${y + h}` : `M${x + w / 2} ${y} V${y + h}`;
  return `<g>
    <rect x="${x - 6}" y="${y - 10}" width="${w + 12}" height="9" fill="#e6d8b8"/>
    <rect x="${x - 7}" y="${y + h + 1}" width="${w + 14}" height="7" fill="#e6d8b8"/>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#86a2c0"/>
    <rect x="${x}" y="${y}" width="${w}" height="${h * 0.45}" fill="#b0c8e0" opacity=".7"/>
    ${hallGlare(`<rect x="${x}" y="${y}" width="${w}" height="${h}"/>`, x, y, w, h, seed)}
    <path fill="none" stroke="#fbf5e8" stroke-width="3" d="M${x} ${y + h / 2} H${x + w} ${bars}"/>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="#fbf5e8" stroke-width="4"/>
  </g>`;
}

// A panelled wooden front door, with its fanlight, step and brass knob.
function hallDoor(x, y, w, h) {
  const fan = 30;
  return `<g>
    <rect x="${x - 6}" y="${y - 6}" width="${w + 12}" height="${h + 6}" fill="#e6d8b8"/>
    <rect x="${x}" y="${y}" width="${w}" height="${fan}" fill="#9cbad6"/>
    <path fill="none" stroke="#fbf5e8" stroke-width="2.5" d="M${x} ${y + fan} H${x + w} M${x + w / 2} ${y} V${y + fan} M${x + w / 4} ${y} V${y + fan} M${x + (3 * w) / 4} ${y} V${y + fan}"/>
    <rect x="${x}" y="${y + fan + 2}" width="${w}" height="${h - fan - 2}" fill="#7a4a26"/>
    <g fill="none" stroke="#4e2e16" stroke-width="2">
      <rect x="${x + 8}" y="${y + fan + 12}" width="${w / 2 - 12}" height="${(h - fan) * 0.38}"/>
      <rect x="${x + w / 2 + 4}" y="${y + fan + 12}" width="${w / 2 - 12}" height="${(h - fan) * 0.38}"/>
      <rect x="${x + 8}" y="${y + fan + 22 + (h - fan) * 0.38}" width="${w / 2 - 12}" height="${(h - fan) * 0.4}"/>
      <rect x="${x + w / 2 + 4}" y="${y + fan + 22 + (h - fan) * 0.38}" width="${w / 2 - 12}" height="${(h - fan) * 0.4}"/>
    </g>
    <path stroke="#9a6236" stroke-width="1" opacity=".6" d="M${x + 3} ${y + fan + 4} V${y + h - 2} M${x + w - 3} ${y + fan + 4} V${y + h - 2}"/>
    <circle cx="${x + w - 12}" cy="${y + fan + (h - fan) * 0.52}" r="3.2" fill="#c39a3e"/>
    <rect x="${x - 8}" y="${y + h - 4}" width="${w + 16}" height="6" fill="#d8c6a0"/>
  </g>`;
}

const HALL_DAY = {
  // The sun, up behind the right-hand terrace, and its warmth across the sky.
  sun: `<defs><radialGradient id="ha-sun" cx="1380" cy="70" r="520" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#fff6d8" stop-opacity=".95"/><stop offset=".12" stop-color="#ffeab0" stop-opacity=".55"/>
      <stop offset=".5" stop-color="#ffe0a0" stop-opacity=".12"/><stop offset="1" stop-color="#ffe0a0" stop-opacity="0"/></radialGradient></defs>
    <rect width="1600" height="900" fill="url(#ha-sun)"/>`,
  // Window boxes under the ballroom windows, full of red and white geraniums.
  flowers: [438, 615, 800, 985, 1162].map((x) => `<g transform="translate(${x} 472)">
      <rect x="-50" y="0" width="100" height="16" fill="#6a4426"/><rect x="-52" y="-2" width="104" height="4" fill="#82552f"/>
      <g fill="#3f6a2c"><ellipse cx="-34" cy="-6" rx="14" ry="8"/><ellipse cx="-8" cy="-8" rx="16" ry="9"/><ellipse cx="18" cy="-6" rx="15" ry="8"/><ellipse cx="38" cy="-5" rx="11" ry="7"/></g>
      <g fill="#c8322a"><circle cx="-38" cy="-12" r="4"/><circle cx="-14" cy="-15" r="4.5"/><circle cx="12" cy="-13" r="4"/><circle cx="34" cy="-11" r="3.6"/></g>
      <g fill="#f4ece0"><circle cx="-26" cy="-10" r="3"/><circle cx="0" cy="-13" r="3.2"/><circle cx="24" cy="-11" r="3"/></g>
    </g>`).join(''),
  // Dressing the front for a full house: gilt letters, capitals on the pilasters, keystones over the
  // arches, white window frames, and a flag on the gable.
  dressing: `
    <text x="801.5" y="211.5" text-anchor="middle" font-family="IM Fell English SC, serif" font-size="34" letter-spacing="12" fill="#5a3f1c" opacity=".55">EXCELSIOR ROOMS</text>
    <text x="800" y="210" text-anchor="middle" font-family="IM Fell English SC, serif" font-size="34" letter-spacing="12" fill="#c39a3e">EXCELSIOR ROOMS</text>
    <g fill="#f6eedc">${[346, 514, 699, 883, 1068, 1236].map((x) => `<rect x="${x - 4}" y="231" width="26" height="9"/><rect x="${x - 3}" y="240" width="24" height="3" fill="#c39a3e"/><rect x="${x - 4}" y="497" width="26" height="9"/>`).join('')}</g>
    ${[438, 615, 800, 985, 1162].map((x, k) => hallGlare(`<path d="M${x - 46} 470 V296 A46 46 0 0 1 ${x + 46} 296 V470Z"/>`, x - 46, 250, 92, 220, 11 + k)).join('')}
    ${[438, 615, 800, 985, 1162].map((x) => `<path fill="none" stroke="#fbf5e8" stroke-width="3" d="M${x - 46} 470 V296 A46 46 0 0 1 ${x + 46} 296 V470"/>
      <path fill="#f6eedc" stroke="#c9b48a" stroke-width="1" d="M${x - 9} 240 h18 l-4 14 h-10z"/>`).join('')}
    ${[362, 1238].map((x) => `<path stroke="#5a4a36" stroke-width="2.5" d="M${x} 126 V84"/>
      <path fill="#b8332a" d="M${x + 1} 85 h30 l-7 7 l7 7 h-30z"/><circle cx="${x}" cy="83" r="2.5" fill="#c39a3e"/>`).join('')}`,
  // Brick for the houses either side: courses of stretchers, the joints a little paler.
  'bricks-left': `<defs><pattern id="ha-brick" width="36" height="16" patternUnits="userSpaceOnUse">
      <rect width="36" height="16" fill="#a86e56"/>
      <path fill="none" stroke="#d2ab92" stroke-width="1.6" d="M0 .8 H36 M0 8.8 H36 M.8 0 V8 M18.8 8 V16"/>
      <rect x="3" y="2.5" width="12" height="4" fill="#b87a60" opacity=".5"/><rect x="22" y="10.5" width="10" height="4" fill="#94604a" opacity=".5"/>
    </pattern></defs>
    <path fill="url(#ha-brick)" d="M-20 730 V150 H120 V118 h14 v-10 h40 v10 h14 V150 H336 V730Z"/>`,
  'bricks-right': `<path fill="url(#ha-brick)" d="M1264 730 V176 H1440 V150 h12 v-8 h36 v8 h12 V176 H1620 V730Z"/>`
    + hallChimney(1440, 132, 60, 44, 3) + hallChimney(1286, 150, 34, 26, 2),
  'chimney-left': hallChimney(116, 92, 76, 58, 4) + hallChimney(286, 128, 36, 22, 2),
  // The brick houses' windows: white sash frames, a stone lintel and sill, glazing bars, and the
  // same glare as the hall's glass. The right-hand house's door is panelled wood.
  'terrace-left': [[40, 200, 56, 88], [190, 200, 56, 88], [40, 350, 56, 88], [190, 350, 56, 88], [30, 540, 120, 140]]
    .map(([x, y, w, h], k) => hallSash(x, y, w, h, 31 + k)).join(''),
  'terrace-right': [[1330, 226, 56, 86], [1490, 226, 56, 86], [1330, 372, 56, 86], [1490, 372, 56, 86], [1440, 560, 130, 120]]
    .map(([x, y, w, h], k) => hallSash(x, y, w, h, 41 + k)).join('') + hallDoor(1310, 548, 66, 182),
  // The street lamp's glass by day: pale panes in the frame, not see-through.
  'lamp-glass': `<path fill="#e3ebef" opacity=".9" d="M214.5 468 L219.5 422 H244.5 L249.5 468Z"/>
    <path fill="#ffffff" opacity=".55" d="M218 464 L222 426 h5 L224 464Z"/>
    <path fill="none" stroke="#5a4a3c" stroke-width="2.2" d="M212 470 L218 420 M252 470 L246 420 M232 420 V470"/>`,
  // A carriage waiting at the kerb: a brougham, its shafts resting on the road.
  carriage: `<g transform="translate(1010 -38)">
      <ellipse cx="110" cy="880" rx="120" ry="8" fill="#000" opacity=".18"/>
      <path fill="none" stroke="#2a1e16" stroke-width="3.5" stroke-linecap="round" d="M186 834 L282 876 M186 840 L276 880"/>
      <path fill="#2d3e5a" d="M30 760 H170 Q182 760 184 772 L190 830 H36 Q26 830 26 818 V772 Q26 760 30 760Z"/>
      <path fill="#22304a" d="M20 830 H196 V842 H20Z"/>
      <rect x="40" y="772" width="56" height="34" rx="3" fill="#a9c6e0"/>
      <rect x="108" y="770" width="58" height="52" rx="3" fill="none" stroke="#c39a3e" stroke-width="1.6"/>
      <rect x="114" y="776" width="46" height="24" rx="2" fill="#a9c6e0"/>
      <path fill="#fbf5e8" opacity=".6" d="M44 776 h10 l-6 26 h-4z M118 780 h8 l-5 18 h-3z"/>
      <circle cx="152" cy="808" r="2.4" fill="#c39a3e"/>
      <circle cx="20" cy="790" r="5" fill="#e3ebef" stroke="#c39a3e" stroke-width="1.5"/>
      ${[[60, 852, 26], [168, 846, 32]].map(([cx, cy, rad]) => `<g>
        <circle cx="${cx}" cy="${cy}" r="${rad}" fill="none" stroke="#1c1410" stroke-width="5"/>
        <circle cx="${cx}" cy="${cy}" r="${rad - 3}" fill="none" stroke="#c9a23c" stroke-width="2"/>
        ${Array.from({ length: 6 }, (_, k) => {
          const dx = (Math.cos((k * Math.PI) / 6) * (rad - 4)).toFixed(1);
          const dy = (Math.sin((k * Math.PI) / 6) * (rad - 4)).toFixed(1);
          return `<path stroke="#c9a23c" stroke-width="2.4" d="M${cx} ${cy} l${dx} ${dy} M${cx} ${cy} l${-dx} ${-dy}"/>`;
        }).join('')}
        <circle cx="${cx}" cy="${cy}" r="5" fill="#1c1410"/></g>`).join('')}
    </g>`,
  // Sunlight slanting in from the top right corner, in broad soft beams.
  sunbeams: `<defs><linearGradient id="ha-beam" x1="1" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#fff4d2" stop-opacity=".5"/><stop offset=".6" stop-color="#fff0c8" stop-opacity=".12"/><stop offset="1" stop-color="#fff0c8" stop-opacity="0"/></linearGradient></defs>
    <g style="mix-blend-mode: screen">
      <path fill="url(#ha-beam)" d="M1640 -20 L1500 -20 L700 900 L980 900Z"/>
      <path fill="url(#ha-beam)" opacity=".7" d="M1640 60 L1640 -20 L1160 900 L1360 900Z"/>
      <path fill="url(#ha-beam)" opacity=".55" d="M1420 -20 L1330 -20 L360 900 L520 900Z"/>
    </g>`,
  // A striped awning over the canopy, scalloped at its edge.
  awning: `<defs><pattern id="ha-stripes" width="32" height="40" patternUnits="userSpaceOnUse">
      <rect width="16" height="40" fill="#b8332a"/><rect x="16" width="16" height="40" fill="#f6eedc"/></pattern></defs>
    <path fill="url(#ha-stripes)" d="M640 516 H960 L966 540 H634Z"/>
    <path fill="url(#ha-stripes)" d="M634 540 h332 v4 ${Array.from({ length: 20 }, () => 'q-8.3 10 -16.6 0').join(' ')}Z"/>
    <path stroke="#7a2a22" stroke-width="1.5" d="M640 516 H960"/>`,
  // The ground-floor windows open for the season: sky in the glass, lace curtains drawn back.
  windows: [392, 1108, 948].map((x, k) => `<g transform="translate(${x} 562)">
      <rect x="-4" y="-4" width="108" height="128" fill="#d8c6a0"/>
      <rect width="100" height="120" fill="#8eaecd"/><rect width="100" height="50" fill="#b9d0e6" opacity=".8"/>
      <path fill="#f6f0e2" opacity=".9" d="M0 0 H22 C14 40 18 80 6 120 H0Z M100 0 H78 C86 40 82 80 94 120 H100Z"/>
      ${hallGlare('<rect width="100" height="120"/>', 0, 0, 100, 120, 21 + k)}
      <path stroke="#7a6248" stroke-width="3" d="M50 0 V120 M0 60 H100"/>
      <rect x="-6" y="118" width="112" height="7" fill="#c4b088"/>
    </g>`).join(''),
  // SOLD OUT pasted across the bill.
  bill: `<g transform="rotate(-14 612 620)">
      <rect x="548" y="604" width="128" height="26" fill="#b8332a"/>
      <text x="612" y="623" text-anchor="middle" font-family="IM Fell English SC, serif" font-size="19" textLength="104" lengthAdjust="spacingAndGlyphs" fill="#fbf1dc">SOLD OUT</text>
    </g>`,
};

// The epilogue's bill [R20.11]: the season's strip, in the Rooms' green, OPEN AGAIN AT EASTER.
const HALL_SPRING_BILL = `<g transform="rotate(-14 612 620)">
      <rect x="546" y="603" width="132" height="28" fill="#2f6a44"/>
      <text x="612" y="616" text-anchor="middle" font-family="IM Fell English SC, serif" font-size="11" textLength="96" lengthAdjust="spacingAndGlyphs" fill="#fbf1dc">OPEN AGAIN</text>
      <text x="612" y="627.5" text-anchor="middle" font-family="IM Fell English SC, serif" font-size="9" textLength="60" lengthAdjust="spacingAndGlyphs" fill="#fbf1dc">AT EASTER</text>
    </g>`;
