// Cat riddles: tap the little cat on the home page's lesson path and,
// after its stretch, it asks one.  Tap for the answer; "Another one!"
// for the next.  They come round in a shuffled order that carries on
// across visits (localStorage 'eneri-riddle'), so they don't repeat soon.
import { esc } from './util.js';
import * as sound from './sound.js';
import { CAT_SVG } from './cat-svg.js';

export const RIDDLES = [
  ['What do you call a cat with a thousand feet?', 'A caterpillar!'],
  ['What is a cat’s favorite color?', 'Purr-ple!'],
  ['What is a cat’s favorite dessert?', 'Mice cream!'],
  ['Why did the cat sit on the computer?', 'To keep an eye on the mouse!'],
  ['What do you call a pile of kittens?', 'A meow-ntain!'],
  ['How do cats end an argument?', 'They hiss and make up!'],
  ['What is a cat’s favorite subject at school?', 'Hiss-tory!'],
  ['Why don’t cats play cards in the jungle?', 'Too many cheetahs!'],
  ['What do you call a cat at the beach in December?', 'Sandy Claws!'],
  ['What does a cat read every morning?', 'The mews-paper!'],
  ['Where does a cat go when it loses its tail?', 'The re-tail store!'],
  ['Why was the cat scared of the tree?', 'Because of its bark!'],
  ['What is a cat’s favorite button on the remote?', 'Paws!'],
  ['How does a cat bake a cake?', 'From scratch!'],
  ['Why is Eneri’s cat so good at Persian?', 'It’s a Purr-sian cat!'],
  ['What do you call a cat with eight legs that loves computers?', 'An Octocat! 🐙'],
  ['What did the cat say when it got a new ball of yarn?', '“That’s sew purr-fect!”'],
  ['What is a cat’s favorite musical?', 'Hamil-tuna! 🐟'],
  ['How do cats keep law and order?', 'Claw enforcement!'],
  ['What do cats like to eat for breakfast?', 'Mice Krispies!'],
  ['Why did the kitten get sent to the principal’s office?', 'A bad cat-titude!'],
  ['Why did the cat wear a fancy outfit?', 'It was feline fine!'],
];

const KEY = 'eneri-riddle';
function nextIndex() {
  let st;
  try { st = JSON.parse(localStorage.getItem(KEY)); } catch { st = null; }
  if (!st?.order || st.order.length !== RIDDLES.length || st.at >= st.order.length) {
    const order = RIDDLES.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    st = { order, at: 0 };
  }
  const i = st.order[st.at++];
  try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* ignore */ }
  return i;
}

// The popup: the whole cat under a speech bubble; a tap for the answer
// (the cat swats and meows), then another or done.  Given the windowsill
// cat (from), it leaves the window while it asks, and comes back after.
export function riddle(from = null) {
  if (document.querySelector('.riddle')) return;
  const o = document.createElement('div');
  o.className = 'riddle';
  document.body.append(o);
  from?.classList.add('riddling');
  const close = () => {
    document.removeEventListener('keydown', key); removeEventListener('hashchange', close);
    o.classList.add('out'); setTimeout(() => { o.remove(); from?.classList.remove('riddling'); }, 200);
  };
  const key = e => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', key);
  addEventListener('hashchange', close);
  o.addEventListener('click', e => { if (e.target === o) close(); });
  // Built once; "Another one!" only swaps the words (a quick fade), so the
  // card and the cat don't pop in again.
  o.innerHTML = `<div class="riddle-card">
      <p class="riddle-q"></p>
      <p class="riddle-a"></p>
      <div class="riddle-actions">
        <button type="button" class="btn primary riddle-show">Tap for the answer</button>
        <div class="row center riddle-more">
          <button type="button" class="btn riddle-done">Done</button>
          <button type="button" class="btn primary riddle-next">Another one!</button>
        </div>
      </div>
    </div>
    <div class="riddle-cat">${CAT_SVG}</div>`;
  const $ = s => o.querySelector(s), card = $('.riddle-card');
  $('.riddle-cat svg').classList.add('idle');
  const ask = (again = false) => {
    const [q, a] = RIDDLES[nextIndex()];
    $('.riddle-q').textContent = q;
    $('.riddle-a').textContent = a;
    card.classList.remove('answered');
    if (again) $('.riddle-q').animate?.([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'ease-out' });
    $('.riddle-show').focus();
  };
  $('.riddle-show').onclick = () => {
    card.classList.add('answered'); // (space for it all is kept: nothing moves)
    $('.riddle-a').animate?.([{ transform: 'scale(.6)', opacity: 0 }, { transform: 'scale(1.08)', opacity: 1, offset: .6 }, { transform: 'none' }], { duration: 380, easing: 'ease-out' });
    const svg = $('.riddle-cat svg');
    svg.classList.remove('swat'); void svg.getBBox?.(); svg.classList.add('swat'); setTimeout(() => svg.classList.remove('swat'), 900);
    $('.riddle-cat').animate?.([{ transform: 'none' }, { transform: 'translateY(-10px)' }, { transform: 'none' }], { duration: 450, easing: 'ease-out' });
    sound.meow({ pitch: 1.3 });
    $('.riddle-next').focus();
  };
  $('.riddle-next').onclick = () => ask(true);
  $('.riddle-done').onclick = close;
  ask();
}
