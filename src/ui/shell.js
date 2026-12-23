// What every page of the directory has: the places at the side, the search at the top and the way back.
import * as reel from '../conductor.js';
import { $, element } from './page.js';
import { startSearch } from './search.js';
import { addressOf, tintOf } from './tiles.js';

const AT_THE_SIDE = 6;
const PROBLEM = {
  NOT_FOUND: ["This page isn't here", 'The link may be old or incomplete.'],
  OFFLINE: ["This page didn't load", 'Check your connection, then try again.'],
};

export function countSaved() {
  $('#saved-count').textContent = reel.saved().length || '';
}
export function markPlace(place) {
  for (const link of document.querySelectorAll('#places a'))
    if (link.dataset.place === place) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
}

export function showProblem(error) {
  console.error(error);
  const code = PROBLEM[error.code] ? error.code : 'OFFLINE';
  const [title, text] = PROBLEM[code];
  $('#problem-title').textContent = title;
  $('#problem-text').textContent = text;
  $('#retry').hidden = code === 'NOT_FOUND';
  $('#first').hidden = code !== 'NOT_FOUND';
  $('#problem').hidden = false;
  document.body.dataset.state = 'problem';
}
export function showPage() {
  $('#page').hidden = false;
  document.body.dataset.state = 'open';
}

// Answers with the front file as a promise, because every page can already show something without it.
export function startShell({ id } = {}) {
  markPlace(document.body.dataset.place);
  countSaved();
  addEventListener('storage', countSaved); // saved in another tab
  addEventListener('pageshow', countSaved);
  $('#retry').addEventListener('click', () => location.reload());
  const inside = document.referrer.startsWith(location.origin + '/') && history.length > 1;
  $('#back').hidden = !id;
  $('#back').addEventListener('click', () => (inside ? history.back() : location.assign('./')));

  const front = reel.openFront();
  startSearch({ front });
  front.then(
    ({ categories }) =>
      $('#side-categories').append(
        ...categories.slice(0, AT_THE_SIDE).map((category) => {
          const dot = element('i', { className: 'dot' });
          dot.style.setProperty('--tint', tintOf(category.colours));
          const link = element('a', { href: addressOf({ kind: 'category', id: category.id }) }, dot, category.name);
          if (category.id === id) link.setAttribute('aria-current', 'page');
          return element('li', {}, link);
        }),
      ),
    () => ($('#shelf').hidden = true), // the page itself says what went wrong
  );
  return front;
}
