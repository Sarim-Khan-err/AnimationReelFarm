// The homepage: one style that plays, the top categories and the creators who grow fastest.
import * as reel from '../conductor.js';
import { $, element } from './page.js';
import { showPage, showProblem, startShell } from './shell.js';
import { startPreview } from './style-preview.js';
import { addressOf, categoryTile, chip, creatorRow, SAMPLES, tintOf } from './tiles.js';

const TOP = 6;
const RISING = 12;

export async function startHome() {
  let front;
  try {
    front = await startShell();
  } catch (error) {
    return showProblem(error);
  }
  const { categories, creators } = front;
  const again = reel.recent();
  $('#recent').append(...again.map(chip));
  $('#again').hidden = !again.length;
  $('#categories').append(...categories.slice(0, TOP).map(categoryTile));
  $('#rising').append(
    ...creators
      .slice(0, RISING)
      .map((creator, i) => creatorRow({ creator, about: creator.category.name, rank: i + 1 })),
  );
  const order = 'Ordered by how much their views grew this week.';
  $('#rising-note').textContent = creators.some((creator) => creator.sample) ? `${order} ${SAMPLES}` : order;
  $('#schemes').append(...categories.slice(0, TOP).map(scheme));
  showFeature(categories[0]);
  showPage();
  await play(categories[0]).catch((error) => console.error(error)); // the still picture stays
}

function scheme({ id, name, colours }) {
  const strip = element(
    'span',
    { className: 'strip' },
    ...colours.map((colour) => {
      const part = element('i');
      part.style.background = colour;
      return part;
    }),
  );
  return element('li', {}, element('a', { href: addressOf({ kind: 'category', id }) }, strip, element('b', {}, name)));
}

function showFeature({ id, name, about, colours, shots }) {
  $('#feature-name').textContent = name;
  $('#feature-about').textContent = about;
  $('#feature-open').href = addressOf({ kind: 'category', id });
  $('#feature').style.setProperty('--tint', tintOf(colours));
  $('#poster').src = shots[0] ?? '';
  $('#left').src = shots[1] ?? shots[0] ?? '';
  $('#right').src = shots[2] ?? shots[0] ?? '';
}
async function play({ id, name }) {
  const { style } = await reel.openCategory(id);
  const look = reel.lookOf(style);
  if (!look) return ($('#play').hidden = true);
  const preview = await startPreview({ look });
  $('#preview').setAttribute('aria-label', `A video in the style of ${name}`);
  await preview.show(reel.makeBoard(style.story.example).board);
}
