// The lists. ?show=creators and ?show=saved choose another one than the categories.
import * as reel from '../conductor.js';
import { $, element } from './page.js';
import { markPlace, showPage, showProblem, startShell } from './shell.js';
import { categoryTile, creatorRow, platformName, SAMPLES, short } from './tiles.js';

const aboutOf = ({ followers, category }) =>
  followers === undefined ? category.name : `${category.name} · ${short(followers)} followers`;

export async function startBrowse(show) {
  let front;
  try {
    front = await startShell();
  } catch (error) {
    return showProblem(error);
  }
  const place = ['creators', 'saved'].includes(show) ? show : 'categories';
  markPlace(place);
  ({ categories: showCategories, creators: showCreators, saved: showSaved })[place](front);
  document.title = `${$('#title').textContent} · CreativeFarmPedia`;
  showPage();
}

function fill(list, items) {
  $(list).replaceChildren(...items);
  $(list).hidden = !items.length;
}

function showCategories({ categories }) {
  $('#title').textContent = 'Categories';
  $('#sub').textContent = 'Each one is a way of making videos. Open it to see how it works and make your own.';
  fill('#categories', categories.map(categoryTile));
}

function showCreators({ creators }) {
  $('#title').textContent = 'Creators';
  const order = 'Ordered by how much their views grew this week.';
  $('#sub').textContent = creators.some((creator) => creator.sample) ? `${order} ${SAMPLES}` : order;
  const platforms = [...new Set(creators.map((creator) => creator.platform))];
  const buttons = ['', ...platforms].map((platform) =>
    element('button', { className: 'chip', onclick: () => sift(platform) }, platform ? platformName(platform) : 'All'),
  );
  function sift(platform) {
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(['', ...platforms][i] === platform)));
    const some = creators.filter((creator) => !platform || creator.platform === platform);
    fill(
      '#rising',
      some.map((creator, i) => creatorRow({ creator, about: aboutOf(creator), rank: i + 1 })),
    );
    $('#heard').textContent = `${some.length} creators`;
  }
  $('#sieve').append(...buttons);
  $('#sieve').hidden = platforms.length < 2;
  sift('');
}

function showSaved({ categories, creators }) {
  const saved = reel.saved();
  const byId = new Map([...categories, ...creators].map((item) => [item.id, item]));
  $('#title').textContent = 'Saved';
  $('#sub').textContent = 'Kept in this browser. Nobody else can see it.';
  $('#none').textContent = 'Nothing here yet. Open a category or a creator and press Save.';
  $('#none').hidden = saved.length > 0;
  const of = (kind) => saved.filter((item) => item.kind === kind);
  fill(
    '#categories',
    of('category').map((item, i) =>
      categoryTile(byId.get(item.id) ?? { ...item, about: '', shots: [], seconds: { min: 15, max: 60 } }, i),
    ),
  );
  fill(
    '#rising',
    of('creator').map((item) => {
      const creator = byId.get(item.id) ?? item;
      return creatorRow({ creator, about: creator.category?.name ?? '' });
    }),
  );
}
