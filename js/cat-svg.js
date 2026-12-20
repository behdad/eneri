// The front-page cat, inline so a tap can make it swat (see .swat below).
// It's icons/cat.svg plus a 2.4s intro (the dot drops in and bounces, the
// cat swats it, then the idle loop), with ids and keyframes prefixed mc-
// and every rule scoped to .mascot-svg so nothing leaks into the page.
import { S, B, glow, PARROT } from './costumes.js'; // (shading, as the costumes': pd-lit, pd-ball)

export const CAT_SVG = `<svg class="mascot mascot-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="160" height="160">
  <style>
    /* Intro (2.4s, once): the dot drops in and bounces, the eye follows it,
       the cat winds up and swats it high, it lands; then the idle loop of
       cat.svg takes over (tail sway, paw bat, dot hop, blink).  Each idle
       animation is listed after its intro one and starts when the intro
       ends, so it takes over from the same resting pose. */
    .mascot-svg #mc-tail { transform-origin: 60px 170px; animation: mc-sway 3.2s ease-in-out infinite; }
    .mascot-svg #mc-paw { transform-origin: 118px 128px; animation: mc-paw-in 2.4s ease-in-out, mc-bat 2.4s ease-in-out 2.4s infinite; }
    .mascot-svg #mc-dot { transform-box: view-box; transform-origin: 170px 70px; /* (the ball's middle) */ animation: mc-dot-in 2.4s linear, mc-hop 2.4s ease-in-out 2.4s infinite; }
    .mascot-svg #mc-pupil { animation: mc-look 2.4s ease-in-out; }
    .mascot-svg #mc-head { transform-origin: 96px 80px; animation: mc-head-in 2.4s ease-in-out; }
    .mascot-svg #mc-eye { transform-box: fill-box; transform-origin: center; animation: mc-blink 4.6s 2.4s infinite; }
    @keyframes mc-dot-in {
      /* The whole flight stays inside the 200×200 frame: the dot pops in
         near the top-right corner rather than sliding in through its edge. */
      0% { transform: translate(14px, -54px) scale(.3); opacity: 0; animation-timing-function: ease-in; }
      9% { transform: translate(13px, -44px) scale(1); opacity: 1; animation-timing-function: ease-in; }
      22% { transform: translate(12px, 0); animation-timing-function: ease-out; }
      31% { transform: translate(16px, -22px); animation-timing-function: ease-in; }
      40% { transform: translate(8px, 0); animation-timing-function: ease-out; }
      46% { transform: translate(6px, -6px); animation-timing-function: ease-in; }
      52% { transform: translate(0, 0); animation-timing-function: ease-out; }
      70% { transform: translate(-8px, -54px); animation-timing-function: ease-in; }
      86% { transform: translate(0, 0); animation-timing-function: ease-out; }
      92% { transform: translate(1px, -7px); animation-timing-function: ease-in; }
      100% { transform: translate(0, 0); }
    }
    @keyframes mc-paw-in {
      0%, 30% { transform: rotate(0deg); }
      46% { transform: rotate(12deg); }
      54% { transform: rotate(-16deg); }
      64% { transform: rotate(5deg); }
      74%, 100% { transform: rotate(0deg); }
    }
    @keyframes mc-look {
      0% { transform: translate(3px, -2px); }
      22% { transform: translate(2px, 1px); }
      52% { transform: translate(0, 1px); }
      68% { transform: translate(-1px, -2px); }
      86%, 100% { transform: translate(0, 0); }
    }
    @keyframes mc-head-in {
      0%, 20% { transform: rotate(0deg); }
      46% { transform: rotate(4deg) translateY(2px); }
      66% { transform: rotate(-3deg) translateY(-3px); }
      86%, 100% { transform: rotate(0deg); }
    }
    @keyframes mc-sway {
      0%, 100% { transform: rotate(0deg); }
      50% { transform: rotate(9deg); }
    }
    @keyframes mc-bat {
      0%, 55%, 100% { transform: rotate(0deg); }
      68% { transform: rotate(-14deg); }
      78% { transform: rotate(6deg); }
    }
    @keyframes mc-hop {
      0%, 66%, 100% { transform: translate(0, 0); }
      76% { transform: translate(4px, -14px) rotate(24deg); }
      86% { transform: translate(2px, -3px) rotate(8deg); }
    }
    @keyframes mc-blink {
      0%, 92%, 100% { transform: scaleY(1); }
      95% { transform: scaleY(.1); }
    }
    /* After a tap the cat is .idle (the loop without the intro, so the
       intro doesn't replay when .swat comes off) and .swat for one swat:
       wind up, swat the dot high, watch it come down. */
    .mascot-svg.idle #mc-paw { animation: mc-bat 2.4s ease-in-out infinite; }
    .mascot-svg.idle #mc-dot { animation: mc-hop 2.4s ease-in-out infinite; }
    .mascot-svg.idle #mc-pupil, .mascot-svg.idle #mc-head { animation: none; }
    .mascot-svg.idle #mc-eye { animation: mc-blink 4.6s infinite; }
    .mascot-svg.swat #mc-paw { animation: mc-swat .9s ease-in-out; }
    .mascot-svg.paw #mc-paw { animation: mc-swat .7s ease-in-out; }
    .mascot-svg.wanting #mc-paw { animation: mc-want .45s ease-in-out infinite alternate; }
    @keyframes mc-want { from { transform: rotate(10deg); } to { transform: rotate(-18deg); } }
    .mascot-svg.swat #mc-dot { animation: mc-fly .9s linear; }
    .mascot-svg.swat #mc-pupil { animation: mc-watch .9s ease-in-out; }
    .mascot-svg.swat #mc-head { animation: mc-nod .9s ease-in-out; }
    @keyframes mc-swat { 0% { transform: rotate(0deg); } 28% { transform: rotate(12deg); } 46% { transform: rotate(-16deg); } 62% { transform: rotate(5deg); } 80%, 100% { transform: rotate(0deg); } }
    @keyframes mc-fly {
      0%, 40% { transform: translate(0, 0); animation-timing-function: ease-out; }
      66% { transform: translate(-6px, -54px) rotate(-200deg); animation-timing-function: ease-in; }
      88% { transform: translate(0, 0) rotate(-340deg); animation-timing-function: ease-out; }
      94% { transform: translate(1px, -6px) rotate(-354deg); animation-timing-function: ease-in; }
      100% { transform: translate(0, 0) rotate(-360deg); }
    }
    @keyframes mc-watch { 0%, 40% { transform: translate(0, 0); } 64% { transform: translate(-1px, -2px); } 90%, 100% { transform: translate(0, 0); } }
    @keyframes mc-nod { 0%, 40% { transform: rotate(0deg); } 64% { transform: rotate(-3deg) translateY(-3px); } 90%, 100% { transform: rotate(0deg); } }
    /* Left alone a while (sleepyCat in app.js), the cat dozes: its eye
       shut, its paw down, the dot still, its head nodding slowly. */
    .mascot-svg.sleep #mc-eye { animation: none; transform: scaleY(.08); }
    .mascot-svg.sleep #mc-paw { animation: none; transform: rotate(75deg); transition: transform .9s ease-in-out; }
    /* With the paw down, the yarn drops to the sill beside it: a bounce, and
       it rolls a little, its loose end toward the paw.  Woken (the stretch),
       the cat picks it back up. */
    .mascot-svg.sleep #mc-dot { animation: mc-drop 1.1s .3s both; }
    .mascot-svg.stretch #mc-dot { animation: mc-pickup .7s ease-out; }
    @keyframes mc-drop {
      0% { transform: none; animation-timing-function: ease-in; }
      45% { transform: translate(5px, 95px) rotate(45deg); animation-timing-function: ease-out; }
      62% { transform: translate(7px, 85px) rotate(62deg); animation-timing-function: ease-in; }
      78% { transform: translate(8px, 95px) rotate(74deg); animation-timing-function: ease-out; }
      88% { transform: translate(8px, 92px) rotate(77deg); animation-timing-function: ease-in; }
      100% { transform: translate(8px, 95px) rotate(78deg); }
    }
    @keyframes mc-pickup { 0% { transform: translate(8px, 95px) rotate(78deg); } 55% { transform: translate(2px, -8px) rotate(-10deg); } 100% { transform: none; } }
    .mascot-svg.sleep #mc-head { animation: mc-doze 3.6s ease-in-out infinite; }
    .mascot-svg.sleep #mc-tail { animation: mc-sway 8s ease-in-out infinite; }
    /* Its dot held (dotToy in app.js): no animations, the dot and the eye
       follow the finger, and the dot may leave the frame. */
    .mascot-svg.dragging { overflow: visible; }
    .mascot-svg #mc-cat { transform-box: view-box; transform-origin: 100px 0; transition: transform .28s ease-in-out; }
    .mascot-svg.flip #mc-cat { transform: scaleX(-1); }
    .mascot-svg.dragging #mc-dot, .mascot-svg.dragging #mc-pupil { animation: none; }
    /* Stroked (strokeable in app.js): the eye shut in contentment. */
    /* At night (the dark theme, or night outside the window): the eyes
       glow and the pupil opens wide. */
    html.dark .mascot-svg #mc-eye > path, html.dark .mascot-svg #mc-wink,
    .mascot-svg.glow #mc-eye > path, .mascot-svg.glow #mc-wink { fill: #ffd84d; filter: drop-shadow(0 0 2px #ffe58a) drop-shadow(0 0 6px rgb(255 210 70 / 75%)); }
    html.dark .mascot-svg #mc-wink, .mascot-svg.glow #mc-wink { fill: none; stroke: #ffd84d; }
    html.dark .mascot-svg #mc-pupil ellipse, .mascot-svg.glow #mc-pupil ellipse { transform: scaleX(2); transform-box: fill-box; transform-origin: center; transition: transform .6s; }
    .mascot-svg.purr #mc-eye { animation: none; transform: scaleY(.15); transition: transform .2s; }
    @keyframes mc-doze { 0%, 100% { transform: rotate(5deg) translateY(5px); } 50% { transform: rotate(8deg) translateY(8px); } }
    @media (prefers-reduced-motion: reduce) {
      .mascot-svg #mc-tail, #mc-paw, .mascot-svg #mc-dot, .mascot-svg #mc-eye, .mascot-svg #mc-pupil, .mascot-svg #mc-head { animation: none; }
      .mascot-svg #mc-cat { transition: none; }
    }
  </style>
  <!-- Shading: fur lit from the upper left; the ball of yarn, round. -->
  <defs>
    <radialGradient id="mc-fur" gradientUnits="userSpaceOnUse" cx="74" cy="58" r="135">
      <stop offset="0" stop-color="#3d3639"/><stop offset=".45" stop-color="#221e20"/><stop offset="1" stop-color="#121011"/>
    </radialGradient>
    <clipPath id="mc-body"><path d="M58 176 C 46 140, 62 108, 100 104 C 138 108, 154 140, 142 176 Z"/></clipPath>
    <radialGradient id="mc-ball" cx=".38" cy=".34" r=".72">
      <stop offset="0" stop-color="#e5736b"/><stop offset=".55" stop-color="#c84e4e"/><stop offset="1" stop-color="#9c373b"/>
    </radialGradient>
    <clipPath id="mc-yarn"><circle cx="170" cy="70" r="11"/></clipPath>
    <!-- the open eye: warm amber, lighter in the middle; its shape, to keep the pupil and the lid's shadow inside -->
    <radialGradient id="mc-iris" gradientUnits="userSpaceOnUse" cx="114" cy="70" r="14">
      <stop offset="0" stop-color="#ffe680"/><stop offset=".55" stop-color="#f3c63c"/><stop offset="1" stop-color="#d9981c"/>
    </radialGradient>
    <!-- inside the ears: deeper pink toward the head -->
    <linearGradient id="mc-ear" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#f2bcc2"/><stop offset="1" stop-color="#c97b86"/>
    </linearGradient>
    <linearGradient id="mc-winkc" gradientUnits="userSpaceOnUse" x1="66" y1="0" x2="88" y2="0">
      <stop offset="0" stop-color="#d9981c"/><stop offset=".5" stop-color="#f8d24e"/><stop offset="1" stop-color="#d9981c"/>
    </linearGradient>
    <clipPath id="mc-eyeclip"><path d="M100 70 C 106 60, 122 60, 126 70 C 122 79, 106 79, 100 70 Z"/></clipPath>
  </defs>
  <!-- the cat (all but its yarn): turned round, mirrored, when the yarn's
       dragged to its left (sill.js dotToy) -->
  <g id="mc-cat">
  <!-- tail -->
  <g id="mc-tail">
    <path d="M60 170 C 22 170, 10 136, 24 112 C 32 98, 46 102, 42 114" fill="none" stroke="url(#mc-fur)" stroke-width="13" stroke-linecap="round"/>
    <!-- light along its outer side, and a few strokes of fur, as on the chest -->
    <path d="M21 154 C 15 142, 14 126, 20 116" fill="none" stroke="#6a6064" stroke-width="2.2" stroke-linecap="round" opacity=".38"/>
    <path d="M38 163.5q-2-1.4-4-2.3M34.5 167q-2-1.2-4-1.8M25 149q-1.2-2-1.8-4.2M28 147q-1-1.8-1.5-4M22.2 133v-4.2M25.2 132.5v-4M30.5 106.5q2-1 4.2-.9" fill="none" stroke="#6a6064" stroke-width="1.2" stroke-linecap="round" opacity=".5"/>
  </g>
  <!-- body -->
  <path d="M58 176 C 46 140, 62 108, 100 104 C 138 108, 154 140, 142 176 Z" fill="url(#mc-fur)"/>
  <!-- the head's shadow on the chest -->
  <ellipse cx="98" cy="111" rx="36" ry="9" fill="#000" opacity=".3" clip-path="url(#mc-body)"/>
  <!-- fur: little tufts of strokes, following the fur down the chest; lighter where the light falls -->
  <g fill="none" stroke-linecap="round" stroke-width="1.2" clip-path="url(#mc-body)">
    <path d="M86 122l-1.5 4M90 121.5v4.5M94 122l1.5 4M83 131l-1.5 4M87 130.5v4.5M91 131l1.5 4M97 130l-1 4M101 129.5v4.5M89 140l-1.2 4M93 139.5v4.5M70 142l-1.5 4.5M66 152l-1.2 4.5M73 151l-.5 4.5" stroke="#6a6064" opacity=".4"/>
    <path d="M128 142l1.5 4.5M132 151l1.2 4.5M125 152l.8 4.5M130 162l1 4.5" stroke="#000" opacity=".45"/>
    <g stroke="#0b0a0a" stroke-width="1.5" opacity=".5">
      <path d="M128 140q3 6 2 12M134 152q2 5 1 10M122 156q2 5 1 9"/>
    </g>
  </g>
  <!-- back paw -->
  <ellipse cx="80" cy="176" rx="17" ry="8" fill="url(#mc-fur)"/>
  <!-- toes: two little splits (soft paws, no claws) -->
  <path d="M74 170.5q-.8 3.2 0 6M84 170.3q.8 3.2 0 6" fill="none" stroke="#6a6064" stroke-width="1.3" stroke-linecap="round" opacity=".7"/>
  <!-- raised front paw, batting -->
  <g id="mc-paw">
    <path d="M118 128 C 128 116, 138 104, 148 96" fill="none" stroke="url(#mc-fur)" stroke-width="15" stroke-linecap="round"/>
    <!-- light along the arm's top, and fur running down it -->
    <path d="M121.5 117.5 C 127.5 110.5, 133.5 103.5, 140 98.3" fill="none" stroke="#6a6064" stroke-width="2" stroke-linecap="round" opacity=".38"/>
    <path d="M127.5 118.5l3.2-3.6M130.5 120l3-3.3M136 108.6l3-3.2M139 110l2.8-3" fill="none" stroke="#6a6064" stroke-width="1.2" stroke-linecap="round" opacity=".5"/>
    <circle cx="150" cy="93" r="9.5" fill="url(#mc-fur)"/>
    <!-- its pads, facing us: a big one and four toe beans, toward the paw's tip -->
    <g fill="#e7a1a8" transform="rotate(43 150 93)">
      <path d="M145.7 96.6q1.6-3.9 4.3-3.9t4.3 3.9q.6 2.1-1.2 2.3q-1.6-.7-3.1-.7t-3.1.7q-1.8-.2-1.2-2.3z"/>
      <ellipse cx="145.4" cy="91.3" rx="1.3" ry="1.7" transform="rotate(-25 145.4 91.3)"/>
      <ellipse cx="148.3" cy="89" rx="1.4" ry="1.9"/>
      <ellipse cx="151.7" cy="89" rx="1.4" ry="1.9"/>
      <ellipse cx="154.6" cy="91.3" rx="1.3" ry="1.7" transform="rotate(25 154.6 91.3)"/>
    </g>
  </g>
  <!-- head, tilted (the outer group moves in the intro) -->
  <g id="mc-head"><g transform="rotate(-10 96 76)">
    <path d="M58 62 L 59.7 27 Q 60 23 63 25.8 L 84 46 Z" fill="url(#mc-fur)"/>
    <path d="M134 62 L 132.3 27 Q 132 23 129 25.8 L 108 46 Z" fill="url(#mc-fur)"/>
    <path d="M64 52 L 64.8 36.5 Q 65 34 67 35.8 L 78 46 Z" fill="url(#mc-ear)"/>
    <path d="M128 52 L 127.2 36.5 Q 127 34 125 35.8 L 114 46 Z" fill="url(#mc-ear)"/>
    <!-- ear fur: a few pale tufts growing out of each ear -->
    <path d="M67 50.5q-1.2-4-.6-8.5M70.5 48.5q-.2-3.6 1-7M73.5 47.5q.6-2.6 2.2-4.6M125 50.5q1.2-4 .6-8.5M121.5 48.5q.2-3.6-1-7M118.5 47.5q-.6-2.6-2.2-4.6" fill="none" stroke="#efe6e8" stroke-width="1" stroke-linecap="round" opacity=".75"/>
    <ellipse cx="96" cy="74" rx="44" ry="38" fill="url(#mc-fur)"/>
    <!-- fur: cheek tufts, and a few strokes on the brow -->
    <path d="M55 78 47 84l7 0-5 6 8-2-3 6 9-5" fill="url(#mc-fur)"/>
    <path d="M137 78l8 6-7 0 5 6-8-2 3 6-9-5" fill="url(#mc-fur)"/>
    <g fill="none" stroke-linecap="round" stroke-width="1.4">
      <path d="M87 42l.6 5M92 40.5v5M97 41l-.4 5M89.5 48l.4 4M94.5 47.5l-.2 4" stroke="#6a6064" opacity=".45"/>
    </g>
    <!-- open eye, looking at the dot -->
    <g id="mc-eye">
      <path d="M100 70 C 106 60, 122 60, 126 70 C 122 79, 106 79, 100 70 Z" fill="url(#mc-iris)"/>
      <g clip-path="url(#mc-eyeclip)">
        <g id="mc-pupil">
          <ellipse cx="118" cy="69.5" rx="3" ry="7.5" fill="#1d1a1c"/>
          <circle cx="121" cy="66" r="1.8" fill="#fff"/>
          <circle cx="116.4" cy="73.6" r=".8" fill="#fff" opacity=".7"/>
        </g>
        <!-- the upper lid's shadow -->
        <path d="M99 69 C 106 59, 122 59, 127 69" fill="none" stroke="#8a5a10" stroke-width="3.2" opacity=".35"/>
      </g>
    </g>
    <!-- winking eye -->
    <path id="mc-wink" d="M66 70 C 72 76, 82 76, 88 69" fill="none" stroke="url(#mc-winkc)" stroke-width="3.5" stroke-linecap="round"/>
    <!-- nose and smirk -->
    <path d="M91.6 83.3Q96 82.3 100.4 83.3Q101.3 84 100.6 84.9L97.2 88.3Q96 89.3 94.8 88.3L91.4 84.9Q90.7 84 91.6 83.3Z" fill="#e7a1a8"/>
    <ellipse cx="94.4" cy="84.3" rx="1.4" ry=".7" fill="#fff" opacity=".45"/>
    <path d="M96 88 C 96 93, 90 95, 86 92 M 96 88 C 98 94, 106 96, 112 89" fill="none" stroke="#e7a1a8" stroke-width="2.2" stroke-linecap="round"/>
    <!-- whiskers -->
    <g stroke="#8a8086" stroke-width="1.6" stroke-linecap="round">
      <path d="M78 86 Q 62 79 50 84.5 M 78 90 Q 63 88.5 52 97" fill="none"/>
      <path d="M114 86 Q 130 77.5 142 82.5 M 114 90 Q 130 87.5 142 95.5" fill="none"/>
    </g>
  </g></g>
  </g>
  <!-- the dot (last, so dragged over the head, it stays in front) -->
  <g id="mc-dot">
    <!-- a ball of yarn, its loose end trailing down to the paw -->
    <path id="mc-end" d="M161.5 77.5 C 157 83, 152 81, 150 86 S 146 93, 142 92" fill="none" stroke="#c84e4e" stroke-width="1.8" stroke-linecap="round"/>
    <circle cx="170" cy="70" r="11" fill="url(#mc-ball)"/>
    <g clip-path="url(#mc-yarn)" fill="none" stroke-linecap="round">
      <g stroke="#8e2c32" stroke-width="1.3" opacity=".75">
        <path d="M159 66 C 165 73, 175 75, 182 68"/>
        <path d="M158.5 74 C 165 80, 175 81, 181.5 75"/>
        <path d="M164 58.5 C 160 66, 161 76, 167 82"/>
        <path d="M173 58.5 C 167 65, 167 75, 174 81.5"/>
      </g>
      <g stroke="#f4a49a" stroke-width="1.1" opacity=".7">
        <path d="M162 61 C 168 62, 175 64, 180 70"/>
        <path d="M160 69 C 166 75, 172 77, 178 76"/>
      </g>
    </g>
  </g>
</svg>`;

// The window the big cat sits in on "Who's playing?": a turquoise window
// with open shutters and a pot of basil, from behdad.org/games (its
// art/eneri-cat.svg, without the wall and the cat).  The live cat goes in
// front of it, sitting on the sill as it does there (see .sill in app.css).
// The view follows the clock and the season: day, a pink dusk with a low
// sun, a starry night with a moon, a peach dawn; snow falls November to
// April.  skyNow() says which; #/fun/window shows them all.

// Rough sunrise and sunset by month, in local clock time (mid-northern
// latitudes, with summer time).
const SUN = [[8.4, 16.8], [7.7, 17.7], [7.4, 19.3], [6.6, 20.1], [5.8, 20.9], [5.3, 21.5],
  [5.5, 21.4], [6.2, 20.7], [7.0, 19.6], [7.8, 18.5], [7.6, 16.9], [8.3, 16.5]];
export function skyNow(d = new Date()) {
  const [rise, set] = SUN[d.getMonth()], h = d.getHours() + d.getMinutes() / 60, m = d.getMonth();
  const phase = h < rise - 0.6 || h > set + 0.8 ? 'night' : h < rise + 0.6 ? 'dawn' : h > set - 0.6 ? 'dusk' : 'day';
  return { phase, snow: m >= 10 || m <= 3, feast: feastNow(d) };
}

// Yalda (December 20 and 21), Nowruz (the haft-sin, March 19 to 31) and
// Sizdah Bedar (April 1 and 2): what's on the sill then.  A tap on a thing says what it is
// (sill.js).
export function feastNow(d = new Date()) {
  const m = d.getMonth() + 1, day = d.getDate();
  if (m === 12 && (day === 20 || day === 21)) return 'yalda';
  if (m === 3 && day >= 19) return 'nowruz';
  if (m === 4 && day <= 2) return 'sizdah'; // (Sizdah Bedar: SABZEH; April 1 or 2, by the year)
  return null;
}
// Each thing: a <g class="sill-thing" data-fa="…"> standing on the sill
// (y = 169) at x, with a see-through box to tap.
const thing = (fa, x, w, h, art) => `<g class="sill-thing" data-fa="${fa}" transform="translate(${x} 169)"><g class="thing-art"><rect x="${-w / 2}" y="${-h}" width="${w}" height="${h}" fill="transparent"/><ellipse cy=".8" rx="${(w * .38).toFixed(1)}" ry="1.3" fill="#000" opacity=".16"/>${art}</g></g>`;
const bowl = top => `${top}${S('<path d="M-5.4 -5.4A5.4 5.4 0 0 0 5.4 -5.4Z" fill="#f3efe6" stroke="#4b7aa8" stroke-width=".7"/>')}<path d="M-4.4-3.6q2.6 1.4 5.2.8" fill="none" stroke="#4b7aa8" stroke-width=".5" opacity=".6"/>`;
// Sabzeh: sprouted wheat in a dish, a red ribbon round it (the haft-sin's,
// and Sizdah Bedar's, to throw out).
const SPROUTS = `<g stroke-linecap="round" fill="none">${
  [-10, -7.5, -5, -2.5, 0, 2.5, 5, 7.5, 10].map((x, i) => `<path d="M${x * .9} -6Q${x} -18 ${x * 1.25 + (i % 2 ? 1.5 : -1.5)} ${-28 - (i % 3) * 2.5}" stroke="${['#5c9a43', '#79bb59', '#6aa84f'][i % 3]}" stroke-width="${i % 2 ? 1.4 : 1.7}"/>`).join('')
  }${[-8.6, -3.8, 1.2, 6.2].map((x, i) => `<path d="M${x} -6Q${x + .6} -14 ${x + (i % 2 ? 2.4 : -2)} ${-21 - i}" stroke="#a6dc80" stroke-width=".9"/>`).join('')}</g>`
  + S('<rect x="-11" y="-15" width="22" height="3.4" rx="1" fill="#d6303c"/>') + '<g fill="#d6303c" stroke="#9d2b30" stroke-width=".4" stroke-linejoin="round"><path d="M0-13.3C-1.6-12-2.6-8.6-1.8-7.6L-.9-8.4ZM0-13.3C1.6-12 2.6-8.6 1.8-7.6L.9-8.4Z"/><path d="M0-13.3C-3-17.4-7.4-16.2-6.6-13.3-6-11-3-11.4 0-13.3ZM0-13.3C3-17.4 7.4-16.2 6.6-13.3 6-11 3-11.4 0-13.3Z"/></g><circle cy="-13.3" r="1.3" fill="#b8282f"/>';
const DISH = S('<path d="M-14-6h28l-3 6h-22Z" fill="#f3efe6" stroke="#4b7aa8" stroke-width=".8"/>') + '<path d="M-12-4.4h24" stroke="#4b7aa8" stroke-width=".5" stroke-dasharray="1.4 1.2"/>';
const FEASTS = {
  // A pomegranate and a slice of watermelon, right of the cat.
  yalda: thing('انار', 281, 20, 22, B('<circle cy="-8.8" r="8.8" fill="#b8323f" stroke="#7e1d2a" stroke-width=".7"/>') + S('<path d="M-3-16.8-2.2-19.9-.8-17.5 0-20.5.8-17.5 2.2-19.9 3-16.8Z" fill="#8e2330" stroke="#6a1823" stroke-width=".5" stroke-linejoin="round"/>') + '<path d="M3.4-6.4q1.2-2.6.4-5" fill="none" stroke="#7e1d2a" stroke-width=".6" opacity=".6"/><ellipse cx="-3.2" cy="-11.8" rx="1.8" ry="2.8" fill="#fff" opacity=".4" transform="rotate(20 -3.2 -11.8)"/>')
    + thing('هندوانه', 304, 30, 18, S('<path d="M-14-14A14 14 0 0 0 14-14Z" fill="#3f8f4e" stroke="#2a6a36" stroke-width=".6"/>') + '<path d="M-12.4-14A12.4 12.4 0 0 0 12.4-14Z" fill="#eef4dc"/>' + S('<path d="M-11.2-14A11.2 11.2 0 0 0 11.2-14Z" fill="#e5484d"/>') + '<path d="M-10.4-13.4h20.8" stroke="#ff8a8e" stroke-width=".9" opacity=".8"/><g fill="#2b2430">' + [[-5, -9, -15], [0, -6, 0], [5, -9, 15], [-2, -11.2, -8], [3, -11.6, 8]].map(([x, y, r]) => `<path d="M${x} ${y - 1.3}q.9 1.2 0 2.4q-.9-1.2 0-2.4Z" transform="rotate(${r} ${x} ${y})"/>`).join('') + '</g>'),
  // The haft-sin: sabzeh where the basil stands, samanu, senjed and sumac
  // beside it; an apple, garlic, vinegar and a goldfish bowl on the right.
  nowruz: thing('سبزه', 105, 28, 36, SPROUTS + DISH)
    + thing('سمنو', 124, 11, 12, bowl(B('<ellipse cy="-5.4" rx="4.8" ry="1.8" fill="#7a4a22"/>') + '<path d="M-1.6-5.6h3.2" stroke="#d9b07a" stroke-width=".5" stroke-linecap="round"/>'))
    + thing('سنجد', 135, 11, 12, bowl(['-2.6,-5.6', '0,-6.1', '2.6,-5.6', '-1.3,-7.6', '1.3,-7.6'].map(c => { const [x, y] = c.split(','); return B(`<circle cx="${x}" cy="${y}" r="1.45" fill="#b0553a"/>`); }).join('')))
    + thing('سماق', 146, 11, 12, bowl(S('<path d="M-4.8-5Q0-10.8 4.8-5Z" fill="#8b1e2e"/>', 'ball')))
    + thing('سیب', 270, 12, 15, B('<path d="M0-10.4C-1.8-12-5.8-11.4-5.8-6.6-5.8-2.4-3-.2 0-.6 3-.2 5.8-2.4 5.8-6.6 5.8-11.4 1.8-12 0-10.4Z" fill="#d23b3b" stroke="#9e2328" stroke-width=".6"/>') + '<path d="M0-10.6q.4-2.2 1.6-3" stroke="#5b4030" stroke-width=".9" fill="none" stroke-linecap="round"/>' + S('<ellipse cx="3" cy="-13.3" rx="2.2" ry="1" transform="rotate(-25 3 -13.3)" fill="#6aa84f"/>') + '<ellipse cx="-2.4" cy="-7.4" rx="1.1" ry="1.9" fill="#fff" opacity=".4" transform="rotate(15 -2.4 -7.4)"/>')
    + thing('سیر', 282, 12, 14, B('<path d="M0-11.5C-1-9.5-6-7.5-6-3.6-6-.8-3 0 0 0S6-.8 6-3.6C6-7.5 1-9.5 0-11.5Z" fill="#f4efe4" stroke="#b9a98c" stroke-width=".6"/>') + '<path d="M0-10.5V-.3M-3-7.6Q-4.2-3-2.6-.2M3-7.6Q4.2-3 2.6-.2" stroke="#c4b293" stroke-width=".5" fill="none"/><path d="M-.6-11.6q.2-1.6 1.4-2.2" stroke="#b9a98c" stroke-width=".7" fill="none" stroke-linecap="round"/><path d="M-1.2.1h2.4" stroke="#c9b48e" stroke-width=".8"/>')
    + thing('سرکه', 292, 9, 18, S('<path d="M-3.6-9.4q0-1.6 1.6-1.6h-.1V-15h4V-11q1.7 0 1.7 1.6V-1.6Q3.6 0 2 0h-4q-1.6 0-1.6-1.6Z" fill="#9b2f45" fill-opacity=".9" stroke="#6e1f30" stroke-width=".5"/>') + S('<rect x="-1.6" y="-16.8" width="3.2" height="2.2" rx=".5" fill="#c49a6c"/>') + '<rect x="-2.6" y="-8" width="5.2" height="3.4" fill="#f3efe6" opacity=".9"/><path d="M-1.6-7h3.2M-1.6-5.8h2.2" stroke="#9b2f45" stroke-width=".4"/><path d="M-2.6-10v7.4" stroke="#fff" stroke-width=".7" stroke-linecap="round" opacity=".45"/>')
    + thing('ماهی قرمز', 309, 20, 20, '<circle cy="-9" r="9" fill="#d9eff5" fill-opacity=".75" stroke="#8fbfcd" stroke-width=".8"/><path d="M-8-5.5Q0-3 8-5.5A9 9 0 0 1-8-5.5Z" fill="#a9d8e6" opacity=".6"/><path d="M-8.4-6.8Q0-4.4 8.4-6.8" fill="none" stroke="#8fbfcd" stroke-width=".5"/><ellipse cy="-17.4" rx="4.6" ry="1.1" fill="none" stroke="#8fbfcd" stroke-width=".8"/><g transform="translate(0 -9)"><g class="sill-fish">' + S('<path d="M-3 0Q0-2.3 3 0Q0 2.3-3 0ZM2.6 0 5.4-2.1V2.1Z" fill="#f28a2e"/>') + '<circle cx="-1.6" cy="-.5" r=".45" fill="#2b2430"/></g></g><path d="M-6.4-12.6q1.2-3.4 4.4-4.6" fill="none" stroke="#fff" stroke-width="1.1" stroke-linecap="round" opacity=".75"/><circle cx="5" cy="-13" r=".8" fill="#fff" opacity=".6"/>'),
};

const STARS = [[92, 30], [118, 52], [150, 26], [176, 44], [205, 22], [232, 40], [262, 28], [290, 50], [306, 30], [135, 70], [250, 64], [100, 76]];
// Each star's note (a tap chimes it): left to right, up a pentatonic scale.
const STAR_NOTE = STARS.map(([x]) => STARS.filter(([x2]) => x2 < x).length);
const SKIES = {
  day: { top: '#bcdbd8', bottom: '#e3f0eb', mount: '#c1d7ca', cap: '#f5faf8', hill: '#adc9b8', extra: '' },
  dawn: { top: '#f1c7bb', bottom: '#f8e7d6', mount: '#c6c3bf', cap: '#fbefea', hill: '#b0b8a6', extra: '<circle cx="110" cy="106" r="12" fill="#fbe1a6"/>' },
  dusk: { top: '#e3958f', bottom: '#f5cd9b', mount: '#b199a2', cap: '#f6dcdc', hill: '#998a93', extra: '<circle cx="110" cy="108" r="13" fill="#fcc77e"/>' },
  night: { top: '#1b2744', bottom: '#33436a', mount: '#4a5c82', cap: '#d3ddef', hill: '#2c3b58',
    extra: STARS.map(([x, y], i) => `<circle class="sill-star" data-n="${STAR_NOTE[i]}" cx="${x}" cy="${y}" r="${i % 3 ? 0.9 : 1.4}" fill="#fff" style="animation-delay:-${(i * 0.7).toFixed(1)}s"/>`).join('')
      + '<circle cx="289" cy="42" r="30" fill="url(#sill-moon-glow)"/>' // its glow
      + '<path class="sill-moon" d="M290 30a12 12 0 1 0 9 19 10 10 0 1 1-9-19Z" fill="#f4ecd2"/>' },
};
// The daytime rainbow (hidden until the butterfly comes near): soft bands,
// red outside, a wide arc across the window that frames the cat, its feet
// behind the hills.
const RAINBOW = `<g class="sill-rainbow" clip-path="url(#sill-view)" fill="none" stroke-width="3.2">${
  ['#e57373', '#f0a35e', '#ecd56a', '#8cc98a', '#7fb0e0', '#a58fd6'].map((c, i) => {
    const r = 116 - i * 3;
    return `<path d="M${199 - r} 152A${r} ${r} 0 0 1 ${199 + r} 152" stroke="${c}"/>`;
  }).join('')}</g>`;

// Snowflakes, falling past the window (clipped to the view).
function flakes() {
  let out = '<g clip-path="url(#sill-view)">';
  for (let i = 0; i < 22; i++) {
    const x = 80 + ((i * 53) % 238), r = 0.9 + (i % 4) * 0.45, dur = 6 + (i % 5) * 1.3, dx = ((i % 3) - 1) * 8;
    out += `<circle class="sill-flake" cx="${x}" cy="10" r="${r.toFixed(2)}" fill="#fff" stroke="#7d9a96" stroke-opacity=".35" stroke-width=".4" style="--dx:${dx}px;animation-duration:${dur.toFixed(1)}s;animation-delay:-${((i * 1.7) % dur).toFixed(1)}s"/>`;
  }
  return out + '</g>';
}

// A bird on a branch reaching into the view: by night an owl, under the
// moon, a dark shape with two pale eyes that blink now and then; by day a
// parrot, the wardrobe's.  Each a .sill-thing: a tap hops it and says
// what it is (جغد, طوطی); it can be picked up and moved about the sky,
// hooting or squawking (sill.js).  At home, behind the window's frame (in
// the view's clip); picked up, in front.
const BRANCH = '<path d="M326 63.8Q309 64.6 292 66.8" stroke-width="2.6"/><path d="M294.6 66.4q-3.4-2.6-4.6-6.4M300 65.6q4 4 4 8" stroke-width="1.2"/>';
const PARROT_OUT = `<g class="sill-branch" clip-path="url(#sill-view)" fill="none" stroke="#6b4a32" stroke-linecap="round">${BRANCH}</g>
  <g clip-path="url(#sill-view)" fill="#5e9a4c"><path d="M290.4 60.4q-4.6-1.4-5.4-5.6 4.4.4 5.4 5.6Z"/><path d="M304 73.6q1.2 4.6 4.6 5.6.4-4-4.6-5.6Z"/></g>
  <g clip-path="url(#sill-view)"><g class="sill-thing sill-bird sill-parrot" data-fa="طوطی" transform="translate(304 65.4) scale(1.35)"><g class="thing-art"><g transform="scale(.5) translate(0 -9)">
    <rect x="-22" y="-33" width="50" height="60" fill="transparent"/>${PARROT}
  </g></g></g></g>`;
const OWL = `<g class="sill-branch" clip-path="url(#sill-view)" fill="none" stroke="#1d2338" stroke-linecap="round">${BRANCH}</g>
  <g clip-path="url(#sill-view)"><g class="sill-thing sill-bird sill-owl" data-fa="جغد" transform="translate(304 65.4) scale(1.35)"><g class="thing-art">
    <rect x="-8" y="-24" width="16" height="25" fill="transparent"/>
    <g class="sill-owl-spread" fill="#3b3352" display="none">
      <g class="sill-owl-wing"><path d="M-4-10.6Q-10-15.2-17-16.2L-21-16.6-26.8-15.6-22.6-14.6-26.2-13.2-21.8-12.8-24.8-11-20.6-11-22.8-9.2-18.6-9.6-17.4-8.4-15.4-9-14.2-7.8-12-8.4-10.6-7.2-8.4-7.6-4.6-5.4Z"/><path d="M-8.6-12.6q-1.2 2.4-.6 4.8M-12.4-13.8q-1.2 2.6-.6 5.2M-16.4-14.8q-1 2.6-.2 5.4M-20.2-15.4q-.6 1.8.2 4" fill="none" stroke="#28223a" stroke-width=".55" stroke-linecap="round"/></g>
      <g class="sill-owl-wing"><path d="M4 -10.6Q10 -15.2 17 -16.2L21 -16.6 26.8 -15.6 22.6 -14.6 26.2 -13.2 21.8 -12.8 24.8 -11 20.6 -11 22.8 -9.2 18.6 -9.6 17.4 -8.4 15.4 -9 14.2 -7.8 12 -8.4 10.6 -7.2 8.4 -7.6 4.6 -5.4Z"/><path d="M8.6-12.6q1.2 2.4.6 4.8M12.4-13.8q1.2 2.6.6 5.2M16.4-14.8q1 2.6.2 5.4M20.2-15.4q.6 1.8-.2 4" fill="none" stroke="#28223a" stroke-width=".55" stroke-linecap="round"/></g>
      <path d="M-3.2-1.4-6.6 3.8-4.8 3.4-4 4.8-2.2 4-1.2 5.2 0 4.2 1.2 5.2 2.2 4 4 4.8 4.8 3.4 6.6 3.8 3.2-1.4Z"/><path d="M-4.6 1.6H4.6M-5.4 3H5.4" stroke="#28223a" stroke-width=".5"/>
    </g>
    <path d="M-4.8-17.6-3.6-13.6H3.6L4.8-17.6 2.2-15.2Q0-15.8-2.2-15.2Z" fill="#3b3352"/>
    <ellipse cy="-6.4" rx="5.4" ry="6.6" fill="#3b3352"/><circle cy="-12.4" r="4.6" fill="#3b3352"/>
    <path d="M-2.4-8.2v2M0-7.6v2.4M2.4-8.2v2M-1.3-4.4v2M1.3-4.4v2M-3.2-5v1.6M3.2-5v1.6" stroke="#4d4468" stroke-width=".6" stroke-linecap="round" fill="none"/>
    <path d="M0-10.1C-1.2-9.1-4.5-9.6-4.6-12.6-4.6-15.3-1.6-15.9 0-14.6 1.6-15.9 4.6-15.3 4.6-12.6 4.5-9.6 1.2-9.1 0-10.1Z" fill="#463d60" stroke="#2c2640" stroke-width=".4"/>
    <g class="sill-owl-eyes"><circle cx="-1.9" cy="-12.8" r="1.6" fill="#f3d77a"/><circle cx="1.9" cy="-12.8" r="1.6" fill="#f3d77a"/><circle cx="-1.8" cy="-12.7" r=".7" fill="#1b1b2a"/><circle cx="1.8" cy="-12.7" r=".7" fill="#1b1b2a"/></g>
    <path d="M-.7-11.2H.7L0-9.8Z" fill="#c9a25a"/>
    <path d="M-2.6-.2v1.2M-1.6-.2v1.2M1.6-.2v1.2M2.6-.2v1.2" stroke="#c9a25a" stroke-width=".6"/>
  </g></g></g>`;

// The basil pot's plant and pot (.sill-pot tips and falls: sill.js knock).
export const BASIL = `<g class="sill-basil" transform="translate(105 158) scale(.8)">
    <rect x="-24" y="-42" width="46" height="58" fill="transparent"/>
    <ellipse cx="0" cy="14.6" rx="15" ry="2.2" fill="#000" opacity=".2"/>
    <g class="sill-leaves" stroke="#57765c" stroke-width="2.2" fill="url(#sill-leaf)" stroke-linecap="round">
    <path d="M1-4Q-2-23 4-37M0-10Q-10-22-18-27M0-15Q9-23 15-26" fill="none"/>
    <ellipse cx="3" cy="-33" rx="3" ry="7" transform="rotate(19 3 -33)"/>
    <ellipse cx="-10" cy="-22" rx="6" ry="3" transform="rotate(25 -10 -22)"/>
    <ellipse cx="-3" cy="-23" rx="3" ry="6" transform="rotate(-35 -3 -23)"/>
    <ellipse cx="12" cy="-25" rx="7" ry="3" transform="rotate(-26 12 -25)"/>
    <!-- a vein down each leaf -->
    <g fill="none" stroke-width="1" opacity=".75"><path d="M3-38.5v11" transform="rotate(19 3 -33)"/><path d="M-14.4-22h8.8" transform="rotate(25 -10 -22)"/><path d="M-3-27.5v9" transform="rotate(-35 -3 -23)"/><path d="M6.6-25h10.8" transform="rotate(-26 12 -25)"/></g>
    </g>
    <path d="M-14-7h28l-4 21H-10Z" fill="url(#sill-pot-body)"/><path d="M-14-4h28l-.6 2.6H-13.4Z" fill="#5a2f22" opacity=".28"/><path d="M-11.5-1.5-9 12.5" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".16"/><rect x="-16" y="-10" width="32" height="6" rx="1.5" fill="url(#sill-pot-rim)"/><rect x="-15" y="-9.4" width="29" height="1.3" rx=".65" fill="#fff" opacity=".28"/>
    </g>`;
// Sizdah Bedar (April 1 or 2, the thirteenth day of Nowruz): the haft-sin is
// gone, and the sabzeh stands where the basil does, for the cat to knock
// off the sill: on that day it's thrown out (into running water), and
// it takes the year's bad luck with it.  Then the basil's back.
const SABZEH = `<g class="sill-basil" transform="translate(105 169)"><rect x="-15" y="-38" width="30" height="40" fill="transparent"/><ellipse cy=".8" rx="11" ry="1.3" fill="#000" opacity=".16"/><g class="sill-leaves">${SPROUTS}</g>${DISH}</g>`;

export function windowSVG({ phase, snow, feast, bird = true } = skyNow()) {
  const sky = SKIES[phase] ?? SKIES.day;
  return `<svg class="sill-window ${phase}" xmlns="http://www.w3.org/2000/svg" viewBox="100 4 334 180">
  <defs>
    <linearGradient id="sill-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky.top}"/><stop offset="1" stop-color="${sky.bottom}"/></linearGradient>
    <radialGradient id="sill-moon-glow"><stop offset=".3" stop-color="#fff6d8" stop-opacity=".32"/><stop offset=".6" stop-color="#fff6d8" stop-opacity=".1"/><stop offset="1" stop-color="#fff6d8" stop-opacity="0"/></radialGradient>
    <linearGradient id="sill-pot-body" x1="0" x2="1"><stop offset="0" stop-color="#c98a69"/><stop offset=".45" stop-color="#b57758"/><stop offset="1" stop-color="#874f3a"/></linearGradient>
    <linearGradient id="sill-pot-rim" x1="0" x2="1"><stop offset="0" stop-color="#dca686"/><stop offset=".5" stop-color="#cc9374"/><stop offset="1" stop-color="#a26a4d"/></linearGradient>
    <clipPath id="sill-view"><rect x="77" y="18" width="244" height="149"/></clipPath>
    <linearGradient id="sill-leaf" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#97ab87"/><stop offset="1" stop-color="#6f8466"/></linearGradient>
    <linearGradient id="sill-face1" gradientUnits="userSpaceOnUse" x1="144" y1="0" x2="176" y2="0"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".09"/></linearGradient>
    <linearGradient id="sill-face2" gradientUnits="userSpaceOnUse" x1="224" y1="0" x2="282" y2="0"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".09"/></linearGradient>
    <linearGradient id="sill-shade-t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".2"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>
    <linearGradient id="sill-shade-l" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".16"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>
  </defs>
  <style>
    .sill-flake { animation: sill-fall 8s linear infinite; opacity: .9; }
    @keyframes sill-fall { from { transform: translate(0, 0); } to { transform: translate(var(--dx), 165px); } }
    .sill-star { animation: sill-twinkle 3.2s ease-in-out infinite; }
    @keyframes sill-twinkle { 50% { opacity: .35; } }
    .sill-shutter, .sill-basil, .sill-thing { cursor: pointer; }
    .sill-bird { cursor: grab; touch-action: none; }
    .sill-fish { animation: sill-swim 7s ease-in-out infinite; }
    @keyframes sill-swim { 0%, 100% { transform: translate(-3px, .5px) scaleX(-1); } 46% { transform: translate(3px, -.8px) scaleX(-1); } 50% { transform: translate(3px, -.8px) scaleX(1); } 96% { transform: translate(-3px, .5px) scaleX(1); } }
    .sill-shutter .sh-back { display: none; } .sill-shutter.flipped .sh-back { display: inline; } /* painted on the back: a rainbow (left), a butterfly (right) */
    .sill-leaves, .sill-star, .sill-moon { transform-box: fill-box; transform-origin: 50% 100%; }
    .sill-star, .sill-moon { transform-origin: center; }
    .sill-cap { transform-box: fill-box; transform-origin: 50% 0; cursor: pointer; }
    .sill-moon { filter: drop-shadow(0 0 2.5px rgb(255 246 216 / .85)); }
    .sill-owl-eyes { transform-box: fill-box; transform-origin: center; animation: sill-blink 6s infinite; }
    @keyframes sill-blink { 0%, 90%, 94%, 96%, 100% { transform: none; } 92%, 95% { transform: scaleY(.1); } }
    @media (prefers-reduced-motion: reduce) { .sill-flake, .sill-star, .sill-fish, .sill-owl-eyes { animation: none; } }
    /* By day, while the butterfly is near the window (butterfly.js), a
       rainbow fades in behind the mountains, and out once it's gone. */
    .sill-rainbow { opacity: 0; transition: opacity 2.2s ease-in-out; }
    .sill-window.rainbow .sill-rainbow { opacity: .85; }
  </style>
  <g transform="translate(68)">
    <rect x="67" y="10" width="265" height="171" rx="4" fill="#3f6b67"/>
    <rect x="71" y="12" width="256" height="161" rx="3" fill="#50817d"/>
    <rect x="68" y="10.6" width="263" height="1.3" rx=".6" fill="#fff" opacity=".18"/>
    <rect x="72" y="12.6" width="254" height="1.1" rx=".5" fill="#fff" opacity=".14"/>
    <rect x="77" y="18" width="244" height="149" fill="url(#sill-sky)"/>
    ${sky.extra}
    ${phase === 'day' ? RAINBOW : ''}
    <path d="M77 135 142 81l37 33 43-28 64 38 35-22v65H77Z" fill="${sky.mount}"/>
    <!-- the faces away from the light: shade growing from nothing at the ridge (no edge) to the slope -->
    <path d="M142 81 179 114 176 150H148Z" fill="url(#sill-face1)"/><path d="M222 86 286 124 280 150H228Z" fill="url(#sill-face2)"/>
    <g fill="${sky.cap}"><!-- snow on the peaks: Edmonton, after all -->
      <path class="sill-cap" d="M142 81 125.8 94.5 131 92l4 4 5-4 5 3.5 5-3.5 7.7 3Z"/>
      <path class="sill-cap" d="M222 86 203.6 98l5.4-3 5 4 6-4 6 3.5 6-3.5 10.2 3Z"/>
      <path d="M321 102 306.7 111l5.3-1.5 4 2.5 5-2Z"/>
    </g>
    <path d="M77 145q65-26 106-10t138-3v35H77Z" fill="${sky.hill}"/>
    ${bird && phase === 'night' ? OWL : bird && phase === 'day' && !feast ? PARROT_OUT : ''}
    ${snow ? flakes() : ''}
    <!-- the frame's shadow on the view, top and left -->
    <rect x="77" y="18" width="244" height="5" fill="url(#sill-shade-t)"/>
    <rect x="77" y="18" width="4" height="149" fill="url(#sill-shade-l)"/>
    <rect x="60" y="169" width="279" height="8" rx="2" fill="#65958d"/>
    <rect x="61" y="169.2" width="277" height="1.1" rx=".5" fill="#fff" opacity=".22"/>
    <path d="M66 177h267l-5 5H71Z" fill="#487571"/>
    ${FEASTS[feast] ?? ''}
    <!-- Basil pot (.sill-pot tips and falls: sill.js knock); at Nowruz, the sabzeh stands there instead -->
    ${feast === 'nowruz' ? '' : `<g class="sill-pot${feast === 'sizdah' ? ' sizdah' : ''}">${feast === 'sizdah' ? SABZEH : BASIL}</g>`}
  </g>
</svg><svg class="sill-window sill-front" xmlns="http://www.w3.org/2000/svg" viewBox="100 4 334 180">
  <!-- The backs' paintings only on the louvres (between the frame's stiles), under the slats' edges: painted on them -->
  <defs><clipPath id="sill-louvres" clipPathUnits="userSpaceOnUse"><rect x="39" y="22" width="27" height="140"/></clipPath></defs>
  <g transform="translate(68)">
    <!-- The shutters swing on a hinge at x=71 (app.js sillToys) -->
    <g class="sill-shutter" data-side="l">
    <path d="M34 6 L71 16 V168 L34 180 Z" fill="#75a19a" stroke="#52827e" stroke-width="3" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
    <g clip-path="url(#sill-louvres)" opacity=".92"><g class="sh-back" transform="translate(71 0) scale(-0.28902 1) translate(-71 0)"><g fill="none" stroke-width="6.4" stroke-linecap="round" transform="translate(182 150) scale(.93) translate(-182 -150)"><path d="M86 150 A90 90 0 0 1 176 60 H182" stroke="#e5484d"/><path d="M93 150 A83 83 0 0 1 176 67 H182" stroke="#f2994a"/><path d="M100 150 A76 76 0 0 1 176 74 H182" stroke="#f5c542"/><path d="M107 150 A69 69 0 0 1 176 81 H182" stroke="#5bb974"/><path d="M114 150 A62 62 0 0 1 176 88 H182" stroke="#4a90d9"/><path d="M121 150 A55 55 0 0 1 176 95 H182" stroke="#8e6bd1"/></g></g></g>
    <path d="M39 25 L66 31 M39 42 L66 46 M39 59 L66 62
    M39 76 L66 77 M39 93 L66 92 M39 110 L66 107
    M39 127 L66 123 M39 143 L66 138 M39 160 L66 153"
    fill="none" stroke="#548580" stroke-width="3" vector-effect="non-scaling-stroke"/>
    <path d="M39 25 L66 31 M39 42 L66 46 M39 59 L66 62
    M39 76 L66 77 M39 93 L66 92 M39 110 L66 107
    M39 127 L66 123 M39 143 L66 138 M39 160 L66 153"
    transform="translate(0 -2.4)" fill="none" stroke="#fff" stroke-opacity=".2" stroke-width="1.2" vector-effect="non-scaling-stroke"/><!-- light on each slat's top: louvres -->
    </g>
    <g fill="#2f4f4c"><rect x="67" y="30" width="5" height="8" rx="1"/><rect x="67" y="146" width="5" height="8" rx="1"/></g><!-- hinges, on the frame (they don't swing) -->
    <g transform="translate(398) scale(-1 1)"><g class="sill-shutter" data-side="r">
    <path d="M34 6 L71 16 V168 L34 180 Z" fill="#75a19a" stroke="#52827e" stroke-width="3" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
    <g clip-path="url(#sill-louvres)" opacity=".92"><g class="sh-back" transform="translate(71 0) scale(-0.28902 1) translate(-71 0)"><g transform="translate(398 0) scale(-1 1) translate(256.5 96) rotate(22) scale(.72) translate(-135 -95)"><g stroke="#2b2430" stroke-width="2.3" stroke-linejoin="round"><path d="M138 98 C157 97 177 104 177 121 C177 136 162 144 151 137 C143 132 139 118 137 102 Z" fill="#2aa6b8"/><path d="M 132 98 C 113 97 93 104 93 121 C 93 136 108 144 119 137 C 127 132 131 118 133 102 Z" fill="#2aa6b8"/><path d="M137 87 C150 69 166 54 183 54 C194 54 197 69 190 82 C183 95 162 101 138 97 Z" fill="#2f7fd1"/><path d="M 133 87 C 120 69 104 54 87 54 C 76 54 73 69 80 82 C 87 95 108 101 132 97 Z" fill="#2f7fd1"/></g><path d="M143 103 C157 104 168 110 167 121 C166 129 158 133 152 129 C147 125 144 114 143 105 Z" fill="#a6eef2"/><path d="M 127 103 C 113 104 102 110 103 121 C 104 129 112 133 118 129 C 123 125 126 114 127 105 Z" fill="#a6eef2"/><path d="M143 88 C154 75 167 64 179 64 C186 65 187 74 182 82 C175 91 160 94 144 94 Z" fill="#8fd0ff"/><path d="M 127 88 C 116 75 103 64 91 64 C 84 65 83 74 88 82 C 95 91 110 94 126 94 Z" fill="#8fd0ff"/><g fill="#fff"><circle cx="187" cy="63" r="2.3"/><circle cx="83" cy="63" r="2.3"/><circle cx="190" cy="73" r="1.9"/><circle cx="80" cy="73" r="1.9"/><circle cx="186" cy="84" r="1.6"/><circle cx="84" cy="84" r="1.6"/><circle cx="174" cy="124" r="2"/><circle cx="96" cy="124" r="2"/><circle cx="167" cy="134" r="1.7"/><circle cx="103" cy="134" r="1.7"/><circle cx="158" cy="139" r="1.4"/><circle cx="112" cy="139" r="1.4"/></g><path d="M134 77 C131 66 125 59 120 61 M136 77 C139 66 145 59 150 61" fill="none" stroke="#2b2430" stroke-width="2" stroke-linecap="round"/><g fill="#2b2430"><circle cx="119.5" cy="61.5" r="2.3"/><circle cx="150.5" cy="61.5" r="2.3"/><circle cx="135" cy="80" r="4.2"/><ellipse cx="135" cy="92" rx="3.9" ry="8.5"/><ellipse cx="135" cy="113" rx="2.8" ry="14"/></g></g></g></g>
    <path d="M39 25 L66 31 M39 42 L66 46 M39 59 L66 62
    M39 76 L66 77 M39 93 L66 92 M39 110 L66 107
    M39 127 L66 123 M39 143 L66 138 M39 160 L66 153"
    fill="none" stroke="#548580" stroke-width="3" vector-effect="non-scaling-stroke"/>
    <path d="M39 25 L66 31 M39 42 L66 46 M39 59 L66 62
    M39 76 L66 77 M39 93 L66 92 M39 110 L66 107
    M39 127 L66 123 M39 143 L66 138 M39 160 L66 153"
    transform="translate(0 -2.4)" fill="none" stroke="#fff" stroke-opacity=".2" stroke-width="1.2" vector-effect="non-scaling-stroke"/><!-- light on each slat's top: louvres -->
    </g><g fill="#2f4f4c"><rect x="67" y="30" width="5" height="8" rx="1"/><rect x="67" y="146" width="5" height="8" rx="1"/></g></g>
  </g>
</svg>`;
}
