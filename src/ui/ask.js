// What the board asks: what the video is about, and where to make it. The style already says how its videos are made, so
// the voice, the pictures, the music and whoever writes the script all follow from that.
import * as reel from '../conductor.js';
import { $, PAGES, element } from './page.js';

const PLACES = PAGES
  ? [
      ['api', 'Online', 'Nothing to install.'],
      ['local', 'My computer', 'Free, after one download.'],
      ['hybrid', 'Both', 'Your computer does what it can, and online tools do the rest.'],
    ]
  : [
      ['hybrid', 'With online tools', 'Your computer does what it can, and online tools do the rest.'],
      ['local', 'Only this computer', 'Free, and your words never leave it.'],
    ];
const BOTH = `“${PLACES.find(([mode]) => mode === 'hybrid')[1]}”`;
const LACKS = {
  write: `Your computer alone can’t write a script yet. Type the whole script yourself, or choose ${BOTH}.`,
  clip: `This style needs a video tool that works online. Choose ${BOTH}.`,
  picture: `This style needs a picture tool that works online. Choose ${BOTH}.`,
};
const PAID = {
  imagineart: 'It uses credits from your ImagineArt account, and you see the price first.',
  deepseek: 'The script takes less than one cent from your DeepSeek balance.',
};
const DOES = { write: 'write the script', clip: 'make every scene', draw: 'make every scene' };

const list = (parts) => (parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}` : parts.join());

export function startAsk({ box, voice, music, writer }) {
  const field = $('#script');
  const need = $('#need');
  let recipe;
  let coming = Promise.resolve(); // the style of the one that was chosen
  let mode = PLACES[0][0];

  const work = () =>
    reel.planOf({
      recipe: { ...recipe, voice: voice.chosen ? recipe.voice : 'none' },
      words: box.script || (mode === 'local' ? 'A whole script.' : 'an idea'), // before anybody has written anything
      asIs: box.asIs || voice.chosen?.kind === 'own', // somebody already said the words
      mode,
      edition: PAGES && mode === 'api' ? 'web' : 'desktop',
      signedIn: writer.signedIn,
      missing: writer.missing,
    });
  const here = () => !PAGES || mode === 'api';

  function says({ steps, lacks }) {
    if (lacks) return LACKS[lacks] ?? 'We can’t make this style here yet. Its files are on its page.';
    const names = steps.map(({ name }) => name);
    const parts = names.map((name) => DOES[name]);
    if (names.includes('speak'))
      parts[names.indexOf('speak')] = names.includes('write') ? 'read it aloud' : 'read your words aloud';
    parts[names.indexOf('sound')] = recipe.captions ? 'add music and captions' : 'add music';
    const paid = steps.map(({ engine }) => PAID[engine]).filter(Boolean);
    const size = voice.download;
    return [
      `We ${list([...new Set(parts.filter(Boolean))])}.`,
      ...(paid.length ? paid : ['Free.']),
      ...(size && here() ? [`The voice is downloaded once, ${size} MB.`] : []),
    ].join(' ');
  }
  function refresh() {
    if (!recipe) return;
    const plan = work();
    $('#plan').textContent = says(plan);
    $('#plan').classList.toggle('bad', Boolean(plan.lacks));
    $('#where-note').textContent = PLACES.find(([id]) => id === mode)[2];
    $('#make').textContent = here() ? 'Create video' : 'Set it up on my computer';
    if (field.value.trim()) need.hidden = true;
  }

  $('#where').append(
    ...PLACES.map(([id, name]) => {
      const button = element('input', { type: 'radio', name: 'where', value: id, checked: id === mode });
      button.addEventListener('change', () => {
        mode = id;
        refresh();
      });
      return element('label', {}, button, element('span', {}, name));
    }),
  );
  field.addEventListener('input', refresh);
  document.addEventListener('voiceopened', refresh);
  // The menu says what is wrong with a file, so it has to be in sight.
  document.addEventListener('voiceerror', () => {
    $('#options').open = true;
    $('#voice').focus();
  });

  return {
    refresh,
    // somebody chose a category or a creator. style is a promise
    follow(style) {
      const mine = (coming = style.then(async (found) => {
        if (mine !== coming) return; // another one was chosen meanwhile
        recipe = found.recipe;
        await voice.suit(recipe);
        if (!recipe.music) music.restore('none');
        $('#captions').checked = recipe.captions;
        refresh();
      }));
    },
    // Answers the steps, or null after it has said what is missing.
    async plan() {
      await coming;
      if (!box.script) {
        need.textContent = 'Write what your video is about first.';
        need.hidden = false;
        field.focus();
        return null;
      }
      const plan = work();
      refresh();
      if (!plan.lacks)
        return { ...plan, here: here(), engineOf: (name) => plan.steps.find((s) => s.name === name)?.engine };
      $('#where input:checked').focus();
      return null;
    },
  };
}
