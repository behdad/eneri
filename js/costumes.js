// The cat's costumes, drawn in its 200×200 box, in its head's tilted
// frame (the group inside #mc-head in cat-svg.js, rotate(-10 96 76)): the
// head is the ellipse at 96,74 (44×38 radii), the ears' tips at 60,24 and
// 132,24, the open eye at 113,70, the winking one at 77,72, the nose at
// 96,85, the chin at about 96,112.  So a costume moves with the head.
//
// Used by the window's dress-up (sill.js: shut both shutters) and by each
// player's wardrobe (wardrobe.js), which names them and says which lesson
// brings each.  No imports: plain data.

const petals = (fill, stroke) => `<g fill="${fill}" stroke="${stroke}" stroke-width=".8">${[0, 72, 144, 216, 288].map(a => `<ellipse cx="0" cy="-6" rx="4" ry="6" transform="rotate(${a})"/>`).join('')}</g>`;

export const COSTUMES = {
  // a crown
  crown: '<path d="M78 43 75 21l11 10 10-15 10 15 11-10-3 22Z" fill="#f5c542" stroke="#b9862a" stroke-width="1.6" stroke-linejoin="round"/><path d="M79 38h35" stroke="#b9862a" stroke-width="1.2"/><g fill="#e5484d"><circle cx="75" cy="21" r="2.3"/><circle cx="96" cy="16" r="2.3"/><circle cx="117" cy="21" r="2.3"/></g><circle cx="96" cy="31" r="3" fill="#4a90d9"/>',
  // a party hat, with dots and a pompom
  party: '<path d="M80 44 101 3 113 41Z" fill="#8e6bd1" stroke="#5c3f99" stroke-width="1.4" stroke-linejoin="round"/><g fill="#f5c542"><circle cx="95" cy="32" r="2.4"/><circle cx="104" cy="22" r="2.2"/><circle cx="106" cy="35" r="2.2"/><circle cx="99" cy="14" r="1.8"/></g><circle cx="101" cy="4" r="4.5" fill="#f2a7c0"/>',
  // sunglasses
  glasses: '<g fill="#1d1a1c"><rect x="61" y="62" width="30" height="16" rx="7"/><rect x="98" y="59" width="32" height="18" rx="8"/></g><path d="M90 67q4-3 9-2M61 67l-6-2M130 65l7-3" fill="none" stroke="#1d1a1c" stroke-width="2.6" stroke-linecap="round"/><path d="M66 65l6 9M104 62l7 11M110 61l5 8" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".35"/>',
  // a curly moustache
  moustache: '<path d="M96 90C90 85 82 86 79 91 77 95 71 95 70 90 72 98 85 99 96 93 107 99 120 98 122 90 121 95 115 95 113 91 110 86 102 85 96 90Z" fill="#c69060" stroke="#7a4f2c" stroke-width="1.2" stroke-linejoin="round"/>',
  // a bow tie, under the chin
  bowtie: '<path d="M96 113 79 104v18ZM96 113l17-9v18Z" fill="#e5484d" stroke="#9d2b30" stroke-width="1.4" stroke-linejoin="round"/><rect x="92" y="109" width="8" height="8" rx="2" fill="#c13a3f"/><g fill="#fff" opacity=".85"><circle cx="85" cy="110" r="1.4"/><circle cx="84" cy="117" r="1.4"/><circle cx="107" cy="110" r="1.4"/><circle cx="108" cy="117" r="1.4"/></g>',
  // a winter hat, the ears poking through
  hat: '<path d="M60 50C60 18 132 18 132 50Z" fill="#4a90d9"/><path d="M74 26q-2 12 0 24M86 21v29M98 20v30M110 22q2 14 0 28M121 28q3 11 1 22" stroke="#3a75b5" stroke-width="2" fill="none"/><rect x="56" y="44" width="80" height="11" rx="5" fill="#f2f2f2" stroke="#d0d0d0" stroke-width="1"/><circle cx="96" cy="17" r="7" fill="#f2f2f2" stroke="#d0d0d0" stroke-width="1"/>',
  // a flower behind the ear
  flower: `<g transform="translate(120 42)">${petals('#f28ab2', '#d0608c')}<circle r="3.4" fill="#f5c542"/></g>`,
  // a slice of bread round the face, as in the photos of cats "breaded":
  // the face through a hole in the middle, the crust all round
  bread: '<path fill-rule="evenodd" d="M50 122 49 66C33 60 30 33 48 23 63 15 81 19 96 21 111 19 129 15 144 23 162 33 159 60 143 66L142 122Q96 128 50 122ZM96 47C76 47 62 60 62 77S76 107 96 107 130 94 130 77 116 47 96 47Z" fill="#f1cf8e" stroke="#b5702c" stroke-width="5" stroke-linejoin="round"/><path fill-rule="evenodd" d="M96 47C76 47 62 60 62 77S76 107 96 107 130 94 130 77 116 47 96 47Z" fill="none" stroke="#e2b46a" stroke-width="2"/><g fill="#d9ab62"><ellipse cx="60" cy="38" rx="2" ry="1.3"/><ellipse cx="72" cy="31" rx="1.6" ry="1"/><ellipse cx="121" cy="31" rx="2" ry="1.2"/><ellipse cx="135" cy="42" rx="1.6" ry="1.1"/><ellipse cx="57" cy="96" rx="1.6" ry="1.1"/><ellipse cx="136" cy="100" rx="1.8" ry="1.1"/><ellipse cx="96" cy="117" rx="2" ry="1.1"/><ellipse cx="66" cy="114" rx="1.5" ry="1"/></g>',
  // a pencil behind the ear (over the open eye's ear, the point down)
  pencil: '<g transform="translate(132 40) rotate(52)"><rect x="-26" y="-3.8" width="7" height="7.6" rx="2" fill="#f29bb0" stroke="#b5566e" stroke-width="1"/><rect x="-19.5" y="-3.8" width="5" height="7.6" fill="#c9ced6" stroke="#868c96" stroke-width="1"/><rect x="-14.5" y="-3.8" width="28" height="7.6" fill="#f5c542" stroke="#b9862a" stroke-width="1"/><path d="M-14 0h27" stroke="#e0a91f" stroke-width="1.2"/><path d="M13.5 -3.8 24 0 13.5 3.8Z" fill="#f2d3a8" stroke="#b9862a" stroke-width="1" stroke-linejoin="round"/><path d="M20.5 -1.3 24 0 20.5 1.3Z" fill="#3a3436"/></g>',
  // an apple balanced on the head
  apple: '<path d="M96 20C88 13 74 16 75 30 76 42 88 47 96 44 104 47 116 42 117 30 118 16 104 13 96 20Z" fill="#d93b3b" stroke="#9e2328" stroke-width="1.4" stroke-linejoin="round"/><ellipse cx="85" cy="26" rx="3.5" ry="5.5" fill="#fff" opacity=".35" transform="rotate(20 85 26)"/><path d="M96 21q0-7 4-11" fill="none" stroke="#6b4423" stroke-width="2.4" stroke-linecap="round"/><path d="M99 13q8-7 15-2-7 6-15 2Z" fill="#5aa64a" stroke="#3c7a31" stroke-width="1"/>',
  // a bee on the nose
  bee: '<g transform="rotate(-12 96 76)"><ellipse cx="90" cy="66" rx="6" ry="8" fill="#e4f2ff" stroke="#8aa9c4" stroke-width="1" opacity=".9" transform="rotate(-30 90 66)"/><ellipse cx="102" cy="66" rx="6" ry="8" fill="#e4f2ff" stroke="#8aa9c4" stroke-width="1" opacity=".9" transform="rotate(30 102 66)"/><ellipse cx="96" cy="78" rx="9.5" ry="6.5" fill="#f5c542" stroke="#1d1a1c" stroke-width="1.2"/><path d="M93 72.2v11.6M99 72.4v11.2" stroke="#1d1a1c" stroke-width="2.4"/><path d="M105.4 77.2 109 78l-3.6 1.4Z" fill="#1d1a1c"/><circle cx="87" cy="78" r="4.3" fill="#1d1a1c"/><circle cx="85.6" cy="76.8" r="1" fill="#fff"/><path d="M85 74q-3-5-6-5M87 73.6q-1-5-3-7" fill="none" stroke="#1d1a1c" stroke-width="1" stroke-linecap="round"/></g>',
  // a rubber duck sitting on the head
  duck: '<path d="M80 32C80 22 92 20 104 24 110 20 116 22 117 18 121 26 118 40 104 42 90 43 80 40 80 32Z" fill="#f5c542" stroke="#c99a1c" stroke-width="1.4" stroke-linejoin="round"/><circle cx="86" cy="16" r="10" fill="#f5c542" stroke="#c99a1c" stroke-width="1.4"/><path d="M76.5 16.5q-6 1-8.5 3.5 4 2.5 9 .5Z" fill="#f08a3c" stroke="#c4612a" stroke-width="1" stroke-linejoin="round"/><circle cx="83" cy="13.5" r="1.8" fill="#1d1a1c"/><circle cx="83.6" cy="12.9" r=".6" fill="#fff"/><path d="M93 30q8 7 16 1" fill="none" stroke="#c99a1c" stroke-width="1.4" stroke-linecap="round"/><ellipse cx="90" cy="27" rx="3" ry="2" fill="#fff" opacity=".35"/>',
  // a fish held in the mouth
  fish: '<path d="M78 96C84 87 104 86 114 94L128 85 125 97 129 108 114 99C104 107 84 106 78 96Z" fill="#9bb9d6" stroke="#55779a" stroke-width="1.4" stroke-linejoin="round"/><path d="M98 89q3 7 0 13M104 89.6q3 6 0 11.8" fill="none" stroke="#55779a" stroke-width="1" opacity=".7"/><path d="M86 90q10-3 22 1" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".5"/><circle cx="85" cy="94" r="2" fill="#1d1a1c"/><path d="M79 98.5q2 1 4 .5" fill="none" stroke="#55779a" stroke-width="1"/>',
  // a gold star on a red ribbon, round the neck
  star: '<path d="M83 104 92 121 96 119 88 104ZM109 104 100 121 96 119 104 104Z" fill="#e5484d" stroke="#9d2b30" stroke-width="1" stroke-linejoin="round"/><path d="M96 113.5l3 6.1 6.8 1-4.9 4.8 1.2 6.7-6.1-3.2-6.1 3.2 1.2-6.7-4.9-4.8 6.8-1Z" fill="#f5c542" stroke="#b9862a" stroke-width="1.3" stroke-linejoin="round"/><circle cx="96" cy="123.5" r="2" fill="#ffe680"/>',
  // a toadstool for a hat, the ears poking out under it
  mushroom: '<path d="M58 44C58 14 134 14 134 44Q96 52 58 44Z" fill="#e0453d" stroke="#a5302b" stroke-width="1.6" stroke-linejoin="round"/><path d="M62 44Q96 51 130 44" fill="none" stroke="#f7e8d6" stroke-width="3" stroke-linecap="round"/><g fill="#fff8ee"><ellipse cx="96" cy="21" rx="6" ry="4"/><ellipse cx="76" cy="31" rx="5" ry="4"/><ellipse cx="116" cy="30" rx="5.5" ry="4"/><ellipse cx="92" cy="37" rx="3.5" ry="2.6"/><ellipse cx="66" cy="41" rx="2.5" ry="2"/><ellipse cx="126" cy="40" rx="2.6" ry="2"/></g>',
  // a heart on a gold chain
  heart: '<path d="M70 102Q96 122 122 102" fill="none" stroke="#e3b23c" stroke-width="1.6" stroke-dasharray="2.2 1.4"/><path d="M96 131C84 123 85 113 91 113 94 113 96 116 96 116 96 116 98 113 101 113 107 113 108 123 96 131Z" fill="#e5484d" stroke="#e3b23c" stroke-width="2" stroke-linejoin="round"/><ellipse cx="92" cy="117" rx="2" ry="1.3" fill="#fff" opacity=".5"/>',
  // a mortarboard: every lesson done
  grad: '<path d="M70 34 L122 34 L119 58 Q96 50 73 58 Z" fill="#26305e"/><path d="M44 28 L96 54 L148 28 L148 33 L96 59 L44 33 Z" fill="#1f2750"/><path d="M44 28 L96 2 L148 28 L96 54 Z" fill="#33407e" stroke="#5a6ab8" stroke-width="2.5" stroke-linejoin="round"/><path d="M96 28 L141 31 L142 60" fill="none" stroke="#f3c63c" stroke-width="3.5" stroke-linecap="round"/><path d="M137 58 L147 58 L145 73 L139 73 Z" fill="#f3c63c"/><circle cx="96" cy="28" r="4" fill="#f3c63c"/>',
};

// What the window's dress-up picks from (sill.js), in no order.
export const SILL_COSTUMES = ['crown', 'party', 'glasses', 'moustache', 'bowtie', 'hat', 'flower'];
