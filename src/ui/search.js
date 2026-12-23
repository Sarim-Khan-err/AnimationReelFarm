// The search at the top of every page. Results open under it while you type. The arrow keys move through them.
import * as reel from '../conductor.js';
import { $, element } from './page.js';
import { addressOf, face, platformName, tintOf } from './tiles.js';

const MOST = 5; // of each kind
const MAC = /Mac|iPhone|iPad/.test(navigator.platform);

export function startSearch({ front }) {
  const field = $('#find');
  const panel = $('#found');
  let known = { categories: [], creators: [] };
  let options = [];
  let at = -1;
  $('#hot').textContent = MAC ? '\u2318K' : 'Ctrl K';

  front.then(
    (loaded) => {
      known = loaded;
      if (document.activeElement === field) show();
    },
    () => {},
  );

  function option({ kind, id, name, about, picture }) {
    const link = element(
      'a',
      { id: `found-${options.length}`, href: addressOf({ kind, id }), tabIndex: -1 },
      picture,
      element('span', { className: 'who' }, element('b', { dir: 'auto' }, name), element('small', {}, about)),
    );
    link.setAttribute('role', 'option');
    link.setAttribute('aria-selected', 'false');
    link.addEventListener('pointermove', () => choose(options.indexOf(link)));
    options.push(link);
    return link;
  }
  function group(title, items) {
    if (!items.length) return [];
    const made = element('div', {}, element('span', { className: 'title' }, title), ...items.map(option));
    made.setAttribute('role', 'group');
    made.setAttribute('aria-label', title);
    return [made];
  }
  const ofCategory = ({ id, name, colours, shots }) => {
    const picture = shots[0]
      ? element('img', { className: 'thumb', src: shots[0], alt: '' })
      : element('i', { className: 'dot' });
    picture.style.setProperty('--tint', tintOf(colours));
    return { kind: 'category', id, name, about: 'Category', picture };
  };
  const ofCreator = (creator) => ({
    kind: 'creator',
    id: creator.id,
    name: creator.name,
    about: `${creator.sample ? 'Sample creator' : platformName(creator.platform)} · ${creator.category.name}`,
    picture: face(creator),
  });

  function show() {
    const words = field.value.trim();
    options = [];
    at = -1;
    const parts = words ? results(words) : start();
    panel.replaceChildren(...parts);
    panel.hidden = !parts.length;
    field.setAttribute('aria-expanded', String(!panel.hidden));
    field.removeAttribute('aria-activedescendant');
    if (words) $('#heard').textContent = options.length ? `${options.length} results` : 'Nothing found';
    if (words && options.length) choose(0);
  }
  function results(words) {
    const { categories, creators } = reel.find({ words, ...known, most: MOST });
    if (!categories.length && !creators.length)
      return [element('p', {}, `Nothing found for \u201c${words}\u201d. Try a shorter word.`)];
    return [...group('Categories', categories.map(ofCategory)), ...group('Creators', creators.map(ofCreator))];
  }
  function start() {
    const ids = new Set(reel.recent().map((item) => item.id));
    const again = [
      ...known.categories.filter(({ id }) => ids.has(id)).map(ofCategory),
      ...known.creators.filter(({ id }) => ids.has(id)).map(ofCreator),
    ];
    return [
      ...group('Recently opened', again.slice(0, 4)),
      ...group(
        'Top categories',
        known.categories
          .filter(({ id }) => !ids.has(id))
          .slice(0, 4)
          .map(ofCategory),
      ),
    ];
  }
  function choose(next) {
    options[at]?.setAttribute('aria-selected', 'false');
    at = next;
    options[at]?.setAttribute('aria-selected', 'true');
    if (options[at]) field.setAttribute('aria-activedescendant', options[at].id);
  }
  function close() {
    panel.hidden = true;
    field.setAttribute('aria-expanded', 'false');
    field.removeAttribute('aria-activedescendant');
  }

  field.addEventListener('input', show);
  field.addEventListener('focus', show);
  field.addEventListener('keydown', (e) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (step && options.length) {
      e.preventDefault();
      if (panel.hidden) show();
      choose((at + step + options.length) % options.length);
      options[at].scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter' && options[at] && !panel.hidden) {
      e.preventDefault();
      options[at].click();
    } else if (e.key === 'Escape') {
      if (field.value) field.value = '';
      close();
      field.blur();
    }
  });
  addEventListener('keydown', (e) => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) || $('dialog[open]');
    const hot = (e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !typing);
    if (!hot || $('dialog[open]')) return;
    e.preventDefault();
    field.focus();
    field.select();
  });
  addEventListener('pointerdown', (e) => !$('#finder').contains(e.target) && close());
  $('#finder').addEventListener(
    'focusout',
    (e) => e.relatedTarget && !$('#finder').contains(e.relatedTarget) && close(),
  );
}
