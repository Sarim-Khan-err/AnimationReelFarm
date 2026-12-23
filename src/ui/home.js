// The homepage: a box to start a video, the creators whose new videos people like most, the top categories and videos.
import { startComposer } from './composer.js';
import { $ } from './page.js';
import { startRail } from './rail.js';
import { showPage, showProblem, startShell } from './shell.js';
import { startWindows } from './window.js';
import { count, cover, creatorCard, isSafe, videoCard } from './tiles.js';

const RISING = 9;
const TOP = 6;
const VIDEOS = 8;

export async function startHome() {
  let front;
  try {
    front = await startShell();
  } catch (error) {
    return showProblem(error);
  }
  const { counts, categories, creators, videos } = front;
  $('#how-many').textContent =
    `${count(counts.profiles, 'creator')} in ${count(counts.categories, 'style')}. Pick one and copy how it looks.`;
  $('#rising').append(...creators.slice(0, RISING).map(creatorCard));
  $('#categories').append(...categories.slice(0, TOP).map(cover));
  const some = videos.filter(isSafe).slice(0, VIDEOS);
  $('#videos').append(...some.map(videoCard));
  $('#videos').closest('section').hidden = !some.length;
  showPage();
  startRail($('#rising'));
  startComposer({ categories, creators });
  startWindows(Promise.resolve(front));
}
