// Starts the page. Each part of it is a file in src/ui/, and all of them work through conductor.js.
import { startAiVideo } from './ui/ai-video.js';
import { startGuide } from './ui/guide.js';
import { startMusic } from './ui/music.js';
import { LOOKS, startBox } from './ui/box.js';
import { startDraft } from './ui/draft.js';
import { allowCores, watchForTouch } from './ui/cores.js';
import { PAGES, show } from './ui/page.js';
import { startResult } from './ui/result.js';
import { startShell } from './ui/shell.js';
import { startSource } from './ui/source.js';
import { startVoice } from './ui/voice.js';
import { startWriter } from './ui/writer.js';

watchForTouch();
const front = startShell();
front.catch((error) => console.error(error)); // the board works without the directory
const isLink = () => location.hash.startsWith('#r=');
const isStart = () => location.hash.startsWith('#m='); // from Create video in the directory
if (isLink()) show('making'); // so that the empty box does not flash before a shared reel

const box = startBox({
  onMake: () => {
    music.stop();
    if (box.look || box.filming) return result.make();
    if (document.body.classList.contains('guided')) guide.choose('style');
    source.ask();
  },
  onChange: () => voice.explain(),
  audio: () => voice.chosen?.audio,
});
const voice = startVoice({ script: () => box.script, onChange: box.refresh });
const video = PAGES ? null : startAiVideo({ board: () => box.board, onUse: box.useFilm });
const music = startMusic({ look: () => (box.filming ? 'film' : (box.look ?? LOOKS[0].id)) });
const result = startResult({ box, voice, video, music });
const source = startSource({ box, front });
const guide = startGuide({ box, music, voice, source });
const writer = startWriter({ box, voice, music }); // before anything waits, because it empties the address bar after OpenRouter

// Somebody wrote the words on the homepage. The address is cleared, so that loading the page again doesn't undo later
// changes.
async function openStart() {
  const start = await box.startFrom(location.hash);
  history.replaceState(null, '', location.pathname + location.search);
  if (!start) return;
  music.restore(start.mood);
  if (document.body.dataset.state !== 'write') show('write');
}
async function openLink() {
  if (isStart()) return openStart();
  if (isLink() && (await result.openLink(location.hash))) return;
  if (document.body.dataset.state === 'making') show('write');
}
const FONTS = ['90px "Patrick Hand"', '800 90px Gabarito', '60px Silkscreen']; // the reels draw with these
await Promise.allSettled(FONTS.map((font) => document.fonts.load(font)));
box.begin();
const started = isStart(); // loading the page once more would lose the script
const cameEmpty = !started && !isLink() && !writer.cameBack;
await openLink();
startDraft({ box, music, resume: cameEmpty });
await source.begin();
addEventListener('hashchange', openLink); // a link pasted into a page that is already open
window.ready = true;
// Not while developing: the helper would stay behind and answer for other projects on the same address.
// And not after OpenRouter, because it can load the page once more, and the key would be gone.
if (import.meta.env.PROD && !isLink() && !started && !writer.cameBack) allowCores();
