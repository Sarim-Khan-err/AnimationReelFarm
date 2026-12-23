// A door lock, cut open. Drawn ten times bigger than it is: 1 unit = 10 cm. The key comes from +z, the cut is at x = 0.
import * as THREE from 'three';
import { mix, smooth, clamp, kick } from '/studio/film.js';
import { MATERIALS as X, dress, setCut, surface } from '/studio/materials.js';
import { studio, flat } from '/studio/sets.js';
import { box, rod, spring, pipe, label } from '/studio/props.js';

const LONG = 0.5, R = 0.088, N = 5, STEP = 0.082, FIRST = 0.16; // cylinder: length and radius. Pins: number, distance, place of the first
const PIN = 0.0175, FLOOR = -0.022, REST = FLOOR + 0.012;       // radius of a pin, bottom of the key slot, where a pin hangs without a key
const CUTS = [0.03, 0.05, 0.022, 0.042, 0.034];                 // height of the key under every pin
const pinZ = (i) => FIRST - i * STEP;
const lower = CUTS.map((c) => R - (FLOOR + c));                 // a lower pin is as long as the way from the key to the edge of the cylinder

// The top edge of the key, z measured from its shoulder (0) to its tip (-LONG + 0.05)
const TIP = -0.42;
function edge(z) {
  const top = 0.062;
  if (z < TIP) return -1;
  let y = top;
  CUTS.forEach((c, i) => { const d = Math.abs(z - (pinZ(i) - LONG / 2)); y = Math.min(y, c + Math.max(0, d - 0.011) * 1.15); });
  return Math.min(y, (z - TIP) * 0.9 + 0.006);
}

export default async function scenes() {
  const brass = X.brass({ inside: '#c98f33', insideRough: 0.42, order: 2 }), body = X.steel({ colour: '#aab0b7', inside: '#7f868d', insideRough: 0.5, order: 1 });
  // The body: a block with a hole for the cylinder and five shafts above it
  const shell = new THREE.Group(), holes = [];
  const block = box(0.27, 0.47, LONG, 0.03);
  block.position.y = 0.095;
  const bore = rod(R + 0.0015, LONG + 0.1, 0.0001);
  bore.rotation.x = Math.PI / 2;
  holes.push(bore);
  for (let i = 0; i < N; i++) { const s = rod(PIN + 0.002, 0.2, 0.0001); s.position.set(0, R + 0.0005 + 0.1, pinZ(i)); holes.push(s); }
  shell.add(block, ...holes);
  dress(shell, body, { holes });

  // The cylinder that turns, with the key slot and the lower half of the shafts
  const plug = new THREE.Group(), solid = new THREE.Group(), core = rod(R, LONG, 0.004), gaps = [];
  core.rotation.x = Math.PI / 2;
  const slot = box(0.024, 0.09, LONG + 0.05, 0.002);
  slot.position.set(0, FLOOR + 0.045 - 0.004, 0);
  gaps.push(slot);
  for (let i = 0; i < N; i++) { const top = FLOOR + 0.086 - 0.0005, h = R + 0.02 - top, s = rod(PIN + 0.002, h, 0.0001); s.position.set(0, top + h / 2, pinZ(i)); gaps.push(s); }
  const lip = pipe(R + 0.028, R - 0.002, 0.02, 0.004);
  lip.rotation.x = Math.PI / 2; lip.position.z = LONG / 2 + 0.01;
  solid.add(core, ...gaps);
  dress(solid, brass, { holes: gaps });
  plug.add(solid, dress(lip, brass));

  // The key
  const key = new THREE.Group();
  {
    const s = new THREE.Shape(), n = 150;
    s.moveTo(0.05, FLOOR + 0.002);
    s.lineTo(TIP, FLOOR + 0.002);
    for (let i = 0; i <= n; i++) { const z = mix(TIP, 0.05, i / n); s.lineTo(z, FLOOR + Math.max(0.003, edge(z))); }
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.017, bevelEnabled: true, bevelThickness: 0.0015, bevelSize: 0.0012, bevelSegments: 2 }).translate(0, 0, -0.0085).rotateY(-Math.PI / 2);
    const steel = X.steel({ colour: '#e6e9ec', rough: 0.34, cuttable: false, emissive: '#8f979e', glow: 0.35 });
    key.add(dress(new THREE.Mesh(g), steel));
    const head = new THREE.Shape();
    head.absarc(0.17, 0.012, 0.105, 0, Math.PI * 2);
    const eye = new THREE.Path();
    eye.absarc(0.215, 0.012, 0.03, 0, Math.PI * 2);
    head.holes.push(eye);
    key.add(dress(new THREE.Mesh(new THREE.ExtrudeGeometry(head, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 5, curveSegments: 48 }).translate(0, 0, -0.01).rotateY(-Math.PI / 2)), steel));
  }

  // Pins and springs stay whole when the lock is cut
  const copper = X.copper({ colour: '#e07a35', cuttable: false }), silver = X.steel({ colour: '#dfe5ea', cuttable: false }), lows = new THREE.Group(), highs = new THREE.Group(), low = [], high = [], coil = [];
  const TALL = 0.055, ROOF = R + 0.2;
  for (let i = 0; i < N; i++) {
    const p = dress(rod(PIN, lower[i], 0.006), copper), q = dress(rod(PIN, TALL, 0.004), silver), c = spring({ radius: 0.0125, wire: 0.0024, turns: 7, length: 0.08, material: silver });
    lows.add(p); highs.add(q, c);
    low.push(p); high.push(q); coil.push(c);
  }
  plug.add(lows, key);
  const lock = new THREE.Group();
  lock.add(shell, highs); // the cylinder stays apart, because the first shot shows it alone in the door

  // slide: 0 = key outside, 1 = key all the way in. turn in radians. shiver: a small shake
  function state({ slide = 0, turn = 0, shiver = 0 }) {
    const out = (1 - slide) * 0.62;
    key.visible = slide > 0.001;
    key.position.set(0, 0, LONG / 2 + out);
    plug.rotation.z = -turn;
    for (let i = 0; i < N; i++) {
      const z = pinZ(i), h = edge(z - LONG / 2 - out), foot = Math.max(REST, h > 0 ? FLOOR + h : REST) + shiver * 0.003 * Math.sin(i * 2 + shiver * 40), top = foot + lower[i];
      low[i].position.set(0, foot + lower[i] / 2, z);
      const seat = turn > 0.02 ? R + 0.001 : top + 0.0005;
      high[i].position.set(0, seat + TALL / 2, z);
      const free = ROOF - seat - TALL;
      coil[i].length = free;
      coil[i].position.set(0, seat + TALL + free / 2, z);
    }
  }
  // The line where the cylinder ends: every gap has to sit on it.
  const line = dress(box(0.004, 0.0035, LONG * 0.98, 0.001), surface({ colour: '#6dff9a', emissive: '#39ff7a', glow: 3, cuttable: false }), { cast: false });
  line.position.set(0.024, R + 0.0005, 0);

  const dark = studio({ wall: '#16130f', shine: 0.25 });
  dark.position.y = -0.9;
  const room = studio({ wall: '#d9d4ca' });
  room.position.y = -2;
  const door = dress(box(2.6, 4, 0.12, 0.02), flat('#2f6f73', 0.5, { coat: 0.3, bump: { size: 0.05, depth: 0.0008, stretch: [1, 0.1, 1] } }));
  door.position.set(-0.35, 0.1, LONG / 2 - 0.075);
  const plate = dress(pipe(0.2, R + 0.03, 0.03, 0.008), X.brass({ cuttable: false }));
  plate.rotation.x = Math.PI / 2; plate.position.z = LONG / 2;

  const orbit = (a, up, far, to = [0, 0.09, 0]) => ({ from: [to[0] + Math.cos(a) * far, to[1] + up, to[2] + Math.sin(a) * far], to });
  return {
    door: {
      show: [room, door, plate, plug], look: 'showroom',
      frame({ t, u, at }) {
        state({ slide: smooth(0.1, 0.9, u) * 0.999 + 0.001 });
        return { from: [mix(0.75, 0.42, u), mix(0.42, 0.24, u), mix(1.7, 1.15, u)], to: [mix(0.06, 0, u), 0, mix(0.4, 0.3, u)], fov: 34, size: 0.9, blur: 0.012 };
      },
    },
    pins: {
      show: [dark, lock, plug],
      enter() { setCut([1, 0, 0], 0); },
      frame({ t, u, at }) {
        const k = t - at('springs');
        state({ shiver: Math.max(0, 1 - Math.abs(k - 0.25) * 3) });
        return { ...orbit(mix(0.55, 0.16, smooth(0, 1, u)), mix(0.32, 0.16, u), mix(1.45, 1.12, smooth(0, 1, u)), [0, 0.08, 0]), fov: 34, size: 0.5, blur: 0.006,
          over: (x, { project, stage }) => { label(x, project, [0.02, 0.24, pinZ(1)], 'Spring', { dx: -120, dy: -330, show: smooth(0, 0.3, k), stage }); label(x, project, [0.02, 0.02, pinZ(3)], 'Pin', { dx: 110, dy: 520, show: smooth(0, 0.3, t - at('pins')), stage }); } };
      },
    },
    blocked: {
      show: [dark, lock, plug],
      enter() { setCut([1, 0, 0], 0); },
      frame({ t, u, at }) {
        const j = t - at('cannot'), tug = j > 0 ? 0.05 * Math.abs(Math.sin(j * 13)) * (j < 0.75) : 0;
        state({ turn: Math.min(0.0199, tug) });
        silver.emissive.set('#ff2a10'); silver.emissiveIntensity = 0.9 * smooth(0, 0.15, j);
        return { ...orbit(mix(0.3, 0.5, u), 0.16, mix(0.86, 0.74, u), [0, 0.03, mix(0.08, 0.02, u)]), fov: 34, size: 0.4, blur: 0.005, shake: 0.0025 * (j > 0 && j < 0.75) };
      },
    },
    key: {
      show: [dark, lock, plug, line],
      enter() { setCut([1, 0, 0], 0); silver.emissiveIntensity = 0; },
      frame({ t, u, at }) {
        const done = smooth(0, 0.25, t - at('right'));
        state({ slide: mix(0.25, 1, smooth(0.05, at('exactly'), t)) });
        line.visible = done > 0;
        line.scale.z = Math.max(0.001, done);
        return { ...orbit(mix(0.35, 0.1, u), mix(0.2, 0.12, u), mix(1.25, 0.95, smooth(0, 1, u)), [0, 0.03, mix(0.12, 0, smooth(0, 1, u))]), fov: 34, size: 0.5, blur: 0.005 };
      },
    },
    turn: {
      show: [dark, lock, plug, line],
      enter() { setCut([1, 0, 0], 0); line.visible = true; line.scale.z = 1; },
      frame({ t, d, u, at }) {
        const go = smooth(at('turns') - 0.15, at('turns') + 0.55, t);
        state({ slide: 1, turn: (go * Math.PI) / 2 });
        line.visible = go < 0.02;
        return { ...orbit(mix(0.25, 0.85, smooth(0.2, 1, u)), mix(0.14, 0.34, u), mix(0.95, 1.45, smooth(0.2, 1, u)), [0, 0.03, mix(0, 0.12, u)]), fov: 34, size: 0.6, blur: 0.006 };
      },
    },
  };
}
