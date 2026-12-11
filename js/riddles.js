// Cat riddles: tap the little cat on the home page's lesson path and,
// after its stretch, it asks one.  Tap for the answer; "Another one!"
// for the next.  They come round in a shuffled order that carries on
// across visits (localStorage 'eneri-riddle'), so they don't repeat soon.
import { esc } from './util.js?v=629645faed';
import * as sound from './sound.js?v=37b0d5b36e';
import { CAT_SVG } from './cat-svg.js?v=c0077a0a8d';

export const RIDDLES = [
  ['What do you call a cat with a thousand feet?', 'A caterpillar!'],
  ['What is a cat’s favorite color?', 'Purr-ple!'],
  ['What do cats eat for breakfast?', 'Mice Krispies!'],
  ['What is a cat’s favorite dessert?', 'Mice cream!'],
  ['Why did the cat sit on the computer?', 'To keep an eye on the mouse!'],
  ['What do you call a pile of kittens?', 'A meow-ntain!'],
  ['How do cats end an argument?', 'They hiss and make up!'],
  ['What is a cat’s favorite subject at school?', 'Hiss-tory!'],
  ['Why don’t cats play cards in the jungle?', 'Too many cheetahs!'],
  ['What do you call a cat at the beach in December?', 'Sandy Claws!'],
  ['What kind of car does a cat drive?', 'A Catillac!'],
  ['What does a cat read every morning?', 'The mews-paper!'],
  ['Where does a cat go when it loses its tail?', 'The re-tail store!'],
  ['Why was the cat scared of the tree?', 'Because of its bark!'],
  ['What is a cat’s favorite button on the remote?', 'Paws!'],
  ['How does a cat bake a cake?', 'From scratch!'],
  ['Why is Eneri’s cat so good at Persian?', 'It’s a Purr-sian cat!'],
  ['What do you call a cat that loves to bowl?', 'An alley cat!'],
  ['What is a cat’s favorite song?', 'Three Blind Mice!'],
  ['What did the cat say when it got a new ball of yarn?', '“That’s sew purr-fect!”'],
  ['Which cats love the water?', 'Octo-pusses!'],
  ['What do you call a cat that gets everything it wants?', 'Purr-suasive!'],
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
  o.setAttribute('role', 'dialog');
  o.setAttribute('aria-modal', 'true');
  o.setAttribute('aria-label', 'A riddle from the cat');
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
  const ask = () => {
    const [q, a] = RIDDLES[nextIndex()];
    o.innerHTML = `<div class="riddle-card">
      <p class="riddle-q">${esc(q)}</p>
      <button type="button" class="btn primary riddle-show">Tap for the answer</button>
      <p class="riddle-a" hidden>${esc(a)}</p>
      <div class="row center riddle-more" hidden>
        <button type="button" class="btn riddle-done">Done</button>
        <button type="button" class="btn primary riddle-next">Another one!</button>
      </div>
    </div>
    <div class="riddle-cat">${CAT_SVG}</div>`;
    o.querySelector('.riddle-cat svg').classList.add('idle');
    const $ = s => o.querySelector(s);
    $('.riddle-show').onclick = () => {
      $('.riddle-show').hidden = true;
      $('.riddle-a').hidden = false;
      $('.riddle-more').hidden = false;
        $('.riddle-a').animate?.([{ transform: 'scale(.6)', opacity: 0 }, { transform: 'scale(1.08)', opacity: 1, offset: .6 }, { transform: 'none' }], { duration: 380, easing: 'ease-out' });
      const svg = $('.riddle-cat svg');
      svg.classList.remove('swat'); void svg.getBBox?.(); svg.classList.add('swat'); setTimeout(() => svg.classList.remove('swat'), 900);
      $('.riddle-cat').animate?.([{ transform: 'none' }, { transform: 'translateY(-10px)' }, { transform: 'none' }], { duration: 450, easing: 'ease-out' });
      sound.meow({ pitch: 1.3 });
      $('.riddle-next').focus();
    };
    $('.riddle-next').onclick = ask;
    $('.riddle-done').onclick = close;
    $('.riddle-show').focus();
  };
  ask();
}
