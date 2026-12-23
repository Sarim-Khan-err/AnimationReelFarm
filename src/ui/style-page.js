// What the page of a category and the page of a creator share: a preview to try, the details at the side, the pictures and
// the files to take away.
import * as reel from '../conductor.js';
import { $, copy, element } from './page.js';
import { countSaved } from './shell.js';
import { startGuides } from './style-files.js';
import { startPreview } from './style-preview.js';
import { startShots } from './style-shots.js';
import { saveFace, tintOf } from './tiles.js';

const VOICE = { none: 'None', narration: 'One narrator', dialogue: 'Characters talk' };
const LONGEST = 180; // seconds in one reel

export const plain = (name) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'style';
const size = (bytes) => (bytes < 1e6 ? `${Math.ceil(bytes / 1000)} KB` : `${(bytes / 1e6).toFixed(1)} MB`);

export const factsOf = ({ recipe, story, look }) => [
  ['Length', `${story.seconds.min} to ${story.seconds.max} seconds`],
  ['Voice', VOICE[recipe.voice]],
  ['Captions', recipe.captions ? 'Yes' : 'No'],
  ['Music', recipe.music ? 'Yes' : 'No'],
  ['Font', look.font.family],
];

// facts: [[name, value]]   item: what Save keeps, { kind, id, name, colours }
export function showStyle({ name, about, picture, facts, item, style, files, zip }) {
  document.title = `${name} · CreativeFarmPedia`;
  $('#name').textContent = name;
  $('#about').textContent = about;
  $('#picture').append(picture);
  $('#info').append(
    ...facts.map(([term, value]) => element('div', {}, element('dt', {}, term), element('dd', {}, value))),
  );
  Object.assign($('#everything'), { href: zip.url, download: `${plain(name)}.zip` });
  $('#everything').append(` (${size(zip.bytes)})`);
  const shots = files.filter((file) => file.kind === 'screenshot');
  document.body.style.setProperty('--tint', tintOf(style.look.colours.map((colour) => colour.value)));
  if (shots[0]) $('#poster').src = shots[0].url;
  startShots(shots);
  showColours(style.look.colours);
  startGuides({ files, name: plain(name) });

  saveFace($('#save'), reel.isSaved(item));
  $('#save').addEventListener('click', () => {
    const now = reel.toggle(item);
    saveFace($('#save'), now);
    countSaved();
    $('#heard').textContent = now ? 'Saved' : 'Removed from Saved';
  });
  reel.opened(item);
}

// ---------- try it ----------
export async function startCreate({ style, files }) {
  const field = $('#words');
  const look = reel.lookOf(style);
  const { example, seconds: range } = style.story;
  const words = () => field.value.trim() || example;
  field.placeholder = example;
  if (!look) {
    // The files still help someone who makes the video another way.
    $('.stage').classList.add('closed');
    $('#create').hidden = true;
    $('#create-hint').textContent = "This style can't be made here yet. The files explain how to make it.";
    $('#poster').alt = files.find((file) => file.kind === 'screenshot')?.shows ?? '';
    $('#preview').hidden = true;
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

// ---------- the colours ----------
function showColours(colours) {
  const line = $('#copied');
  const usual = line.textContent;
  let timer;
  $('#colours').append(
    ...colours.map(({ role, value }) => {
      const name = `${role[0].toUpperCase()}${role.slice(1)} ${value}`;
      const button = element('button', { title: name });
      button.setAttribute('aria-label', `Copy ${name}`);
      button.style.background = value;
      button.addEventListener('click', async () => {
        line.textContent = (await copy(value)) ? `Copied ${value}.` : `Couldn't copy. The colour is ${value}.`;
        clearTimeout(timer);
        timer = setTimeout(() => (line.textContent = usual), 4000);
      });
      return button;
    }),
  );
}
