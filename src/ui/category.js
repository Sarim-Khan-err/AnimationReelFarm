// The page of one category: how it looks, the creators who work this way, and Create video.
import * as reel from '../conductor.js';
import { $, element } from './page.js';
import { showPage, showProblem, startShell } from './shell.js';
import { factsOf, showStyle, startCreate } from './style-page.js';
import { categoryTile, creatorRow, platformName, SAMPLES } from './tiles.js';

const OTHERS = 3;

export async function startCategory(id) {
  const front = startShell({ id: id ?? 'first' });
  let found;
  try {
    found = await reel.openCategory(id);
  } catch (error) {
    front.catch(() => {}); // it fails for the same reason
    return showProblem(error);
  }
  const { category, files, style } = found;
  const colours = style.look.colours.map((colour) => colour.value);
  const shot = files.find((file) => file.kind === 'screenshot');
  showStyle({
    ...found,
    name: category.name,
    about: category.about,
    picture: element('img', { src: shot?.url ?? '', alt: '', width: 540, height: 960 }),
    facts: factsOf(style),
    item: { kind: 'category', id: category.id, name: category.name, colours },
  });
  showCreators(found, colours);
  showPage();
  front.then(
    ({ categories }) => {
      const others = categories.filter((other) => other.id !== category.id).slice(0, OTHERS);
      $('#categories').append(...others.map(categoryTile));
      $('#also').hidden = !others.length;
    },
    (error) => console.error(error),
  );
  await startCreate({ style, files });
}

function showCreators({ category, counts, creators, more }, colours) {
  const list = $('#creators');
  const button = $('#more');
  let page = 0;
  const add = (some) =>
    list.append(
      ...some.map((creator) =>
        creatorRow({
          creator: { ...creator, colours },
          about: platformName(creator.platform),
        }),
      ),
    );
  add(creators);
  if (counts.profiles) $('#creators-title').append(` (${counts.profiles.toLocaleString('en')})`);
  $('#creators-note').textContent = creators.some((creator) => creator.sample)
    ? SAMPLES
    : creators.length
      ? ''
      : 'No creators are listed in this style yet.';
  list.hidden = !creators.length;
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
