// The four places of the 3D world, each on a round stage. Three versions of each, so a reel does not repeat itself.
import * as THREE from 'three';
import { plain, skin } from './materials.js';
import { hash } from './maths.js';
import { model } from './objects.js';

const PLACE = {
  outside: {
    sky: ['#7FC8F0', '#D9F1FF'],
    floor: '#7DBE5A',
    rim: '#8A6242',
    far: ['mountain_A_grass_trees', 'hills_A_trees', 'mountain_B_grass', 'building_windmill_blue', 'hills_B'],
    near: ['tree_single_A', 'tree_single_B', 'trees_A_medium', 'rock_single_A', 'bush', 'trees_B_medium'],
    clouds: true,
  },
  city: {
    sky: ['#F7A98B', '#FFE3C2'],
    floor: '#6C7185',
    rim: '#474B5C',
    far: [
      'building_G_withoutBase',
      'building_E_withoutBase',
      'building_D_withoutBase',
      'building_B_withoutBase',
      'building_C_withoutBase',
    ],
    near: ['streetlight', 'car_taxi', 'bench', 'trafficlight_A', 'car_police', 'bush'],
    clouds: true,
  },
  room: {
    sky: ['#5B3FB8', '#A58BEA'],
    floor: '#D9A066',
    rim: '#8D5D34',
    far: ['shelf_B_large_decorated', 'cabinet_medium_decorated', 'bed_single_A', 'couch_pillows', 'oven'],
    near: ['lamp_standing', 'cactus_medium_A', 'armchair_pillows', 'table_medium', 'chair_A'],
  },
  night: {
    sky: ['#10123A', '#3B2F7E'],
    floor: '#3C5A6E',
    rim: '#27304F',
    far: ['mountain_C_grass', 'hills_A_trees', 'building_home_A_blue', 'mountain_B_grass', 'tent'],
    near: ['lantern_standing', 'tree_single_B', 'pumpkin_orange_jackolantern', 'tree_single_A', 'candle'],
    stars: true,
  },
};

export function place(stage, name, seed, kind) {
  const key = `${name}/${seed}/${kind}`;
  if (stage.sets.has(key)) return stage.sets.get(key);
  const p = PLACE[name] ?? PLACE.outside;
  const g = new THREE.Group();
  const disc = (r, h, y, color) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.97, h, 72), skin(plain(color), kind));
    m.position.y = y;
    m.receiveShadow = true;
    g.add(m);
  };
  disc(2.5, 0.16, -0.08, p.floor);
  disc(2.44, 0.55, -0.43, p.rim);
  if (name === 'room') {
    const rug = model(stage, 'rug_oval_A', 2.9, kind);
    if (rug) {
      rug.position.y = 0.006 - rug.userData.height;
      g.add(rug);
    }
  }
  const pick = (list, i) => list[Math.floor(hash(seed * 7 + i * 3.3) * 97 + i) % list.length];
  for (let i = 0; i < 5; i++) {
    const a = Math.PI * (0.12 + 0.19 * i);
    const size = name === 'city' ? 1.7 + hash(seed + i) * 0.9 : name === 'room' ? 1.25 : 1.35 + hash(seed + i) * 0.5;
    const m = model(stage, pick(p.far, i), size, kind);
    if (!m) continue;
    m.position.set(Math.cos(a) * 1.95, 0, -Math.sin(a) * 1.55 - 0.35);
    m.rotation.y = name === 'room' || name === 'city' ? -(a - Math.PI / 2) * -0.6 : hash(i + seed) * 6;
    g.add(m);
  }
  for (let i = 0; i < 4; i++) {
    const side = i % 2 ? 1 : -1;
    const m = model(stage, pick(p.near, i), 0.62 + hash(seed * 3 + i) * 0.4, kind);
    if (!m) continue;
    m.position.set(side * (1.28 + hash(i + seed * 5) * 0.4), 0, i < 2 ? -0.7 : 0.6);
    m.rotation.y = side * -0.6;
    g.add(m);
  }
  if (p.clouds)
    for (let i = 0; i < 4; i++) {
      const c = model(stage, i % 2 ? 'cloud_big' : 'cloud_small', 1.1 + hash(i + 4) * 0.7, kind);
      if (!c) continue;
      c.position.set((hash(i + seed) - 0.5) * 4.4, 3.1 + hash(i * 2 + seed) * 1.5, -3.2);
      g.add(c);
    }
  if (p.stars) {
    const geo = new THREE.OctahedronGeometry(0.045);
    const mat = new THREE.MeshBasicMaterial({ color: '#FFF3C4' });
    for (let i = 0; i < 46; i++) {
      const s = new THREE.Mesh(geo, mat);
      s.position.set((hash(i) - 0.5) * 7, 1.2 + hash(i + 60) * 5.2, -5);
      s.scale.setScalar(0.5 + hash(i + 9));
      g.add(s);
    }
    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 32, 24),
      new THREE.MeshBasicMaterial({ color: '#FFF0BF' }),
    );
    moon.position.set(1.25, 4.6, -4.6);
    g.userData.moon = moon;
    g.add(moon);
  }
  g.visible = false;
  stage.scene.add(g);
  stage.sets.set(key, g);
  return g;
}
const skies = new Map();
export function skyOf(name) {
  const colors = (PLACE[name] ?? PLACE.outside).sky;
  const key = colors.join();
  if (!skies.has(key)) {
    const c = document.createElement('canvas');
    c.width = 4;
    c.height = 256;
    const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, colors[0]);
    g.addColorStop(0.75, colors[1]);
    x.fillStyle = g;
    x.fillRect(0, 0, 4, 256);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    skies.set(key, t);
  }
  return skies.get(key);
}
