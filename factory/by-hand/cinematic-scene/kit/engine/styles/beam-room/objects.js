// The things that can stand in the light. One unit is 10 cm. Every object stands on y = 0.
// Each function returns a group. A group may carry `air`: where steam or smoke starts, for room.js.
import * as THREE from 'three';
import { SURFACES } from './surfaces.js';

const lathe = (points, material, sides = 160) => new THREE.Mesh(new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), sides), material);
// a smooth line through a few points
const smooth = (points, n = 60) => new THREE.SplineCurve(points.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(n).map((p) => [Math.max(0, p.x), p.y]);
function group(...parts) {
  const g = new THREE.Group();
  for (const p of parts) { p.castShadow = p.castShadow !== false && !p.userData.noShadow; p.receiveShadow = true; g.add(p); }
  return g;
}
function box(w, h, d, r, material) { // a box with round edges
  const s = new THREE.Shape();
  const x = w / 2 - r, y = d / 2 - r;
  s.absarc(x, y, r, 0, Math.PI / 2); s.absarc(-x, y, r, Math.PI / 2, Math.PI); s.absarc(-x, -y, r, Math.PI, 1.5 * Math.PI); s.absarc(x, -y, r, 1.5 * Math.PI, 2 * Math.PI);
  const b = Math.min(r, h / 2) * 0.5;
  const geo = new THREE.ExtrudeGeometry(s, { depth: h - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: 4, curveSegments: 12 });
  geo.rotateX(-Math.PI / 2).translate(0, b, 0);
  return new THREE.Mesh(geo, material);
}

export const OBJECTS = {
  // a cup of tea on a saucer. steam: 0 to 1
  cup({ steam = 1, look = 'clay' } = {}) {
    const clay = SURFACES[look]();
    clay.side = THREE.DoubleSide;
    const out = smooth([[0.27, 0.02], [0.3, 0.05], [0.42, 0.3], [0.47, 0.62], [0.475, 0.9]]);
    const inside = smooth([[0.445, 0.9], [0.435, 0.62], [0.38, 0.3], [0.2, 0.1], [0, 0.08]]);
    const cup = lathe([[0, 0.03], [0.25, 0.03], ...out, [0.468, 0.915], [0.452, 0.915], ...inside], clay);
    const curve = new THREE.CatmullRomCurve3([[0.44, 0.74, 0], [0.6, 0.79, 0], [0.74, 0.66, 0], [0.72, 0.45, 0], [0.57, 0.3, 0], [0.41, 0.3, 0]].map((p) => new THREE.Vector3(...p)));
    const handle = new THREE.Mesh(new THREE.TubeGeometry(curve, 60, 0.048, 14), clay);
    const saucer = lathe([[0, 0.02], [0.3, 0.02], ...smooth([[0.34, 0.03], [0.6, 0.07], [0.82, 0.15]]), [0.825, 0.17], [0.8, 0.175], ...smooth([[0.78, 0.165], [0.6, 0.1], [0.36, 0.06]]), [0, 0.06]], clay);
    const tea = new THREE.Mesh(new THREE.CircleGeometry(0.44, 90), new THREE.MeshPhysicalMaterial({ color: '#4a1c06', roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.6 }));
    tea.rotation.x = -Math.PI / 2; tea.position.y = 0.74 + 0.05;
    cup.position.y = handle.position.y = 0.05;
    const g = group(cup, handle, saucer, tea);
    g.air = { kind: 'steam', at: [0, 0.8, 0], radius: 0.36, height: 3.6, amount: steam };
    return g;
  },
  // a stone column, 6 units high
  column({ height = 6 } = {}) {
    const stone = SURFACES.stone();
    const geo = new THREE.CylinderGeometry(0.72, 0.84, height, 240, 60, true);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i += 1) {
      const a = Math.atan2(p.getZ(i), p.getX(i));
      const r = Math.hypot(p.getX(i), p.getZ(i)) * (1 - 0.07 * Math.abs(Math.sin(a * 10)) ** 0.8); // twenty hollow grooves
      p.setXYZ(i, Math.cos(a) * r, p.getY(i), Math.sin(a) * r);
    }
    geo.computeVertexNormals();
    const shaft = new THREE.Mesh(geo, stone);
    shaft.position.y = 0.62 + height / 2;
    const foot = lathe([[0, 0], [1.2, 0], [1.2, 0.26], ...smooth([[1.12, 0.27], [1.16, 0.36], [1.05, 0.44]], 16), [0.96, 0.46], ...smooth([[0.96, 0.47], [1.0, 0.54], [0.9, 0.6]], 16), [0.8, 0.64]], stone);
    const top = lathe([[0.7, 0], ...smooth([[0.78, 0.02], [0.82, 0.08], [0.76, 0.14]], 14), [0.74, 0.2], ...smooth([[0.76, 0.22], [0.95, 0.34], [1.1, 0.42]], 20), [1.16, 0.44], [1.16, 0.66], [0, 0.66]], stone);
    top.position.y = 0.6 + height;
    return group(shaft, foot, top);
  },
  // a brown glass bottle. smoke: 0 to 1
  bottle({ smoke = 1 } = {}) {
    const line = [[0, 0.06], [0.72, 0.03], ...smooth([[0.78, 0.08], [0.82, 0.3], [0.82, 1.7], [0.74, 2.05], [0.34, 2.5], [0.27, 2.8], [0.27, 3.3]], 90), [0.33, 3.32], [0.33, 3.5], [0.24, 3.5]];
    const glass = (side, order, opacity) => {
      const mesh = lathe(line, new THREE.MeshPhysicalMaterial({ color: '#7a3206', roughness: 0.05, transparent: true, opacity, side, depthWrite: false, specularIntensity: 1, envMapIntensity: 2.4, clearcoat: 1, clearcoatRoughness: 0.03 }));
      // glass looks darker where you look along its wall
      mesh.material.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'float edge = pow(1.-abs(dot(normalize(vViewPosition), normal)), 1.6); diffuseColor.a = mix(diffuseColor.a*.55, .96, edge); outgoingLight = mix(outgoingLight, outgoingLight*vec3(.8,.55,.35), edge*.6);\n#include <opaque_fragment>'); };
      mesh.renderOrder = order; mesh.userData.noShadow = true;
      return mesh;
    };
    const cork = lathe([[0, 0], [0.23, 0], [0.25, 0.42], [0.22, 0.46], [0, 0.46]], SURFACES.wax());
    cork.material.color.set('#a87a4c'); cork.position.y = 3.3;
    const g = group(glass(THREE.BackSide, 1, 0.8), glass(THREE.FrontSide, 3, 0.5), cork);
    g.air = { kind: 'inside', at: [0, 0.15, 0], radius: 0.74, height: 2.5, amount: smoke * 0.05, tint: '#d08a45' }; // smoke behind brown glass looks brown
    return g;
  },
  // a chess king
  king() {
    const m = SURFACES.blackPiece();
    const body = lathe([[0, 0], [0.62, 0], ...smooth([[0.64, 0.06], [0.62, 0.2], [0.52, 0.27]], 14), ...smooth([[0.55, 0.32], [0.52, 0.42], [0.42, 0.48]], 14), ...smooth([[0.36, 0.56], [0.25, 0.9], [0.21, 1.6]], 40), ...smooth([[0.34, 1.64], [0.36, 1.71], [0.26, 1.78]], 14), ...smooth([[0.3, 1.82], [0.31, 1.88], [0.22, 1.93]], 14), ...smooth([[0.23, 1.97], [0.32, 2.3], [0.36, 2.42]], 24), ...smooth([[0.34, 2.48], [0.16, 2.6], [0, 2.63]], 16)], m);
    const up = box(0.1, 0.42, 0.1, 0.02, m), across = box(0.32, 0.1, 0.1, 0.02, m);
    up.position.y = 2.6; across.position.y = 2.76;
    return group(body, up, across);
  },
  // a candle with a small flame and a thread of smoke
  candle({ height = 1.8, lit = true } = {}) {
    const wax = lathe([[0, 0], [0.4, 0], [0.41, height - 0.06], ...smooth([[0.41, height - 0.03], [0.37, height], [0.3, height - 0.03], [0.1, height - 0.07], [0, height - 0.08]], 18)], SURFACES.wax());
    const wick = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.16, 8), new THREE.MeshStandardMaterial({ color: '#120d0a' }));
    wick.position.y = height;
    const g = group(wax, wick);
    if (lit) {
      const flame = new THREE.Mesh(new THREE.LatheGeometry(smooth([[0, 0], [0.055, 0.08], [0.05, 0.2], [0.02, 0.36], [0, 0.44]], 30).map(([x, y]) => new THREE.Vector2(x, y)), 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(14, 7.2, 2.2) }));
      flame.position.y = height + 0.05; flame.userData.noShadow = true; flame.castShadow = false; flame.name = 'flame';
      const glow = new THREE.PointLight('#ffa54d', 9, 0, 2);
      glow.position.y = height + 0.35; glow.name = 'glow';
      g.add(flame, glow);
    } else g.air = { kind: 'steam', at: [0, height + 0.05, 0], radius: 0.06, height: 3.6, amount: 0.9 };
    return g;
  },
  // a closed book lying flat
  book({ look = 'cloth', size = [2.1, 0.42, 1.45] } = {}) {
    const [w, h, d] = size;
    const cover = SURFACES[look]();
    const low = box(w, 0.05, d, 0.03, cover), high = box(w, 0.05, d, 0.03, cover), pages = box(w - 0.08, h - 0.1, d - 0.12, 0.01, SURFACES.paper());
    const back = box(0.06, h, d, 0.02, cover);
    high.position.y = h - 0.05; pages.position.set(0.02, 0.05, 0); back.position.x = -w / 2 + 0.01;
    return group(low, high, pages, back);
  },
  // a phone lying on its back. glow: 0 = dark, 1 = somebody is calling
  phone({ glow = 1, label = 'Office' } = {}) {
    const body = box(0.74, 0.08, 1.52, 0.12, new THREE.MeshPhysicalMaterial({ color: '#08090b', roughness: 0.22, metalness: 0.6, clearcoat: 1 }));
    const c = Object.assign(document.createElement('canvas'), { width: 512, height: 1060 });
    const g2 = c.getContext('2d');
    const sky = g2.createLinearGradient(0, 0, 0, 1060);
    sky.addColorStop(0, '#2b4a7a'); sky.addColorStop(1, '#0d1626');
    g2.fillStyle = sky; g2.fillRect(0, 0, 512, 1060);
    g2.fillStyle = '#ffffff'; g2.textAlign = 'center'; g2.font = '600 74px Helvetica, Arial, sans-serif'; g2.fillText(label, 256, 300);
    g2.fillStyle = 'rgba(255,255,255,.65)'; g2.font = '400 36px Helvetica, Arial, sans-serif'; g2.fillText('calling', 256, 360);
    for (const [x, colour] of [[142, '#e5484d'], [370, '#46a758']]) { g2.fillStyle = colour; g2.beginPath(); g2.arc(x, 850, 62, 0, 7); g2.fill(); }
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 1.42), new THREE.MeshPhysicalMaterial({ color: '#050608', roughness: 0.08, clearcoat: 1, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0 }));
    screen.rotation.x = -Math.PI / 2; screen.position.y = 0.083; screen.name = 'screen'; screen.userData.noShadow = true; screen.castShadow = false;
    const light = new THREE.PointLight('#7fa8ff', 0, 0, 2);
    light.position.y = 0.55; light.name = 'screenLight';
    const out = group(body, screen);
    out.add(light);
    out.glow = glow;
    return out;
  },
  // a rough stone block to stand things on
  block({ size = [3, 1.2, 3] } = {}) { return group(box(...size, 0.05, SURFACES.stone())); },
};
