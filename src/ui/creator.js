// The page of one creator: who they are, which categories they fall into, and Create video in their style.
import * as reel from '../conductor.js';
import { $, element } from './page.js';
import { showPage, showProblem, startShell } from './shell.js';
import { factsOf, showStyle, startCreate } from './style-page.js';
import { addressOf, change, creatorRow, face, platformName, short } from './tiles.js';

const OTHERS = 6;

export async function startCreator(id) {
  const front = startShell({ id: id ?? 'none' });
  let found;
  try {
    found = await reel.openCreator(id);
  } catch (error) {
    front.catch(() => {}); // it fails for the same reason
    return showProblem(error);
  }
  const { profile, categories, links, files, style } = found;
  const { name, handle, platform, url, followers, growth, sample } = profile;
  const colours = style.look.colours.map((colour) => colour.value);
  showStyle({
    ...found,
    name,
    about: `@${handle}`,
    picture: face({ id, name, colours }),
    facts: [
      ['Platform', platformName(platform)],
      ...(followers === undefined ? [] : [['Followers', short(followers)]]),
      ...(growth === undefined ? [] : [['Views this week', change(growth)]]),
      ...factsOf(style).slice(0, 2),
    ],
    item: { kind: 'creator', id, name, colours },
  });
  if (sample) {
    $('#name').after(element('p', { className: 'tag' }, 'Sample creator'));
  } else {
    const videos = links.map((link, i) => [`Video ${i + 1}`, link]);
    const outside = [[`Open on ${platformName(platform)}`, url], ...videos].filter(([, link]) =>
      /^https:\/\//.test(link),
    );
    $('.lead').append(
      ...outside.map(([text, href]) =>
        element('a', { className: 'out', href, target: '_blank', rel: 'noopener' }, text),
      ),
    );
  }
  $('#create-hint').textContent = `Your words, in the style of ${categories[0].name}. It's free.`;
  showPlaces(categories);
  showPage();
  front.then(
    ({ creators }) => {
      const others = creators.filter((other) => other.id !== id && other.category.id === categories[0].id);
      $('#creators').append(
        ...others.slice(0, OTHERS).map((creator) => creatorRow({ creator, about: platformName(creator.platform) })),
      );
      $('#also').hidden = !others.length;
    },
    (error) => console.error(error),
  );
  await startCreate({ style, files });
}

// How much of their work sits in each category.
function showPlaces(categories) {
  $('#in').append(
    ...categories.map(({ id, name, share }) => {
      const bar = element('i');
      bar.style.setProperty('--share', share);
      const percent = `${Math.round(share * 100)}%`;
      return element(
        'li',
        {},
        element(
          'a',
          { href: addressOf({ kind: 'category', id }) },
          element('span', {}, name),
          element('b', {}, percent),
          bar,
        ),
      );
    }),
  );
  $('#placed').hidden = false;
}
