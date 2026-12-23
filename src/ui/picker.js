// Whose style to copy: a list of the categories and creators, with a search. The homepage has it in a window, and the
// board has it open. An item is { kind: 'category' or 'creator', id, name, about, look, category, creator }.
import * as reel from '../conductor.js';
import { element, icon } from './page.js';
import { addressOf, count, thumb } from './tiles.js';

const ALL = 1000; // the front file holds far fewer

// box: the empty element for the list   choose(item) runs when somebody picks one
export function startPicker({ box, choose }) {
  let known = { categories: [], creators: [] };
  let options = []; // [{ item, button }], in the order of the page
  let chosen;
  let kind = 'creator'; // the half of the list that is open. A search goes through both

  const field = element('input', {
    type: 'search',
    placeholder: 'Find a category or creator',
    autocomplete: 'off',
    spellcheck: false,
  });
  field.setAttribute('aria-label', 'Find a category or creator');
  const halves = Object.entries({ creator: 'Creators', category: 'Categories' }).map(([value, name]) =>
    element('button', { value, onclick: () => open(value) }, name),
  );
  const list = element('div', { className: 'ready' });
  list.setAttribute('role', 'listbox');
  list.setAttribute('aria-label', 'Categories and creators');
  const later = element('div', { className: 'later' });
  const none = element('p', { hidden: true }, 'Nothing found. Try a shorter word.');
  const scroll = element('div', { className: 'scroll' }, list, later, none);
  box.classList.add('picker');
  const switcher = element('div', { className: 'halves' }, ...halves);
  box.append(element('label', { className: 'seek' }, icon('search'), field), switcher, scroll);

  const ofCategory = (category) => ({
    kind: 'category',
    id: category.id,
    name: category.name,
    about: category.profiles === undefined ? '' : count(category.profiles, 'creator'),
    look: reel.canMake(category) ? category.renderer : null,
    category,
  });
  function ofCreator(creator) {
    const category = known.categories.find(({ id }) => id === creator.category.id);
    return {
      kind: 'creator',
      id: creator.id,
      name: creator.name,
      about: creator.category.name,
      look: category && reel.canMake(category) ? category.renderer : null,
      category,
      creator,
    };
  }
  const face = ({ name, about, category }) => {
    const words = element('span', { className: 'who' }, element('b', { dir: 'auto' }, name));
    if (about) words.append(element('small', {}, about));
    return [thumb(category ?? {}), words];
  };
  function option(item) {
    const button = element('button', { tabIndex: -1, onclick: () => choose(item) }, ...face(item));
    button.setAttribute('role', 'option');
    button.setAttribute('aria-selected', String(item.id === chosen));
    options.push({ item, button });
    return button;
  }
  // A style that can't be made here yet leads to its own page, where its files are.
  const page = (item) => element('a', { href: addressOf(item) }, ...face(item), icon('next'));

  function group(title, items, make) {
    if (!items.length) return [];
    const made = element('div', {}, element('span', { className: 'title' }, title), ...items.map(make));
    made.setAttribute('role', 'group');
    made.setAttribute('aria-label', title);
    return [made];
  }
  function draw() {
    const words = field.value.trim();
    const found = words ? reel.find({ words, ...known, most: ALL }) : known;
    const items = [...found.creators.map(ofCreator), ...found.categories.map(ofCategory)].filter(
      (item) => words || item.kind === kind,
    );
    const can = (one) => items.filter((item) => item.look && item.kind === one);
    for (const half of halves) half.setAttribute('aria-pressed', String(!words && half.value === kind));
    options = [];
    list.replaceChildren(...group('Creators', can('creator'), option), ...group('Categories', can('category'), option));
    later.replaceChildren(
      ...group(
        'Files only for now',
        items.filter((item) => !item.look),
        page,
      ),
    );
    none.hidden = Boolean(items.length);
    const first = options.find(({ item }) => item.id === chosen) ?? options[0];
    if (first) first.button.tabIndex = 0; // one stop for the Tab key. The arrow keys move inside the list
    scroll.scrollTop = 0;
  }
  function open(half) {
    kind = half;
    field.value = '';
    draw();
  }
  function go(at) {
    const next = options[Math.max(0, Math.min(options.length - 1, at))];
    if (!next) return;
    for (const { button } of options) button.tabIndex = -1;
    next.button.tabIndex = 0;
    next.button.focus();
  }
  field.addEventListener('input', draw);
  field.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') go(0);
    else if (e.key === 'Enter' && field.value.trim() && options[0]) choose(options[0].item);
    else if (e.key !== 'Enter') return;
    e.preventDefault(); // Enter must not send the form around the list
  });
  list.addEventListener('keydown', (e) => {
    const at = options.findIndex(({ button }) => button === document.activeElement);
    const to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: options.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    if (to < 0) field.focus();
    else go(to);
  });

  return {
    fill(front) {
      known = front;
      if (!front.creators.length) kind = 'category';
      draw();
    },
    mark(item) {
      chosen = item?.id;
      kind = item?.kind ?? kind;
      field.value = '';
      draw();
    },
    // Only the ones that can be made here. from: { kind, id }
    itemOf({ kind, id }) {
      const entry = known[kind === 'creator' ? 'creators' : 'categories'].find((one) => one.id === id);
      const item = entry && (kind === 'creator' ? ofCreator : ofCategory)(entry);
      return item?.look ? item : undefined;
    },
    categoryOf: (look) => known.categories.map(ofCategory).find((item) => item.look === look),
    // On a phone, the field would bring up the keyboard over the list.
    focus() {
      if (matchMedia('(pointer: coarse)').matches || !field.offsetParent)
        go(options.findIndex((o) => o.item.id === chosen));
      else field.focus();
    },
  };
}
