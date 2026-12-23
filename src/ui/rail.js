// A row that scrolls sideways. It fades out where it goes on, and a button there moves it, for people without a touchpad.
import { element, icon } from './page.js';

export function startRail(list) {
  const move = (way) => () => list.scrollBy({ left: way * list.clientWidth * 0.8, behavior: 'smooth' });
  const buttons = [
    ['back', 'Show the ones before', -1],
    ['next', 'Show the next ones', 1],
  ].map(([sign, label, way]) => {
    const button = element('button', { className: `round ${sign}`, onclick: move(way) }, icon(sign));
    button.setAttribute('aria-label', label);
    return button;
  });
  list.parentElement.append(...buttons);
  function mark() {
    const before = list.scrollLeft > 8;
    const after = list.scrollLeft < list.scrollWidth - list.clientWidth - 8;
    list.classList.toggle('before', before);
    list.classList.toggle('after', after);
    buttons[0].hidden = !before;
    buttons[1].hidden = !after;
  }
  list.addEventListener('scroll', mark, { passive: true });
  new ResizeObserver(mark).observe(list);
  mark();
}
