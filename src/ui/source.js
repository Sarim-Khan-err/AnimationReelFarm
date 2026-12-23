// The part of the board that says whose style the video copies. Nothing is made before somebody has chosen a category or
// a creator. The address of the page always names the choice, so loading it again or sending it on keeps it.
import * as reel from '../conductor.js';
import { LOOKS } from './box.js';
import { profileFrame } from './embeds.js';
import { $, element } from './page.js';
import { startPicker } from './picker.js';
import { thumb } from './tiles.js';

const KINDS = ['creator', 'category'];
const ID = /^[a-z]{2}_[a-z2-7]{26}$/;
// Without the directory, the styles that this app draws are still there.
const alone = { categories: LOOKS.map(({ id, name }) => ({ id, name, renderer: id })), creators: [] };

export function startSource({ box, front }) {
  const [panel, card, list, need] = ['#source', '#chosen', '#picker', '#choose-first'].map((name) => $(name));
  const query = new URLSearchParams(location.search);
  const asked = KINDS.map((kind) => ({ kind, id: query.get(kind) })).find(({ id }) => id);
  let loaded = false;
  let changing = false;
  let shown; // the item on the card

  const picker = startPicker({
    box: list,
    choose(item) {
      changing = false;
      box.pick(item.look, item);
      $('#change').focus({ preventScroll: true }); // the list that had the focus is gone
    },
  });
  const itemNow = () => (box.from && picker.itemOf(box.from)) ?? (box.look ? picker.categoryOf(box.look) : undefined);

  function show() {
    if (!loaded) return;
    const item = itemNow();
    if (item) need.hidden = true;
    const open = !item || changing;
    list.hidden = !open;
    card.hidden = open;
    $('#ll').textContent = open ? 'Whose style do you want to copy?' : 'You’re copying';
    if (item?.id === shown?.id) return;
    shown = item;
    picker.mark(item);
    if (item) card.replaceChildren(...faceOf(item));
  }
  function faceOf(item) {
    const change = element('button', { id: 'change', className: 'mid quiet', onclick: startChange }, 'Change');
    const words = element('span', { className: 'who' }, element('b', { dir: 'auto' }, item.name));
    if (item.about) words.append(element('small', {}, item.about));
    const row = element('div', { className: 'row' }, thumb(item.category), words, change);
    if (item.creator) return [row, profileFrame(item.creator)];
    return item.category.art?.length ? [row, thumb(item.category, 'large')] : [row];
  }
  function startChange() {
    changing = true;
    show();
    picker.focus();
  }
  // Escape goes back to the one that was chosen.
  list.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !changing) return;
    changing = false;
    show();
    $('#change').focus();
  });
  // A link to a reel stays as it came until somebody makes their own.
  function keepAddress() {
    if (!loaded || !shown || location.hash || !ID.test(shown.id)) return;
    const address = `${location.pathname}?${shown.kind}=${shown.id}`;
    if (address !== location.pathname + location.search) history.replaceState(null, '', address);
  }
  function refresh() {
    show();
    keepAddress();
  }
  document.addEventListener('stylechosen', refresh);
  document.addEventListener('reelscreen', refresh);

  return {
    // Fills the list, and then takes the choice from the address. That one counts more than an older draft, but not more
    // than the look of a reel that somebody shared.
    async begin() {
      const known = await Promise.resolve(front).catch(() => {});
      picker.fill(known?.categories.some(reel.canMake) ? known : alone);
      loaded = true;
      panel.dataset.loaded = '';
      const item = asked && picker.itemOf(asked);
      const shared = location.hash && box.look;
      if (item && (!shared || shared === item.look)) box.pick(item.look, item);
      else refresh();
    },
    ask() {
      need.textContent = 'Choose a category or a creator first.';
      need.hidden = false;
      changing = false;
      show();
      panel.scrollIntoView({ block: 'nearest' });
      picker.focus();
    },
    get name() {
      return shown?.name;
    },
  };
}
