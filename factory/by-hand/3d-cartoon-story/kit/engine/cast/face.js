// A face is a picture on the front of the head: easy to change, sharp from close by, and every feeling is a row of
// numbers. A film never draws a face by hand; it says which feeling starts at which second.
import * as THREE from 'three';
import { steps } from './look.js';

const S = 1024;
const DEG = S / 160; // the picture covers 160 degrees of the head, in both directions

// open: height of the eyes. big: size. lid: how far the upper lid hangs (0..1). tilt: + sad lids, - angry lids.
// low: the cheek pushes the eye up (1 is a laughing eye). brow: height, browTilt: + worried, - angry, odd: one brow up.
// curve: the corners of the mouth, wide: its width, gap: how far it is open, o: how round it is.
const REST = { open: 1, big: 1, lid: 0.06, tilt: 0, low: 0, x: 0, y: 0, brow: 0, browTilt: 0, odd: 0, curve: 0.25, wide: 1, gap: 0, o: 0, side: 0, cheeks: 0.5, tear: 0, sweat: 0 };
export const FEELINGS = {
  calm: {},
  happy: { low: 0.62, curve: 1, wide: 1.25, gap: 0.35, brow: 0.35, cheeks: 1 },
  smile: { low: 0.22, curve: 0.8, wide: 1.1, brow: 0.2, cheeks: 0.9 },
  proud: { lid: 0.36, low: 0.2, curve: 0.75, side: 0.35, wide: 0.95, brow: 0.3, odd: 0.3 },
  idea: { open: 1.12, big: 1.06, lid: 0, brow: 0.8, curve: 0.9, wide: 1.05, gap: 0.45, cheeks: 0.8 },
  shocked: { open: 1.3, big: 1.12, lid: 0, brow: 1.1, browTilt: 0.2, curve: 0, wide: 0.6, gap: 0.9, o: 1 },
  confused: { open: 0.98, lid: 0.12, brow: 0.35, odd: 0.75, browTilt: 0.15, curve: -0.25, side: 0.45, wide: 0.75 },
  blank: { open: 0.95, big: 0.94, lid: 0.0, curve: 0, wide: 0.55, brow: 0.15 },
  tired: { lid: 0.5, tilt: 0.1, curve: -0.1, wide: 0.7, brow: -0.1, browTilt: 0.1 },
  sad: { lid: 0.24, tilt: 0.32, brow: 0.3, browTilt: 0.75, curve: -0.75, wide: 0.8, y: -0.25 },
  worried: { open: 1.08, lid: 0.04, tilt: 0.15, brow: 0.5, browTilt: 0.65, curve: -0.45, wide: 0.7, sweat: 0.6 },
  angry: { lid: 0.3, tilt: -0.42, brow: -0.25, browTilt: -0.8, curve: -0.6, wide: 0.9 },
};
const full = (name) => ({ ...REST, ...FEELINGS[name] });

// The face at one moment. list: [[seconds, 'calm'], [seconds, 'shocked', { x: 0.5 }], ...]. A change takes 4 pictures and goes a
// little too far first, which reads as alive. blinks: the seconds of every blink (2 pictures down, 1 shut, 3 up).
export function feel(t, list, { blinks = [], soft = 0.13 } = {}) {
  const now = Math.max(0, list.findLastIndex(([from]) => t >= from));
  const [from, name, more] = list[now];
  const b = { ...full(name), ...more };
  if (now > 0) {
    const [, was, before] = list[now - 1], a = { ...full(was), ...before }, k = Math.min(1, (t - from) / soft);
    const e = k < 1 ? 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2 : 1;
    for (const key of Object.keys(b)) b[key] = a[key] + (b[key] - a[key]) * e;
  }
  for (const at of blinks) { const p = (t - at) * 30; if (p >= 0 && p < 6) b.shut = p < 1 ? 0.5 : p < 3 ? 1 : p < 4 ? 0.7 : 0.3; }
  return b;
}

const STYLES = {
  // Eyes and mouth are light, on a dark glossy head.
  glow: { eye: '#fff6df', brow: null, mouth: '#fff6df', inside: '#2a0f1c', tongue: '#e8697d', cheek: '#ff6dbd', lightUp: 1 },
  // Dark oval eyes with two lights in them, pink cheeks, thin brows.
  dots: { eye: '#1c1a2b', shine: '#ffffff', brow: '#2a1d1a', mouth: '#5a2330', inside: '#7a2436', tongue: '#ef8a8f', cheek: '#ff7d7d', lightUp: 0 },
  // White eyes with a coloured ring, as in a cartoon for the cinema.
  big: { eye: '#ffffff', ring: '#6a4128', pupil: '#17110f', shine: '#ffffff', brow: '#2f1f1a', mouth: '#5a2330', inside: '#6a1f30', tongue: '#ea7f86', cheek: '#ff8d7a', lightUp: 0 },
};

export function makeFace(geometry, style = 'glow', { skin = 0x222244, colours = {}, eyeX = 19, eyeY = 3, size = 1, night = true } = {}) {
  const own = { ...STYLES[style], ...colours };
  const canvas = Object.assign(document.createElement('canvas'), { width: S, height: S });
  const c = canvas.getContext('2d');
  const picture = new THREE.CanvasTexture(canvas);
  picture.colorSpace = THREE.SRGBColorSpace; picture.anisotropy = 8;

  // The front of the head, a hair in front of it, with the picture wrapped round.
  const from = geometry.toNonIndexed(), p = from.attributes.position, n = from.attributes.normal;
  const places = [], ways = [], uv = [];
  for (let i = 0; i < p.count; i += 3) {
    if (p.getZ(i) < -0.02 && p.getZ(i + 1) < -0.02) continue;
    for (let k = i; k < i + 3; k++) {
      const [x, y, z] = [p.getX(k), p.getY(k), p.getZ(k)], far = Math.hypot(x, y, z);
      places.push(x + n.getX(k) * 0.003, y + n.getY(k) * 0.003, z + n.getZ(k) * 0.003); ways.push(n.getX(k), n.getY(k), n.getZ(k));
      uv.push(0.5 + (Math.atan2(x, z) * 180) / Math.PI / 160, 0.5 + (Math.asin(y / far) * 180) / Math.PI / 160);
    }
  }
  const front = new THREE.BufferGeometry();
  front.setAttribute('position', new THREE.Float32BufferAttribute(places, 3));
  front.setAttribute('normal', new THREE.Float32BufferAttribute(ways, 3));
  front.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const material = own.lightUp
    ? new THREE.MeshPhysicalMaterial({ map: picture, transparent: true, emissiveMap: picture, emissive: 0xffffff, emissiveIntensity: 0.85, roughness: 0.4, clearcoat: 0.6, clearcoatRoughness: 0.2, polygonOffset: true, polygonOffsetFactor: -2 })
    : night ? new THREE.MeshPhysicalMaterial({ map: picture, transparent: true, roughness: 0.25, clearcoat: 1, polygonOffset: true, polygonOffsetFactor: -2 })
      : new THREE.MeshToonMaterial({ map: picture, gradientMap: steps, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 });
  const mesh = new THREE.Mesh(front, material);
  mesh.receiveShadow = !own.lightUp;
  const lidColour = `#${new THREE.Color(skin).multiplyScalar(night ? 0.82 : 0.9).getHexString()}`;

  function eye(side, f) {
    const w = 7.6 * size * f.big, h = 11.5 * size * f.big * f.open;
    const x = (side * eyeX + f.x * (own.ring || own.shine ? 1.5 : 6)) * DEG, y = -(eyeY + f.y * (own.ring || own.shine ? 1.5 : 5)) * DEG;
    const shut = Math.max(f.shut ?? 0, 0);
    c.save(); c.translate(x, y);
    if (shut > 0.95) { // shut: one curved line
      c.strokeStyle = own.lightUp ? own.eye : own.brow ?? own.eye; c.lineWidth = 2.1 * DEG; c.lineCap = 'round';
      c.beginPath(); c.moveTo(-w * DEG, 0); c.quadraticCurveTo(0, 5 * DEG, w * DEG, 0); c.stroke(); c.restore(); return;
    }
    c.beginPath(); c.ellipse(0, 0, w * DEG, h * DEG, 0, 0, 7); c.save(); c.clip();
    c.fillStyle = own.eye; c.fillRect(-S, -S, 2 * S, 2 * S);
    if (own.ring) {
      const lx = f.x * w * 0.42 * DEG, ly = -f.y * h * 0.35 * DEG, r = Math.min(w, h) * 0.66 * DEG;
      c.fillStyle = own.ring; c.beginPath(); c.arc(lx, ly, r, 0, 7); c.fill();
      c.fillStyle = own.pupil; c.beginPath(); c.arc(lx, ly, r * 0.58, 0, 7); c.fill();
      c.fillStyle = own.shine; c.beginPath(); c.arc(lx - r * 0.34, ly - r * 0.38, r * 0.27, 0, 7); c.arc(lx + r * 0.36, ly + r * 0.34, r * 0.12, 0, 7); c.fill();
    } else if (own.shine) {
      c.fillStyle = own.shine; c.beginPath(); c.ellipse((-w * 0.28 + f.x * 1.2) * DEG, (-h * 0.42 - f.y) * DEG, w * 0.36 * DEG, h * 0.25 * DEG, 0, 0, 7); c.ellipse(w * 0.32 * DEG, h * 0.45 * DEG, w * 0.16 * DEG, h * 0.1 * DEG, 0, 0, 7); c.fill();
    }
    // The lids cut the eye: a slanted edge from above, a round cheek from below.
    const cut = -h + 2 * h * Math.min(1, Math.max(f.lid, 0) + shut * 0.95), slant = f.tilt * side * h * 0.9;
    c.globalCompositeOperation = own.lightUp ? 'destination-out' : 'source-over';
    c.fillStyle = lidColour;
    c.beginPath(); c.moveTo(-S, -S); c.lineTo(S, -S); c.lineTo(w * 1.2 * DEG, (cut + slant) * DEG); c.quadraticCurveTo(0, (cut - 1.6) * DEG, -w * 1.2 * DEG, (cut - slant) * DEG); c.fill();
    if (f.low > 0.02) { c.beginPath(); c.ellipse(0, (h * 2.35 - f.low * h * 1.75) * DEG, w * 1.75 * DEG, h * 1.35 * DEG, 0, 0, 7); c.fill(); }
    c.restore();
    c.restore();
  }

  const last = {};
  return {
    mesh,
    draw(f) {
      const note = JSON.stringify(f);
      if (note === last.note) return;
      last.note = note;
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, S, S); c.translate(S / 2, S / 2);
      if (f.cheeks > 0) for (const side of [-1, 1]) {
        const x = side * (eyeX + 12) * DEG, y = 13 * DEG, r = 8 * DEG, g = c.createRadialGradient(x, y, 0, x, y, r);
        const rgb = new THREE.Color(own.cheek).convertLinearToSRGB(), tone = (a) => `rgba(${[rgb.r, rgb.g, rgb.b].map((v) => Math.round(v * 255)).join()},${a})`;
        g.addColorStop(0, tone((own.lightUp ? 0.34 : 0.55) * f.cheeks)); g.addColorStop(1, tone(0)); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r);
      }
      eye(-1, f); eye(1, f);
      const brow = own.brow ?? (own.lightUp ? own.eye : null);
      if (brow && !(own.lightUp && Math.abs(f.brow) + Math.abs(f.browTilt) + Math.abs(f.odd) < 0.3)) for (const side of [-1, 1]) {
        const x = (side * eyeX + f.x * (own.ring || own.shine ? 1.5 : 6)) * DEG, y = -(eyeY + 15.5 * size + f.brow * 3.6 + (side > 0 ? f.odd * 5 : -f.odd * 1.5) + (own.lightUp ? f.y * 5 : 0)) * DEG;
        c.save(); c.translate(x, y); c.rotate(f.browTilt * side * 0.42); c.strokeStyle = brow; c.lineCap = 'round'; c.lineWidth = (own.lightUp ? 1.9 : 2.3) * DEG;
        c.beginPath(); c.moveTo(-6 * DEG, 0.8 * DEG); c.quadraticCurveTo(0, -2.6 * DEG, 6 * DEG, 0.8 * DEG); c.stroke(); c.restore();
      }
      // the mouth
      const w = 8.5 * f.wide * (1 - 0.35 * f.o * Math.min(1, f.gap * 2)), k = f.curve * 6, open = f.gap * 11, y0 = 21 - f.y * 2;
      c.save(); c.translate((f.side * 3 + f.x * 2) * DEG, y0 * DEG); c.lineCap = c.lineJoin = 'round'; c.lineWidth = (own.lightUp ? 2 : 1.6) * DEG; c.strokeStyle = own.mouth;
      const lips = new Path2D();
      const l = -k * 0.35 - f.side * 1.6, r = -k * 0.35 + f.side * 1.6;
      if (f.gap < 0.05) { lips.moveTo(-w * DEG, l * DEG); lips.quadraticCurveTo(0, k * 1.05 * DEG, w * DEG, r * DEG); c.stroke(lips); }
      else {
        if (f.o > 0.5) lips.ellipse(0, open * 0.35 * DEG, w * 0.8 * DEG, (2 + open * 0.75) * DEG, 0, 0, 7);
        else { lips.moveTo(-w * DEG, l * DEG); lips.quadraticCurveTo(0, (k * 0.35 - open * 0.25) * DEG, w * DEG, r * DEG); lips.quadraticCurveTo(w * 0.75 * DEG, (k * 0.6 + open * 1.25) * DEG, 0, (k * 0.6 + open * 1.25) * DEG); lips.quadraticCurveTo(-w * 0.75 * DEG, (k * 0.6 + open * 1.25) * DEG, -w * DEG, l * DEG); }
        lips.closePath(); c.fillStyle = own.inside; c.fill(lips); c.save(); c.clip(lips); c.fillStyle = own.tongue; c.beginPath(); c.ellipse(0, (k * 0.6 + open * 1.35) * DEG, w * 0.6 * DEG, open * 0.62 * DEG, 0, 0, 7); c.fill(); c.restore(); c.stroke(lips);
      }
      c.restore();
      const drop = (x, y, r, a) => { c.save(); c.globalAlpha = a; c.translate(x * DEG, y * DEG); c.fillStyle = '#9fdcff'; c.beginPath(); c.moveTo(0, -r * 1.9 * DEG); c.quadraticCurveTo(r * 1.2 * DEG, 0, 0, r * DEG); c.quadraticCurveTo(-r * 1.2 * DEG, 0, 0, -r * 1.9 * DEG); c.fill(); c.restore(); };
      if (f.sweat > 0.05) drop(eyeX + 17, -14, 2.6, f.sweat);
      if (f.tear > 0.05) drop(eyeX - 1, 10 + f.tear * 6, 2.6, Math.min(1, f.tear * 2));
      picture.needsUpdate = true;
    },
  };
}
