// Screens 2 and 3. The box makes the reel, then the reel plays above it and can be changed, saved and shared.
import * as reel from '../conductor.js';
import { LOOKS } from './box.js';
import { $, PAGES, announceProgress, copy, element, face, screen, show, still, wait } from './page.js';
import { makePlayer } from './player.js';
import { startSaving } from './saving.js';
import { startScenes } from './scenes.js';
import { wordsFor } from './words.js';

const READY = 'Your reel is ready.';
const MUTED = 'Click or tap for sound.';
const A_WHILE = 60_000; // milliseconds before the page says that the voice is slow

export function startResult({ box, voice, video }) {
  const pen = $('#reel').getContext('2d');
  let job = new AbortController(); // everything that belongs to the reel being made. Leaving the reel cancels it
  let board;
  let look;
  let clips; // the voice, one for each line. With someone's own audio they are there from the start
  let film; // the AI video, when there is one
  let reading = false; // true while the voice is being made
  let starting; // the mix that should start playback, unless someone jumps to a line or pauses first
  let link = '';
  let fresh = true; // true when the picture must be drawn again even though the reel is paused

  const player = makePlayer({
    onSound() {
      if ($('#say').textContent === MUTED) say(READY);
    },
  });
  const scenes = startScenes({ onJump: (t) => play(t), onPicture: changePicture });
  const saving = startSaving({
    what: () => ({ board, look: film ? 'film' : look, clips, film, endLine: $('#endline').checked }),
    waiting: () => reading,
    say,
    onStart: pause,
    onEnd: startPlaying,
  });

  // Shows a line of status. Screen readers hear it too, except for the small steps of a percentage.
  function say(text, { aloud = true } = {}) {
    $('#say').textContent = text;
    if (aloud) $('#heard').textContent = text;
  }
  function progress(words, k) {
    const percent = Math.round(k * 100);
    say(`${words} ${percent}%`, { aloud: false });
    announceProgress(words, k);
  }

  // ---------- making ----------
  function begin() {
    stop();
    job = new AbortController();
    player.open();
    return job.signal;
  }
  function stop() {
    job.abort();
    starting = null;
    saving.cancel();
    player.close();
    film?.close();
    film = clips = undefined;
    reading = false;
  }
  async function make() {
    const signal = begin();
    if (!(await voice.opened) || signal.aborted) return; // the note under the menu says what is wrong with the file
    ({ board, look, clips } = box);
    if (!PAGES && box.filming) return makeFilm(signal);
    show('making');
    let note;
    const ready = reel.prepare(board, [look]).catch((error) => {
      console.error(error);
      look = 'paper'; // needs no download, so there is always a reel
      note = wordsFor(error, 'LOOK_FAILED');
    });
    for (const line of ['Reading your script', 'Choosing the pictures', 'Drawing your reel']) {
      say(line);
      await Promise.all([wait(still.matches ? 100 : 520), ready]);
      if (signal.aborted) return;
    }
    // Save is already available while open() mixes the music.
    reading = !PAGES && Boolean(voice.chosen && !clips);
    await open(note);
    if (!PAGES && reading && !signal.aborted) await read(signal);
  }
  // Voice first, because the clips must be as long as the words. Then the price, the person's yes, and the clips.
  async function makeFilm(signal) {
    let note;
    try {
      video.check(board);
      show('making');
      say('Reading your script');
      try {
        note = await speak(signal);
      } catch (error) {
        if (signal.aborted) return;
        note = wordsFor(error, 'VOICE_FAILED');
      }
      film = await video.shoot({ board, say, signal });
    } catch (error) {
      if (signal.aborted) return;
      console.error('AI video stopped:', error.code ?? error.name); // never the whole error, it could hold the key
      box.open();
      return video.explain(error);
    }
    if (signal.aborted) return film?.close();
    if (!film) return box.open();
    await open(note);
  }
  async function open(note) {
    show('done');
    document.body.classList.toggle('film', Boolean(film));
    scrollTo(0, 0);
    choose(look);
    changed();
    scenes.fill({ board, pictures: !film });
    saving.label();
    if (reading && !note) progress('Getting the voice ready,', 0);
    else say(note ?? READY);
    const guest = document.body.classList.contains('guest');
    $('#transcript').textContent = guest ? board.scenes.map((scene) => scene.line).join(' ') : '';
    $(guest ? '#own' : '#save').focus({ preventScroll: true });
    if (guest && still.matches) {
      $('#pause').setAttribute('aria-label', 'Play the reel');
      return sound();
    }
    await startPlaying();
  }

  // ---------- the voice ----------
  // Replaces the storyboard with one that follows the voice. Answers a note for the person when there is no voice.
  async function speak(signal) {
    const { chosen } = voice;
    if (!chosen || clips) return undefined;
    if (!reel.canRead({ text: box.script, voice: chosen })) return wordsFor({ code: 'NOT_ENGLISH' });
    const began = performance.now();
    const onProgress = (k) => {
      if (signal.aborted || saving.busy) return;
      const slow = performance.now() - began > A_WHILE;
      progress(slow ? wordsFor({ code: 'VOICE_SLOW' }) : 'Getting the voice ready,', k);
    };
    const made = await reel.addVoice(board, chosen, { signal, onProgress });
    signal.throwIfAborted();
    ({ board, clips } = made);
    return undefined;
  }
  // The reel already plays with music. When the voice is ready it starts again with the voice in it.
  async function read(signal) {
    let note;
    try {
      note = await speak(signal);
    } catch (error) {
      if (signal.aborted) return;
      console.error(error);
      note = wordsFor(error, 'VOICE_FAILED');
    }
    if (signal.aborted) return;
    reading = false;
    saving.label();
    if (saving.busy) return; // the new sound joins when the save is done
    if (note) return say(note);
    if (!clips) return;
    say(READY);
    scenes.fill({ board, pictures: true });
    await startPlaying();
  }

  // ---------- playing ----------
  const sound = () => player.load(reel.soundtrack(board, film ? 'film' : look, clips)).catch(console.error);
  async function startPlaying() {
    const mix = (starting = sound());
    $('#pause').setAttribute('aria-label', 'Pause the reel');
    await mix;
    if (starting === mix) play(0);
  }
  function play(at) {
    if (screen() !== 'done' || saving.busy) return;
    starting = null;
    player.play(at);
    $('#pause').setAttribute('aria-label', 'Pause the reel');
  }
  function pause() {
    starting = null;
    player.pause();
    $('#pause').setAttribute('aria-label', 'Play the reel');
  }
  $('#pause').addEventListener('click', () => {
    if (saving.busy) return;
    if (player.playing || starting) pause();
    else play();
  });
  let drawing = false;
  async function draw() {
    requestAnimationFrame(draw);
    if (document.hidden || screen() !== 'done' || saving.busy || drawing || !(player.playing || fresh)) return;
    if (player.time() >= board.duration) player.play(0);
    const t = Math.min(player.time(), board.duration - 0.02);
    const options = { endLine: $('#endline').checked };
    fresh = false;
    drawing = true;
    try {
      if (film) await reel.drawFilm(pen, board, film, t, options);
      else reel.drawFrame(pen, board, look, t, options);
    } catch (error) {
      console.error(error);
    }
    drawing = false;
    scenes.mark(reel.sceneAt(board, t));
  }
  requestAnimationFrame(draw);

  // ---------- changing ----------
  const swap = new Map(
    LOOKS.map(({ id, name }) => {
      const button = element('button', { onclick: () => change(id) }, name);
      $('#swap').append(button);
      return [id, button];
    }),
  );
  function choose(id) {
    look = id;
    if (!film) box.pick(id);
    for (const [name, button] of swap) button.setAttribute('aria-pressed', String(name === id));
  }
  async function change(id) {
    const { signal } = job;
    try {
      await reel.prepare(board, [id]);
    } catch (error) {
      console.error(error);
      return say(wordsFor(error, 'LOOK_FAILED'));
    }
    if (signal.aborted || saving.busy) return;
    choose(id);
    changed();
    await sound();
  }
  async function changePicture(scene, slot, name) {
    await reel.setPicture(board, scene, slot, name);
    scenes.fill({ board, pictures: true, focus: [scene, slot] });
    changed();
    await sound();
  }
  $('#endline').addEventListener('change', () => changed());

  // A finished file and the link belong to the reel as it was, so both are made again.
  function changed() {
    fresh = true;
    saving.forget();
    if (!film) reel.makeLink({ script: box.script, look, board }).then((hash) => (link = hash));
  }
  const offerLink = () => face($('#link'), 'Copy a link to this reel', 'link');
  offerLink();
  $('#link').addEventListener('click', async () => {
    const worked = await copy(location.href.split('#')[0] + link);
    if (worked) face($('#link'), 'Link copied', 'check');
    else face($('#link'), 'This browser did not allow copying');
    setTimeout(offerLink, 3000);
  });

  // ---------- leaving ----------
  function leave() {
    stop();
    box.board = board; // keeps the swapped pictures
    document.body.classList.remove('guest', 'film');
    box.open();
  }
  face($('#again'), 'Change the words', 'pencil');
  $('#again').addEventListener('click', leave);
  $('#own').addEventListener('click', () => {
    history.replaceState(null, '', location.pathname + location.search);
    leave();
  });
  $('#stop').addEventListener('click', () => {
    stop();
    box.open();
    video.explain({ code: 'FILM_STOPPED' });
  });

  return {
    make,
    // Plays the reel that is inside a link. Answers false when the link is damaged.
    // It plays with music only, because a voice is downloaded only after someone asks for it.
    async openLink(hash) {
      const shared = await reel.openLink(hash);
      if (!shared) return false;
      begin();
      box.setScript(shared.script);
      ({ board, look } = shared);
      box.board = board;
      if (!LOOKS.some(({ id }) => id === look)) look = LOOKS[0].id;
      show('making');
      say('Drawing your reel');
      await reel.prepare(board, [look]).catch((error) => {
        console.error(error);
        look = 'paper';
      });
      document.body.classList.add('guest');
      await open(player.silent ? MUTED : undefined);
      return true;
    },
  };
}
