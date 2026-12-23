// Puts the shots, the voice, the captions and the sounds of one video together.
import { ExplainerStage } from '/core/runtime/stage.js';
import { Easing, clamp, smoothstep } from '/core/runtime/motion.js';
import { captions, groups, loadFont } from './captions.js';
import { mix } from './draw.js';
import { loadProps } from './props.js';
import { view } from './sets.js';

// timing.json, plus when('dog'), when('dog', 'yawn') and when('dog', 'end'): the time of a line or of a word in it
export async function loadVoice(file = 'timing.json') {
  const voice = await (await fetch(file)).json();
  voice.when = (id, word) => {
    const at = voice.lines.findIndex((l) => l.id === id), line = voice.lines[at];
    if (!line) throw new Error(`There is no line "${id}" in the script`);
    if (!word) return line.start;
    if (word === 'end') return line.end;
    const plain = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, ''), found = voice.words.find((w) => w.line === at && plain(w.text) === plain(word));
    if (!found) throw new Error(`There is no word "${word}" in the line "${id}"`);
    return found.start;
  };
  await Promise.all([loadFont(), loadProps()]);
  return voice;
}

// A camera that moves from one framing to the next. keys: [{ t, x, y, zoom, for }]
export function camera(keys, t) {
  let now = keys[0];
  for (const key of keys.slice(1)) if (t >= key.t) {
    const k = (key.cut ? 1 : Easing.easeInOutCubic(clamp((t - key.t) / (key.for ?? 0.5), 0, 1)));
    now = { x: mix(now.x, key.x ?? now.x, k), y: mix(now.y, key.y ?? now.y, k), zoom: mix(now.zoom, key.zoom ?? now.zoom, k) };
  }
  return now;
}

// shots: [{ at, set, cam: [keys], draw(c, t) }]. sounds: [{ t, sfx, gain }]. look: the captions.
export function show({ title, voice, shots, sounds = [], look = {}, music = 'bento_warm', frame }) {
  const list = look.none ? [] : groups(voice.words, look.most ?? 4);
  const stage = new ExplainerStage({ id: 'cartoon', title, aspect: '9:16', duration: voice.duration, fps: 30, events: sounds.sort((a, b) => a.t - b.t), bgm: music });
  stage.start((t) => {
    const c = stage.ctx, at = shots.findLastIndex((s) => t >= s.at), shot = shots[Math.max(0, at)], end = shots[at + 1]?.at ?? voice.duration;
    c.save();
    if (shot.set) {
      // A very slow push keeps a still shot alive: 3% in 4 seconds
      const cam = camera(shot.cam ?? [{ x: 540, y: 960, zoom: 1 }], t), push = 1 + 0.0075 * (t - shot.at);
      view(c, shot.set, { ...cam, zoom: cam.zoom * push }, (ctx) => shot.draw(ctx, t, { from: shot.at, end }));
    } else shot.draw(c, t, { from: shot.at, end });
    c.restore();
    frame?.(c, t);
    captions(stage, list, t, { ...look, ...shot.look });
  });
  return stage;
}

export const pop = (t, at, long = 0.35) => (t < at ? 0 : Easing.easeOutBack(clamp((t - at) / long, 0, 1), 1.7));
export const slide = (t, at, long = 0.4) => smoothstep(0, 1, clamp((t - at) / long, 0, 1));
