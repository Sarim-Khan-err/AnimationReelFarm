// The list of all creators, with its own search, categories and order. The choice stays in the address, so Back, a
// reload and a link all bring the same list.
import * as reel from '../conductor.js';
import { $ } from './page.js';
import { count, creatorCard, sieve } from './tiles.js';

const down = (field) => (a, b) => (b[field] ?? -1) - (a[field] ?? -1);
const ORDERS = {
  likes: ['Most liked video', down('likes')],
  followers: ['Most followers', down('followers')],
  name: ['Name', (a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' })],
};
// Moves a card without loading its profile again, where the browser can do that.
const move = (list, card) => (list.moveBefore && card.isConnected ? list.moveBefore(card, null) : list.append(card));

export function startCreatorList({ creators, query, onEmpty }) {
  const [field, order, list] = [$('#who'), $('#order'), $('#people')];
  const cards = new Map(creators.map((creator) => [creator.id, creatorCard(creator)]));
  let category = '';

  function show() {
    const words = field.value.trim();
    const found = words ? reel.find({ words, categories: [], creators, most: creators.length }).creators : creators;
    const ids = new Set(found.filter((one) => !category || one.category.id === category).map(({ id }) => id));
    for (const [id, card] of cards) card.hidden = !ids.has(id);
    const all = count(creators.length, 'creator');
    $('#sub').textContent = ids.size === creators.length ? all : `${ids.size} of ${all}`;
    list.hidden = !ids.size;
    onEmpty(!ids.size);
    keep({ find: words, style: category, sort: order.value === 'likes' ? '' : order.value });
  }
  function keep(choice) {
    const address = new URL(location.href);
    for (const [name, value] of Object.entries(choice))
      if (value) address.searchParams.set(name, value);
      else address.searchParams.delete(name);
    if (address.href !== location.href) history.replaceState(history.state, '', address);
  }
  function sort() {
    const [, compare] = ORDERS[order.value];
    for (const { id } of [...creators].sort(compare)) move(list, cards.get(id));
  }

  order.append(...Object.entries(ORDERS).map(([value, [name]]) => new Option(name, value)));
  order.value = Object.hasOwn(ORDERS, query.sort ?? '') ? query.sort : 'likes';
  field.value = query.find ?? '';
  sort();
  const known = new Map(creators.map((creator) => [creator.category.id, creator.category.name]));
  const options = [{ value: '', name: 'All' }, ...[...known].map(([value, name]) => ({ value, name }))];
  const choose = sieve($('#sieve'), options, (id) => ((category = id), show()), query.style);

  field.addEventListener('input', show);
  order.addEventListener('change', () => (sort(), show()));
  $('#tools').hidden = false;
  return {
    clear() {
      field.value = '';
      choose('');
      field.focus();
    },
  };
}
