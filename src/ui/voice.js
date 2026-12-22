// The voice menu, the note under it, the person's own audio and the "Get more voices" dialog.
import * as reel from '../conductor.js';
import { $, PAGES, copy, element, openDialog } from './page.js';
import { wordsFor } from './words.js';

const COMMAND = 'node local/server.mjs';
const DEMO = location.protocol === 'file:'; // the one-file demo from vite.demo.config.js

const OWN = 'own';
const short = (name) => (name.length > 34 ? `${name.slice(0, 20)}…${name.slice(-12)}` : name);

export function startVoice({ script, onChange }) {
  const menu = $('#voice');
  const note = $('#voicenote');
  const dialog = $('#voices');
  const picker = $('#ownfile');
  const choices = new Map();
  let able = { fast: false, megabytes: 0 };
  let used = ''; // the choice in use. The menu goes back to it when no file is chosen
  let touched = false;
  let turn = 0;
  let opened = true; // a promise while a file is being opened. It answers whether that worked

  const chosen = () => choices.get(used);
  function use(id) {
    used = menu.value = id;
    turn++;
    opened = true;
    onChange(); // the reel follows the length of someone's own audio, so it is timed again. This also calls explain()
  }
  function explain() {
    const voice = chosen();
    $('#otherfile').hidden = voice?.kind !== OWN;
    if (opened !== true) note.textContent = 'Opening your file';
    else if (voice?.kind === OWN) note.replaceChildren('Your reel uses ', element('bdi', {}, voice.name), '.');
    else if (voice && !reel.canRead({ text: script(), voice })) note.textContent = wordsFor({ code: 'NOT_ENGLISH' });
    else if (voice?.kind === 'builtin')
      note.textContent = `Free. Downloads ${able.megabytes} MB the first time${able.fast ? '' : ', and is slow on this device'}.`;
    else note.textContent = DEMO ? 'The voice works in the full app. This demo file has music only.' : '';
  }
  async function fill() {
    if (PAGES || DEMO) return explain();
    const [list, can] = await Promise.all([reel.voices(), reel.canSpeak()]);
    able = can;
    for (const voice of list) {
      const id = `${voice.kind}/${voice.id}`;
      choices.set(id, voice);
      menu.add(new Option(voice.name, id), $(`option[value=${OWN}]`, menu)); // someone's own audio stays the last choice
    }
    const phone = matchMedia('(pointer: coarse)').matches;
    if (able.fast && !phone && !navigator.connection?.saveData && !touched) used = menu.value = `builtin/${list[0].id}`;
    explain();
  }
  menu.addEventListener('change', () => {
    touched = true;
    if (menu.value !== OWN) return use(menu.value);
    menu.value = used; // until a file is open, the choice from before stays
    choose();
  });

  // ---------- the person's own audio ----------
  function choose() {
    try {
      picker.showPicker();
    } catch {
      openDialog(dialog); // a browser that opens files only after pressing a button gets that button
    }
  }
  function open(file) {
    if (!file) return;
    touched = true;
    dialog.close();
    const mine = ++turn;
    opened = reel.openOwnAudio(file).then(
      (audio) => {
        if (mine !== turn) return true;
        choices.set(OWN, { kind: OWN, audio, name: short(file.name) });
        use(OWN);
        return true;
      },
      (error) => {
        if (mine !== turn) return true;
        console.error(error);
        opened = true;
        explain();
        note.textContent = wordsFor(error, 'AUDIO_UNREADABLE');
        return false;
      },
    );
    explain();
  }
  picker.addEventListener('change', () => {
    open(picker.files[0]);
    picker.value = ''; // so that the same file can be chosen again
  });
  for (const button of ['#otherfile', '#choosefile']) $(button).addEventListener('click', () => picker.click());
  dialog.addEventListener('dragover', (e) => e.preventDefault());
  dialog.addEventListener('drop', (e) => {
    e.preventDefault();
    open(e.dataTransfer.files[0]);
  });
  const filled = fill();

  // ---------- more voices ----------
  $('#morevoices').addEventListener('click', () => openDialog(dialog));
  if (!PAGES) {
    $('#copycommand').addEventListener('click', async (e) => {
      if (await copy(COMMAND)) e.target.textContent = 'Copied';
    });
    dialog.addEventListener('close', () => ($('#copycommand').textContent = 'Copy the command'));
  }

  return {
    explain,
    // Puts back the choice from before a trip to another page, once the menu is full.
    restore: (id) =>
      filled.then(() => {
        if (touched || (id && !choices.has(id))) return;
        used = menu.value = id;
        explain();
      }),
    get chosen() {
      return chosen();
    },
    // Wait for this before using `chosen`. False when a file that was just chosen cannot be used.
    get opened() {
      return opened;
    },
  };
}
