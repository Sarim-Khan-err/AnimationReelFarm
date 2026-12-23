// The page of one category: how it looks, the creators who use it, and Create video.
import * as reel from '../conductor.js';
import { $, element } from './page.js';
import { showPage, showProblem, startShell } from './shell.js';
import { showStyle, startCreate } from './style-page.js';
import { startWindows } from './window.js';
import { startRail } from './rail.js';
import { count, cover, creatorCard, isSafe, videoCard } from './tiles.js';

const OTHERS = 4;

export async function startCategory(id) {
  const front = startShell({ id: id ?? 'first' });
  let found;
  try {
    found = await reel.openCategory(id);
  } catch (error) {
    front.catch(() => {}); // it fails for the same reason
    return showProblem(error);
  }
  const { category, counts, style } = found;
  const colours = style.look.colours.map((colour) => colour.value);
  const { profiles } = counts;
  const item = { kind: 'category', id: category.id, name: category.name, colours };
  showStyle({
    ...found,
    name: category.name,
    about: category.about,
    gist: profiles
      ? [element('b', {}, count(profiles, 'creator')), ` ${profiles === 1 ? 'uses' : 'use'} this style`]
      : [],
    item,
  });
  const some = found.videos.filter(isSafe);
  $('#videos').append(...some.map(videoCard));
  $('#videos').closest('section').hidden = !some.length;
  showCreators(found);
  startCreate({ style, item });
  startWindows(front);
  showPage();
  startRail($('#videos'));
  front.then(
    ({ categories }) => {
      const at = categories.findIndex((other) => other.id === category.id);
      const others = [...categories.slice(at + 1), ...categories.slice(0, at)].slice(0, OTHERS);
      $('#categories').append(...others.map(cover));
      $('#also').hidden = !others.length;
    },
    (error) => console.error(error),
  );
}

function showCreators({ category, creators, more }) {
  const list = $('#creators');
  const button = $('#more');
  let page = 0;
  const add = (some) => list.append(...some.map(creatorCard));
  add(creators);
  list.closest('section').hidden = !creators.length;
  button.hidden = !more;
  button.addEventListener('click', async () => {
    button.disabled = true;
    try {
      const next = await reel.openCreators(category.id, page + 1);
      page = next.page;
      add(next.creators);
      button.hidden = !next.more;
      $('#heard').textContent = `${next.creators.length} more creators`;
    } catch (error) {
      console.error(error);
      $('#heard').textContent = "The next creators didn't load. Try again.";
      button.textContent = 'Try again';
    }
    button.disabled = false;
  });
}
