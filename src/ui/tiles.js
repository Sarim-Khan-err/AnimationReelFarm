// The small pieces that stand for a category, a creator or a video in a list. Names go in as text, never as HTML,
// because other people wrote some of them.
import { profileFrame, videoFrame } from './embeds.js';
import { element, icon } from './page.js';

const PLATFORMS = { youtube: 'YouTube', tiktok: 'TikTok', instagram: 'Instagram' };
export const platformName = (platform) => PLATFORMS[platform] ?? platform;
export const addressOf = ({ kind, id }) => `./${kind}.html?id=${id}`;
export const boardOf = ({ kind, id }) => `./editor.html?${kind}=${id}`; // with this one already chosen
export const short = (number) =>
  new Intl.NumberFormat('en', { notation: 'compact', maximumSignificantDigits: 3 }).format(number);
export const MANY = 1000; // fewer likes say nothing about a creator
export const count = (number, thing) => `${number.toLocaleString('en')} ${thing}${number === 1 ? '' : 's'}`;
const day = (date) =>
  new Intl.DateTimeFormat('en', { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' }).format(
    new Date(`${date}T00:00:00Z`),
  );

// The picture of a category. The small one is for places of up to 56 pixels.
export function thumb({ art = [] }, size = 'small') {
  const made = element('span', { className: 'thumb' });
  if (art[0])
    made.append(
      element('img', { src: art[0][size === 'small' ? 'small' : 'url'], alt: '', loading: 'lazy', decoding: 'async' }),
    );
  return made;
}
export function cover(category) {
  const { id, name, about, profiles } = category;
  const words = element('span', { className: 'words' }, element('b', {}, name));
  if (profiles !== undefined) words.append(element('small', {}, count(profiles, 'creator')));
  const link = element(
    'a',
    { className: 'cover', href: addressOf({ kind: 'category', id }) },
    thumb(category, 'large'),
    words,
  );
  if (about) link.append(element('span', { className: 'about' }, about));
  return element('li', {}, link);
}

// What a card opens: its link => { creator, video }. A press on the card opens a window of ours, see window.js. The link
// itself leads to our page about the creator, for a new tab and for everybody without the window.
export const behind = new WeakMap();

// What stands under a frame: a name and a fact. The link covers the frame too, so nobody lands on the platform by accident.
function under({ href, title, fact }) {
  const words = element(
    'span',
    { className: 'who' },
    element('b', { dir: 'auto' }, title),
    ...(fact ? [element('small', {}, fact)] : []),
  );
  const link = element('a', { className: 'under', href }, words, icon('next'));
  return link;
}
// The profile of a creator, with the way to our page about them.
export function creatorCard(creator) {
  const { id, name, likes, category } = creator;
  const fact = [category?.name, likes >= MANY && `${short(likes)} likes on one video`].filter(Boolean).join(' · ');
  const way = under({ href: addressOf({ kind: 'creator', id }), title: name, fact });
  behind.set(way, { creator });
  return element('li', { className: 'card' }, profileFrame(creator), way);
}
export function videoCard({ video, by }) {
  const { title, likes, posted } = video;
  const fact = [likes >= MANY && `${short(likes)} likes`, posted && day(posted)].filter(Boolean).join(' · ');
  const way = under({ href: addressOf({ kind: 'creator', id: by.id }), title, fact });
  behind.set(way, { creator: by, video });
  return element('li', { className: 'card' }, videoFrame({ video, by }), way);
}
export const isSafe = ({ video }) => /^https:\/\//.test(video.url) && video.framed !== false;

export function chip({ id, name }) {
  return element('li', {}, element('a', { className: 'chip', href: addressOf({ kind: 'category', id }) }, name));
}
// Buttons that choose one of a few. choose(value) runs at once for the one to start with. Answers a function that picks.
export function sieve(list, options, choose, start) {
  const buttons = options.map(({ value, name }) =>
    element('button', { className: 'chip', onclick: () => pick(value) }, name),
  );
  function pick(value) {
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(options[i].value === value)));
    choose(value);
  }
  list.append(...buttons);
  list.hidden = options.length < 3; // "All" and one more choose nothing
  pick((options.find(({ value }) => value === start) ?? options[0]).value);
  return pick;
}

export function saveFace(button, isSaved) {
  button.setAttribute('aria-pressed', String(isSaved));
  button.replaceChildren(icon('bookmark'), isSaved ? 'Saved' : 'Save');
}
