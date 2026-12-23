// Profiles and videos as the platform itself shows them, in its own official player: the real picture, name, followers
// and posts of a creator, always up to date. We keep no copies of them.
import { element, icon } from './page.js';

const PLAYERS = {
  instagram: {
    home: 'https://www.instagram.com',
    profile: ({ handle }) => `/${encodeURIComponent(handle)}/embed/`,
    video(url) {
      const code = /^https:\/\/www\.instagram\.com\/(?:[\w.]+\/)?(?:p|reel|tv)\/([\w-]+)/.exec(url)?.[1];
      return code && `/p/${code}/embed/`;
    },
  },
};

// A frame loads when it is about to come into sight. A long list would load dozens of them at once otherwise.
const waiting = new WeakMap(); // the empty box => the function that fills it
const wait = (box, fill) => (waiting.set(box, fill), nearby.observe(box));
const nearby = new IntersectionObserver(
  (seen) => {
    for (const { target, isIntersecting } of seen) {
      if (!isIntersecting) continue;
      nearby.unobserve(target);
      waiting.get(target)();
    }
  },
  { rootMargin: '240px' },
);

function viewOf({ box, platform, path, title }) {
  const view = element('iframe', { title, src: PLAYERS[platform].home + path, referrerPolicy: 'no-referrer' });
  // The board can run apart from other sites, so that the voice gets several processor cores. A frame shows there only
  // when it comes without anybody's cookies.
  if (crossOriginIsolated) view.credentialless = true;
  view.scrolling = 'no'; // the box has the size of the whole frame, and a bar would take a part of its width
  view.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture';
  view.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox');
  view.addEventListener('load', () => (box.dataset.live = ''), { once: true });
  return view;
}
function frame({ platform, path, title, kind }) {
  const box = element('div', { className: `embed ${kind}` });
  if (!path) return box;
  wait(box, () => {
    const view = viewOf({ box, platform, path, title });
    if (kind === 'profile') view.tabIndex = -1;
    // The veil lies over the frame and gives the platform's white parts the colour of the theme. See app.css.
    box.append(element('div', { className: 'view' }, view, element('div', { className: 'veil' })));
  });
  return box;
}

// The profile picture alone, for a line in a list: the same frame, with only the round picture in sight. The sign of a
// person stands there until it comes, and stays when it doesn't. A picture of ours never stands for a creator.
const PAUSE = 250; // milliseconds. A list that changes with every letter would load a frame for each of them
export function face({ platform, handle, name, frame }) {
  const box = element('span', { className: 'face' }, icon('person'));
  const path = PLAYERS[platform]?.profile({ handle });
  if (frame?.lines !== undefined) box.dataset.lines = frame.lines;
  if (!path) return box;
  wait(box, () =>
    setTimeout(() => {
      if (!box.isConnected) return;
      const view = viewOf({ box, platform, path, title: `Picture of ${name}` });
      view.tabIndex = -1;
      view.ariaHidden = 'true'; // the name stands beside it
      box.append(view);
    }, PAUSE),
  );
  return box;
}
export const profileUrl = ({ platform, handle }) => `${PLAYERS[platform].home}/${encodeURIComponent(handle)}/`;
// It only shows who they are. A press belongs to the card around it, and the way to the platform is a button of ours.
export function profileFrame(creator) {
  const box = frame({
    platform: creator.platform,
    path: PLAYERS[creator.platform]?.profile(creator),
    title: `Profile of ${creator.name}`,
    kind: 'profile',
  });
  const { lines, posts } = creator.frame ?? {};
  if (lines !== undefined) box.dataset.lines = lines;
  if (posts !== undefined) {
    box.style.setProperty('--row', Math.floor(posts / 3)); // of the first empty place, and its column
    box.style.setProperty('--column', posts % 3);
  }
  return box;
}
export const videoFrame = ({ video, by }) =>
  frame({
    platform: by.platform,
    path: PLAYERS[by.platform]?.video(video.url),
    title: `${video.title}, a video by ${by.name}`,
    kind: 'video',
  });
