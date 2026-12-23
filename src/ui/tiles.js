// The small pieces that stand for a category or a creator in a list. Names go in as text, never as HTML, because other
// people wrote some of them.
import { element, icon } from './page.js';

const PLATFORMS = { youtube: 'YouTube', tiktok: 'TikTok', instagram: 'Instagram' };
export const platformName = (platform) => PLATFORMS[platform] ?? platform;
export const addressOf = ({ kind, id }) => `./${kind}.html?id=${id}`;
export const short = (number) =>
  new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(number);
export const change = (growth) => `${growth < 0 ? '\u2212' : '+'}${Math.round(Math.abs(growth) * 100)}%`;
export const SAMPLES = 'These creators are samples. Real ones will take their place.';

const bright = (colour) => {
  const [r, g, b] = colour.match(/[0-9A-F]{2}/g).map((part) => parseInt(part, 16));
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
};
// The colour behind a category: its background, or its accent when the background is nearly black or white.
export const tintOf = ([background, , accent]) =>
  accent && (bright(background) < 0.16 || bright(background) > 0.94) ? accent : background;

export function categoryTile({ id, name, about, profiles, seconds, colours, shots }, i = 0) {
  const fan = element(
    'span',
    { className: 'fan' },
    ...shots.map((src) => element('img', { src, alt: '', width: 540, height: 960, loading: 'lazy' })),
  );
  const fact = profiles ? `${profiles.toLocaleString('en')} creators` : `${seconds.min} to ${seconds.max} seconds`;
  const words = element(
    'span',
    { className: 'words' },
    element('b', {}, name),
    element('span', {}, about),
    element('small', {}, fact),
  );
  const link = element('a', { className: 'tile', href: addressOf({ kind: 'category', id }) }, words, fan);
  link.style.setProperty('--tint', tintOf(colours));
  link.style.setProperty('--i', i);
  return element('li', {}, link);
}

// A round picture with initials, in the colours of the creator's main category.
export function face({ id, name, colours }) {
  const initials = name
    .split(/\s+/)
    .filter((word) => /^[\p{L}\p{N}]/u.test(word))
    .slice(0, 2)
    .map((word) => [...word][0].toUpperCase())
    .join('');
  const made = element('span', { className: 'face' }, initials);
  made.setAttribute('aria-hidden', 'true');
  const turn = [...id].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) % 360, 0);
  made.style.setProperty('--turn', `${turn}deg`);
  made.style.setProperty('--tint', tintOf(colours));
  return made;
}

// about: the words under the name. rank: a number in front, when the order means something.
export function creatorRow({ creator, about, rank }) {
  const { id, name, growth } = creator;
  const up = element('span', { className: 'up' });
  if (growth !== undefined) {
    up.append(change(growth), element('span', { className: 'offscreen' }, ' views this week'));
    up.classList.toggle('down', growth < 0);
  }
  const row = element(
    'a',
    { className: 'creator', href: addressOf({ kind: 'creator', id }) },
    ...(rank ? [element('span', { className: 'rank' }, String(rank))] : []),
    face(creator),
    element('span', { className: 'who' }, element('b', { dir: 'auto' }, name), element('small', {}, about)),
    ...(growth === undefined ? [] : [up]),
  );
  return element('li', {}, row);
}

export function chip({ kind, id, name, colours }) {
  const dot = kind === 'creator' ? face({ id, name, colours }) : element('i', { className: 'dot' });
  dot.style.setProperty('--tint', tintOf(colours));
  return element('li', {}, element('a', { className: 'chip', href: addressOf({ kind, id }) }, dot, name));
}

export function saveFace(button, isSaved) {
  button.setAttribute('aria-pressed', String(isSaved));
  button.replaceChildren(icon('bookmark'), isSaved ? 'Saved' : 'Save');
}
