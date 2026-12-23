// The screenshots. Select one to see it large. The arrow keys move on, and Escape or a click beside it goes back.
import { $, element, openDialog, still } from './page.js';

// Changes the page while the browser turns one picture into the other. Without that skill, it changes at once.
async function morph(from, to, change) {
  if (!document.startViewTransition || still.matches) return change();
  const NAME = 'shot';
  from.style.viewTransitionName = NAME;
  const move = document.startViewTransition(() => {
    from.style.viewTransitionName = '';
    change();
    to.style.viewTransitionName = NAME;
  });
  await move.finished.catch(() => {});
  to.style.viewTransitionName = '';
}

export function startShots(shots) {
  const large = $('#large');
  const picture = $('#large-shot');
  let at = 0;

  const small = shots.map(({ url, shows }, i) => {
    const image = element('img', { src: url, alt: shows, width: 540, height: 960, loading: 'lazy' });
    const button = element('button', { onclick: () => open(i) }, image);
    button.setAttribute('aria-haspopup', 'dialog');
    $('#shots').append(element('li', {}, button));
    return image;
  });

  function put(i) {
    at = (i + shots.length) % shots.length;
    Object.assign(picture, { src: shots[at].url, alt: shots[at].shows });
    $('#large-about').textContent = shots[at].shows;
  }
  function open(i) {
    morph(small[i], picture, () => {
      put(i);
      openDialog(large);
    });
  }
  // Back into the small one, when that is still on the screen.
  async function shut() {
    const { top, bottom, left, right } = small[at].getBoundingClientRect();
    const seen = bottom > 0 && top < innerHeight && right > 0 && left < innerWidth;
    if (!seen) return large.close();
    large.classList.add('now');
    await morph(picture, small[at], () => large.close());
    large.classList.remove('now');
  }
  function step(by) {
    put(at + by);
    if (!still.matches)
      picture.animate([{ opacity: 0.2, transform: `translateX(${by * 26}px)` }, {}], {
        duration: 320,
        easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
      });
  }
  $('#before').addEventListener('click', () => step(-1));
  $('#after').addEventListener('click', () => step(1));
  large.addEventListener('cancel', (e) => {
    e.preventDefault();
    shut();
  });
  // Before the button's own way to close, which every window has.
  const button = $('.close', large);
  button.addEventListener(
    'click',
    (e) => {
      e.stopImmediatePropagation();
      shut();
    },
    { capture: true },
  );
  large.addEventListener('keydown', (e) => {
    const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (by) step(by);
  });
}
