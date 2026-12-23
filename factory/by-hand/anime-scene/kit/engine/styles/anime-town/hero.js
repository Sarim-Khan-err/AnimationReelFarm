// Our own person for the film: a young woman in a yellow cardigan and a long green skirt, mostly seen from behind.
// The body, the hair and the bones come from the town (third_party/.../world/characters). Change the look in SHEET and
// she stays the same in every shot. That is the "character sheet" of the film.
import { Human } from '../../third_party/sakuragaoka-station/src/world/characters/human.js';
import { Driver, rotMul } from '../../third_party/sakuragaoka-station/src/world/characters/anim.js';
import * as gear from '../../third_party/sakuragaoka-station/src/world/characters/gear.js';
import { groundAt } from '../../third_party/sakuragaoka-station/src/world/characters/cast.js';

export const SHEET = {
  key: 'hero', sex: 'f', height: 1.62, seed: 77, skin: '#f6dccb',
  face: {
    skin: '#f6dccb', ink: '#3b3144', eyeP: 24, eyeT: -12, eyeW: 20, eyeH: 21, irisDark: '#23424a', irisMid: '#3f7276', irisLight: '#9ccbc0',
    lash: 1, lidTop: -0.5, iris: 0.37, irisH: 0.46, brow: '#3c3444', browW: 1.7, browGap: 3.5, browArch: 2.4, noseT: -32, mouthT: -52, mouthW: 8, smile: 0.15, blush: 0.6, blushLines: true,
  },
  hair: { fringe: { n: 7, span: 62, tip: 2, skew: 8, w: 0.05 }, side: { long: 0.12, w: 0.034 }, back: { len: 0.3, n: 9, span: 124, w: 0.09, spread: 0.24, taper: 0.24 }, hairlineBack: -66 },
  hairTex: { top: '#3f3a56', base: '#353049', tip: '#2f2a41', hi: '#6b6590', hi2: '#a19bc4' },
  outfit: { top: 'cardigan', topColor: '#f0bd4c', band: '#dba538', shirt: '#f7f2e8', vAng: 30, vY: 0.95, bottom: 'skirt', bottomColor: '#3f7770', hem: 0.3, flare: 0.17, legs: '#f2d8c7', shoes: { color: '#7a4a3a', sole: '#53372f' } },
  hands: { L: 'hold', R: 'relax' },
  bag: { w: 0.34, h: 0.3, d: 0.1, color: '#f4efe4', handle: '#c9623f', drop: 0.05, logo: '#c9623f' },
};

export function createHero(ctx, sheet = SHEET) {
  const h = new Human(ctx, { ...sheet, props: [(human) => gear.handBag(human, 'L', sheet.bag)] });
  ctx.add(h.group);
  const d = new Driver(ctx, h, { seed: sheet.seed, hairAmp: 1.25, skirtAmp: 1.5, wind: 1.2 });
  h.group.visible = false;
  const step = 0.56; // metres for one step
  let act = null;
  // act: { at: [x, z], y, facing (degrees, 0 = north), pose: 'stand' | 'walk', speed (m/s), look: [yaw, pitch] in degrees, up is minus,
  //        wind: 1 = as strong as in the town }
  function play(next) { act = next; h.group.visible = Boolean(next); d.lookInit = false; }
  function update(t, dt, inShot) {
    if (!act) return;
    const face = Math.PI + ((act.facing ?? 0) * Math.PI) / 180;
    const [yaw, pitch] = (act.look ?? [0, 0]).map((v) => (v * Math.PI) / 180);
    const gone = act.pose === 'walk' ? (act.speed ?? 1.1) * Math.max(0, inShot) : 0;
    const x = act.at[0] + Math.sin(face) * gone;
    const z = act.at[1] + Math.cos(face) * gone;
    d.place(x, act.y ?? groundAt(ctx, x, z), z, face);
    d.reset();
    const { b, P } = h;
    if (act.pose === 'walk') {
      const p = (gone / step) * Math.PI; // half a turn for every step
      const foot = (offset) => { const q = (((p + offset) / Math.PI) % 2 + 2) % 2; return q < 1 ? { z: step * (0.5 - q), y: 0, tip: 0 } : { z: step * (q - 1.5), y: 0.1 * Math.sin((q - 1) * Math.PI), tip: 0.5 * Math.sin((q - 1) * Math.PI) }; };
      const L = foot(0), R = foot(Math.PI), sway = Math.sin(p);
      b.hips.position.y -= 0.03 * Math.abs(Math.cos(p));
      d.stand({ hx: 0.012 * sway, hry: 0.07 * Math.cos(p), hrz: 0.02 * sway, footL: [P.hipJx, P.ankle + L.y, L.z, L.tip], footR: [-P.hipJx, P.ankle + R.y, R.z, R.tip], toeL: 0.06, toeR: 0.06 });
      rotMul(b.chest, 0.02, -0.08 * Math.cos(p), 0);
      d.arm('R', 0.38 * Math.cos(p), 0.09, 0, 0.22); d.arm('L', -0.12 * Math.cos(p), 0.12, 0, 0.1, [0, 0, 0]); // the bag side swings less
    } else {
      const s = Math.sin(t * 0.42);
      d.stand({ hx: 0.016 * s, hrz: 0.02 * s, footL: [0.08, P.ankle, 0.02], footR: [-0.085, P.ankle, -0.04], toeL: 0.16, toeR: 0.12 });
      rotMul(b.spine, -0.02 + 0.03 * Math.max(0, -pitch), 0, 0);
      d.arm('R', 0.04, 0.1, 0, 0.16); d.arm('L', 0.03, 0.13, 0, 0.1, [0, 0, 0]);
    }
    d.breathe(t);
    d.lookYP(yaw, pitch, dt, { speed: 1.6 });
    d.wind(t, dt, { boost: act.wind ?? 1 });
    d.blink(t);
  }
  return { play, update, group: h.group, human: h };
}
