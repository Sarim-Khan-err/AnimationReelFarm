// AI video by ImagineArt: the dialog, the price, the person's yes, and waiting for the clips.
// The key stays in its field. It is handed over when clips are made and is never stored or shown.
import * as reel from '../conductor.js';
import { $, openDialog } from './page.js';
import { wordsFor } from './words.js';

const LONGEST = 60; // seconds, so that a long script cannot run up a big bill
const money = ({ credits, dollars }) => `${credits} credits ($${dollars.toFixed(2)})`;

export function startAiVideo({ board, onUse }) {
  const dialog = $('#studio');
  const style = $('#filmstyle');
  const key = $('#key');
  const retry = $('#retryfilm');
  const cost = (text) => ($('#cost').textContent = text);
  const tooLong = (seconds) => `AI video works up to ${LONGEST} seconds. Your script is about ${Math.round(seconds)}.`;
  style.append(...reel.FILM_STYLES.map((name) => new Option(name)));

  let asked = 0;
  async function showPrice() {
    retry.hidden = true;
    const mine = ++asked;
    const { duration } = board();
    $('#usefilm').disabled = duration > LONGEST;
    if (duration > LONGEST) return cost(tooLong(duration));
    cost('Checking the price');
    try {
      const shots = reel.shotsOf(board(), style.value);
      const { credits, dollars } = await reel.filmPrice(shots);
      if (mine !== asked) return;
      cost(
        `This reel costs about ${credits} credits, or $${dollars.toFixed(2)}, for ${shots.length} clips. You see the final price before anything is spent.`,
      );
    } catch {
      if (mine === asked) cost('The price did not load. Check it on imagine.art before you continue.');
    }
  }
  function open(message, canRetry = false) {
    ++asked;
    retry.hidden = !canRetry;
    openDialog(dialog);
    return message ? cost(message) : showPrice();
  }
  style.addEventListener('change', showPrice);
  $('#film').addEventListener('click', () => open());
  function use(e) {
    if (!key.value.trim()) return key.focus();
    onUse();
    dialog.close();
    (document.body.classList.contains('guided') ? $('#next') : $('#make')).focus();
    if (e.currentTarget === retry) $('#make').click();
  }
  $('#usefilm').addEventListener('click', use);
  retry.addEventListener('click', use);

  // Asks for a yes in our own dialog. Escape and No mean no.
  function mayWeSpend(price) {
    const question = $('#spend');
    $('#spendtext').textContent = `ImagineArt will use ${money(price)} from your account. Make the video?`;
    return new Promise((answer) => {
      question.returnValue = '';
      question.addEventListener('close', () => answer(question.returnValue === 'yes'), { once: true });
      question.showModal();
    });
  }

  function check({ duration }) {
    if (duration > LONGEST) throw Object.assign(new Error('too long'), { say: tooLong(duration) });
  }
  const warn = (e) => e.preventDefault(); // the browser asks before it closes the tab
  // Answers the film when the clips are ready, or null when the person said no.
  async function shoot({ board: made, say, signal }) {
    check(made); // again, because a voice can be slower than the first guess
    const shots = reel.shotsOf(made, style.value);
    say('Checking the price');
    const price = await reel.filmPrice(shots, signal).catch(() => {
      throw Object.assign(new Error('Missing price'), {
        say: 'The price did not load. Check your connection and try again.',
      });
    });
    signal.throwIfAborted();
    if (price.credits > 0 && !(await mayWeSpend(price))) return null;
    signal.throwIfAborted();
    say('ImagineArt is making your clips. This can take a few minutes.');
    addEventListener('beforeunload', warn);
    $('#stop').hidden = false;
    try {
      return await reel.makeFilm(shots, {
        key: key.value.trim(),
        signal,
        onProgress: (k) => say(`Clips ready: ${Math.round(k * shots.length)} of ${shots.length}`),
      });
    } finally {
      removeEventListener('beforeunload', warn);
      $('#stop').hidden = true;
    }
  }

  return {
    check,
    shoot,
    // Opens the dialog again and says what went wrong.
    explain: (error) => open(error.say ?? wordsFor(error, 'FILM_FAILED'), !error.say),
  };
}
