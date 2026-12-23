// The page of one creator: who they are, their videos on the platform, and Create video in their style.
import * as reel from '../conductor.js';
import { profileFrame } from './embeds.js';
import { $, element, icon } from './page.js';
import { startRail } from './rail.js';
import { showPage, showProblem, startShell } from './shell.js';
import { showStyle, startCreate } from './style-page.js';
import { startWindows } from './window.js';
import { chip, creatorCard, isSafe, platformName, short, videoCard } from './tiles.js';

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
  const { profile, categories, videos, style } = found;
  const { name, handle, platform, url, about, frame } = profile;
  const [main] = categories;
  const best = Math.max(0, ...videos.map((video) => video.likes ?? 0));
  const item = { kind: 'creator', id, name, colours: style.look.colours.map((colour) => colour.value) };
  showStyle({
    ...found,
    name,
    about: about ?? '',
    gist: best ? [element('b', {}, `${short(best)} likes`), ' on the best video'] : [],
    item,
  });
  $('#profile').append(profileFrame({ platform, handle, name, frame }));
  showHandle({ url, text: handle === name ? platformName(platform) : `@${handle}` });
  const some = videos.map((video) => ({ video, by: { id, platform, handle, name, category: main } })).filter(isSafe);
  $('#videos').append(...some.map(videoCard));
  $('#videos').closest('section').hidden = !some.length;
  $('#in').append(...categories.map(chip));
  $('#placed').hidden = false;
  startCreate({ style, item });
  startWindows(front);
  showPage();
  startRail($('#videos'));
  front.then(
    ({ creators }) => {
      const others = creators.filter((other) => other.id !== id && other.category.id === main.id);
      $('#creators').append(...others.slice(0, OTHERS).map(({ category, ...creator }) => creatorCard(creator)));
      $('#also').hidden = !others.length;
    },
    (error) => console.error(error),
  );
}

function showHandle({ url, text }) {
  $('#handle').hidden = false;
  if (!/^https:\/\//.test(url)) return $('#handle').append(text);
  const link = element('a', { href: url, target: '_blank', rel: 'noopener' }, text, icon('out'));
  link.append(element('span', { className: 'offscreen' }, '(opens a new tab)'));
  $('#handle').append(link);
}
