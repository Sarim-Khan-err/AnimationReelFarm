// The page of one category: a preview to try, the pack to take away and the creators who work this way.
// Every word from the catalog goes in as text, never as HTML, because other people wrote some of it.
import * as reel from '../conductor.js';
import { startGuides } from './category-files.js';
import { startPreview } from './category-preview.js';
import { startShots } from './category-shots.js';
import { $, copy, element } from './page.js';

const VOICE = { none: 'No voice', narration: 'Narrated', dialogue: 'Characters talk' };
const PROBLEM = {
  NOT_FOUND: ["This style isn't here", 'The link may be old or incomplete.'],
  OFFLINE: ["This style didn't load", 'Check your connection, then try again.'],
};
const LONGEST = 180; // seconds in one reel

export async function startCategory(id) {
  $('#retry').addEventListener('click', () => location.reload());
  let found;
  try {
    found = await reel.openCategory(id);
  } catch (error) {
    return showProblem(PROBLEM[error.code] ? error.code : 'OFFLINE', error);
  }
  const { category, files, zip, style } = found;
  document.title = `${category.name} · AnimationReelFarm`;
  $('#name').textContent = category.name;
  $('#about').textContent = category.about;
  $('#facts').append(...factsOf(style).map((fact) => element('li', {}, fact)));
  Object.assign($('#everything'), { href: zip.url, download: `${plain(category.name)}.zip` });
  $('#everything').append(` (${size(zip.bytes)})`);
  $('.screen').style.setProperty('--behind', style.look.colours[0].value);
  startShots(files.filter((file) => file.kind === 'screenshot'));
  showColours(style.look.colours);
  showCreators(found);
  startGuides({ files, name: plain(category.name) });
  $('#page').hidden = false;
  document.body.dataset.state = 'open';
  await startCreate(style, files);
}

function showProblem(code, error) {
  console.error(error);
  const [title, text] = PROBLEM[code];
  $('#problem-title').textContent = title;
  $('#problem-text').textContent = text;
  $('#retry').hidden = code === 'NOT_FOUND';
  $('#first').hidden = code !== 'NOT_FOUND';
  $('#problem').hidden = false;
  document.body.dataset.state = 'problem';
}

const plain = (name) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'style';
const size = (bytes) => (bytes < 1e6 ? `${Math.ceil(bytes / 1000)} KB` : `${(bytes / 1e6).toFixed(1)} MB`);
const factsOf = ({ recipe, story }) => [
  `${story.seconds.min} to ${story.seconds.max} seconds`,
  VOICE[recipe.voice],
  ...(recipe.captions ? ['Captions'] : []),
  ...(recipe.music ? ['Music'] : []),
];

// ---------- try it ----------
async function startCreate(style, files) {
  const field = $('#words');
  const look = reel.lookOf(style);
  const { example, seconds: range } = style.story;
  const words = () => field.value.trim() || example;
  field.placeholder = example;
  if (!look) {
    // The files still help someone who makes the video another way.
    $('.create').classList.add('closed');
    $('#create-hint').textContent = "This style can't be made here yet. The pack explains how to make it.";
    const shot = files.find((file) => file.kind === 'screenshot');
    $('#preview').replaceWith(element('img', { id: 'preview', src: shot.url, alt: shot.shows }));
    $('#play').hidden = true;
    return;
  }

  const preview = await startPreview({ look });
  async function refresh() {
    const { board, seconds } = reel.makeBoard(words());
    $('#preview').setAttribute('aria-label', `Preview: ${words().slice(0, 200)}`);
    $('#length').textContent = lengthOf(seconds, range, !field.value.trim());
    await preview.show(board).catch((error) => console.error(error));
  }
  let timer;
  field.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(refresh, 250);
  });
  $('#create').addEventListener('click', async () => {
    location.assign(await reel.editorFor({ script: words(), style }));
  });
  await refresh();
}
function lengthOf(seconds, range, isExample) {
  if (isExample) return 'Playing the example. Type to see your own idea in this style.';
  const about = `About ${Math.round(seconds)} seconds.`;
  if (seconds > LONGEST) return `${about} Videos stop at 3 minutes.`;
  return seconds > range.max ? `${about} This style works best under ${range.max}.` : about;
}

// ---------- what it looks like ----------
function showColours(colours) {
  $('#colours').append(
    ...colours.map(({ role, value }) => {
      const button = element('button', {}, element('span', {}, role), element('b', {}, value));
      button.style.background = value;
      button.style.color = isLight(value) ? '#000' : '#fff';
      button.addEventListener('click', async () => {
        const done = await copy(value);
        $('#copied').textContent = done ? `Copied ${value}.` : `Couldn't copy. The colour is ${value}.`;
        if (!done) return;
        const name = $('b', button);
        name.textContent = 'Copied';
        button.dataset.copied = '';
        setTimeout(() => {
          name.textContent = value;
          delete button.dataset.copied;
        }, 1200);
      });
      return button;
    }),
  );
}
// Black is easier to read than white above this brightness, by the contrast rules for the web.
function isLight(colour) {
  const [r, g, b] = colour.match(/[0-9A-F]{2}/g).map((part) => {
    const c = parseInt(part, 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.179;
}

// ---------- who makes videos like this ----------
function showCreators({ category, counts, creators, more }) {
  const list = $('#creators');
  const button = $('#more');
  let page = 0;
  const add = (some) =>
    list.append(
      ...some.map(({ name, handle, platform, url }) => {
        const about = [element('b', { dir: 'auto' }, name), element('span', {}, `@${handle} · ${platform}`)];
        const safe = /^https:\/\//.test(url);
        return element(
          'li',
          {},
          safe
            ? element('a', { href: url, target: '_blank', rel: 'noopener' }, ...about)
            : element('div', {}, ...about),
        );
      }),
    );
  add(creators);
  if (counts.profiles) $('#creators-title').append(` (${counts.profiles.toLocaleString('en')})`);
  $('#nobody').hidden = creators.length > 0;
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
