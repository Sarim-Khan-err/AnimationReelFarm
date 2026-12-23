// "Help me write one": copy a request into any AI chat and paste the answer, or let an AI write it with one click.
import * as reel from '../conductor.js';
import { $, PAGES, copy, openDialog } from './page.js';
import { pack, unpack } from './trip.js';
import { wordsFor } from './words.js';

const IN_BROWSER = 'This uses the AI built into your browser. It is free and private.';
const FIRST_TIME = 'Your browser will download its AI first. This happens once.';

export function startWriter({ box, voice, music }) {
  const dialog = $('#writer');
  const topic = $('#topic');
  const answer = $('#answer');
  const key = $('#writerkey');
  let account; // { service, key }. The key lives here and nowhere else, so it is gone with the tab
  let builtIn = 'unavailable'; // the AI inside this browser
  let failed = false; // after one click did not work, the way by hand is there too
  let job; // the script that is being written. Closing the dialog stops it
  let choosing; // the pictures for the last script

  // What the page says about the one who writes. Empty when nobody does.
  function whoWrites() {
    if (account?.service === 'deepseek')
      return 'DeepSeek writes your script and picks pictures for less than one cent from your balance.';
    if (account) return 'OpenRouter writes your script and picks pictures with your free account.';
    return { available: IN_BROWSER, downloadable: `${IN_BROWSER} ${FIRST_TIME}` }[builtIn] ?? '';
  }
  // Shows the ways that work now. The white button is the next thing to do.
  function show() {
    if (PAGES) {
      $('#use').classList.toggle('quiet', !answer.value.trim());
      $('#copy').classList.toggle('quiet', Boolean(answer.value.trim()));
      return;
    }
    const who = whoWrites();
    const oneClick = who !== '';
    $('#byhand').hidden = $('#copy').hidden = oneClick && !failed;
    $('#writeit').hidden = $('#whowrites').hidden = !oneClick;
    $('#writeit').disabled = answer.readOnly = Boolean(job);
    $('#disconnect').hidden = !account;
    $('#whowrites').textContent = who;
    $('#account').hidden = Boolean(account && !failed) || location.protocol === 'file:'; // nobody can come back to a file
    const asksForKey = $('#account').open && !$('#deepseekkey').hidden;
    const next = answer.value.trim() ? 'use' : asksForKey ? 'usekey' : $('#copy').hidden ? 'writeit' : 'copy';
    for (const id of ['copy', 'writeit', 'use', 'usekey']) $(`#${id}`).classList.toggle('quiet', id !== next);
  }
  function say(text) {
    $('#keysay').textContent = '';
    $('#writersay').textContent = text;
  }
  // The page says it in its own words. What the service answered is never shown or logged, it could hold the key.
  function explain(error) {
    const refused = ['WRITER_KEY', 'NO_BALANCE'].includes(error.code);
    const typed = account?.service === 'deepseek';
    failed = true;
    if (refused) account = null;
    if (!account) $('#account').open = true;
    say(wordsFor(error, 'AI_BUSY'));
    const again = refused && typed;
    if (again) {
      $('#deepseekkey').hidden = false;
      $('#keysay').textContent = $('#writersay').textContent; // beside the field for the key
      $('#writersay').textContent = '';
    }
    show();
    (again ? key : $('#copy')).focus();
  }

  // ---------- by hand ----------
  const refresh = () => ($('#req').textContent = reel.requestText({ topic: topic.value }));
  topic.addEventListener('input', refresh);
  refresh();
  answer.addEventListener('input', show);
  $('#account')?.addEventListener('toggle', show);
  $('#write').addEventListener('click', () => openDialog(dialog));
  $('#copy').addEventListener('click', async (e) => {
    e.target.textContent = (await copy($('#req').textContent))
      ? 'Copied. Now paste it into a chat'
      : 'Select the text above and copy it';
  });
  dialog.addEventListener('close', () => {
    job?.abort();
    if (key) key.value = '';
    $('#copy').textContent = 'Copy request';
  });
  $('#use').addEventListener('click', () => {
    const script = reel.cleanAnswer(answer.value);
    if (!script) return answer.focus(); // an empty answer never wipes the words in the box
    answer.value = '';
    show();
    dialog.close();
    box.setScript(script);
  });

  if (PAGES) return { cameBack: false };

  // ---------- with one click ----------
  $('#writeit').addEventListener('click', async () => {
    const mine = (job = new AbortController());
    const { signal } = mine;
    const { service } = account ?? { service: 'browser' };
    const write = 'Writing your script';
    const onProgress = (k) =>
      !signal.aborted && say(k < 1 ? `Getting the browser's AI ready, ${Math.round(k * 100)}%` : write);
    say(write);
    show();
    let error;
    try {
      const secret = await account?.key; // right after OpenRouter it can still be on its way
      const script = await reel.writeScript({ topic: topic.value, service, key: secret, onProgress, signal });
      signal.throwIfAborted();
      answer.value = script;
      if (account) choosePictures({ script, service, key: secret });
    } catch (cause) {
      error = cause;
    }
    if (job === mine) job = null;
    if (signal.aborted) say('');
    else if (error) return explain(error);
    else {
      failed = false;
      say('');
    }
    show();
    if (!signal.aborted) $('#use').focus();
  });
  // Nobody waits for this. Without an answer, the pictures that the page found by itself stay.
  function choosePictures(work) {
    choosing?.abort();
    choosing = new AbortController();
    reel.betterPictures({ ...work, signal: choosing.signal }).then(box.usePictures, () => {});
  }
  reel.browserAi().then((state) => {
    builtIn = state;
    show();
  });

  // ---------- accounts ----------
  $('#disconnect').addEventListener('click', () => {
    job?.abort();
    choosing?.abort();
    useAccount(null);
    topic.focus();
  });
  function useAccount(next) {
    account = next;
    failed = false;
    $('#account').open = false;
    $('#deepseekkey').hidden = true;
    say('');
    show();
  }
  $('#deepseek').addEventListener('click', () => {
    $('#deepseekkey').hidden = false;
    show();
    key.focus();
  });
  $('#usekey').addEventListener('click', () => {
    const secret = key.value.trim();
    if (!secret) return key.focus();
    key.value = '';
    useAccount({ service: 'deepseek', key: secret });
    $('#writeit').focus();
  });
  key.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault(); // or the same press would also hit the button that gets the focus next
    $('#usekey').click();
  });
  $('#openrouter').addEventListener('click', async () => {
    try {
      const address = await reel.connect({ back: location.origin + location.pathname });
      const { board, look, from } = box;
      const [script, chosen] = [$('#script').value, $('#voice').value];
      pack({ script, board, look, from, voice: chosen, mood: music.mood, topic: topic.value });
      location.assign(address);
    } catch (error) {
      explain(error);
    }
  });

  // Back from OpenRouter, with or without a yes. The words come first, then the key.
  async function comeBack({ work, url }) {
    const board = reel.readDraft(work.board);
    if (board && typeof work.script === 'string') {
      box.board = board; // first, so that swapped pictures stay
      if (work.look) box.pick(work.look, work.from);
      box.setScript(work.script);
      voice.restore(work.voice);
      music.restore(work.mood);
      topic.value = work.topic ?? '';
      refresh();
      openDialog(dialog);
    }
    const coming = reel.finishConnect({ url });
    const pending = { service: 'openrouter', key: coming };
    const hasCode = new URL(url).searchParams.has('code');
    if (board && hasCode) useAccount(pending);
    try {
      const secret = await coming;
      if (secret && account === pending) account.key = secret;
    } catch (error) {
      if (!board || (account !== pending && hasCode)) return;
      account = null;
      explain(error);
    }
  }
  const trip = unpack();
  if (trip) comeBack(trip);
  // The Back button can bring the page back as it was. Then nothing has to wait for us any more.
  addEventListener('pageshow', (e) => e.persisted && unpack() && reel.finishConnect({ url: location.href }));

  return { cameBack: Boolean(trip) };
}
