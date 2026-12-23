// models.js: opens models and gives them the kit's own surfaces.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { clone as cloneRig } from 'three/addons/utils/SkeletonUtils.js';
import { surface, dress, SKIN } from './materials.js';

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const open = new Map();
const get = (url) => open.get(url) ?? open.set(url, loader.loadAsync(url)).get(url);

// A model from engine/models. Organs come without normals: they are computed here, smooth.
// Returns { root, parts }: parts has every mesh by its name, with the VH_M_ or VH_F_ in front taken off.
export async function load(name, material = null) {
  const root = (await get(name.includes('/') ? name : `/models/${name}.glb`)).scene.clone(true);
  const parts = {};
  root.traverse((o) => {
    if (!o.isMesh) return;
    if (!o.geometry.attributes.normal) o.geometry.computeVertexNormals();
    parts[(o.name || o.parent.name).replace(/^VH_[MF]_/, '')] = o;
  });
  if (material) dress(root, material);
  return { root, parts };
}

// One mesh out of a model, with its size and place worked into the points, so that `soften` can bend it.
export async function single(name, material, { inside = null, wall = 0.004, holeMaterial } = {}) {
  const { root } = await load(name);
  root.updateMatrixWorld(true);
  const pos = [], index = [];
  root.traverse((o) => {
    if (!o.isMesh) return;
    const a = o.geometry.attributes.position, v = new THREE.Vector3(), k = pos.length / 3, i = o.geometry.index;
    for (let n = 0; n < a.count; n++) { v.fromBufferAttribute(a, n).applyMatrix4(o.matrixWorld); pos.push(v.x, v.y, v.z); }
    for (let n = 0; n < (i?.count ?? a.count); n++) index.push(k + (i ? i.getX(n) : n));
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  const root2 = new THREE.Group(), mesh = new THREE.Mesh(g);
  root2.add(mesh);
  const holes = [];
  if (inside) { // the same shape, a little smaller: the empty space of a hollow organ
    const h = g.clone(), p = h.attributes.position, n = h.attributes.normal;
    for (let k = 0; k < p.count; k++) p.setXYZ(k, p.getX(k) - n.getX(k) * wall, p.getY(k) - n.getY(k) * wall, p.getZ(k) - n.getZ(k) * wall);
    holes.push(new THREE.Mesh(h));
    root2.add(holes[0]);
  }
  dress(root2, material, { holes, holeMaterial: inside ?? holeMaterial });
  return Object.assign(root2, { mesh, hole: holes[0] ?? null });
}
// Bends a mesh: move(x, y, z) gives the new place of every point of the shape at rest.
export function soften(mesh, move) {
  const p = mesh.geometry.attributes.position;
  const rest = (mesh.userData.rest ??= p.array.slice());
  for (let i = 0; i < p.count; i++) p.setXYZ(i, ...move(rest[i * 3], rest[i * 3 + 1], rest[i * 3 + 2]));
  p.needsUpdate = true;
  mesh.geometry.computeVertexNormals();
}

// A person: a skeleton you can pose, a face you can change, clothes you can hide.
//   p.pose({ upperarm_l: [x, y, z], ... })  turns bones, in degrees, away from standing straight
//   p.face({ blink: 1, open: 0.4 })         blink wide brows_up brows_down worry open smile pain pursed
//   p.bare(true)                            hides the clothes and shows the skin below, for X-rays
export async function person(name = 'man', { shirt = null, trousers = null } = {}) {
  const root = cloneRig((await get(`/models/${name}.glb`)).scene);
  const meshes = {}, bones = {}, rest = {};
  root.traverse((o) => {
    if (o.isBone) { bones[o.name] = o; rest[o.name] = o.quaternion.clone(); }
    if (o.isSkinnedMesh || o.isMesh) meshes[o.material.name] = o;
  });
  const pic = (k) => { const t = meshes[k]?.material.map; if (t) t.anisotropy = 8; return t; };
  // The shirt is the upper part of the clothes picture (see models/README.md). It is nearly white, so a colour can be laid over it.
  const dye = (t) => {
    if (!t || (!shirt && !trousers)) return t;
    const c = document.createElement('canvas'), g = c.getContext('2d');
    c.width = t.image.width; c.height = t.image.height;
    g.drawImage(t.image, 0, 0);
    g.globalCompositeOperation = 'multiply';
    for (const [colour, y, h] of [[shirt, 0, 0.42], [trousers, 0.42, 0.58]]) if (colour) { g.fillStyle = colour; g.fillRect(0, y * c.height, c.width, h * c.height); }
    const n = new THREE.CanvasTexture(c);
    Object.assign(n, { flipY: false, colorSpace: THREE.SRGBColorSpace, anisotropy: 8, wrapS: t.wrapS, wrapT: t.wrapT });
    n.repeat.copy(t.repeat); n.offset.copy(t.offset);
    return n;
  };
  const soft = { cuttable: false };
  const wear = {
    skin: surface({ ...SKIN, colour: '#ffffff', map: pic('skin'), ...soft }),
    eyes: surface({ colour: '#ffffff', map: pic('eyes'), rough: 0.12, coat: 1, coatRough: 0.03, alphaTest: 0.5, ...soft }),
    teeth: surface({ colour: '#fff3df', map: pic('teeth'), rough: 0.75, coat: 0, bleed: [0.4, 0.34, 0.26], ...soft }),
    tongue: surface({ colour: '#ffffff', map: pic('tongue'), rough: 0.35, coat: 0.5, ...soft }),
    clothes: surface({ colour: '#ffffff', map: dye(pic('clothes')), normalMap: meshes.clothes?.material.normalMap ?? null, rough: 0.88, sheen: 0.25, side: THREE.DoubleSide, ...soft }),
    shoes: surface({ colour: '#ffffff', map: pic('shoes'), rough: 0.6, ...soft }),
  };
  wear.under = wear.skin;
  for (const k of ['hair', 'brows', 'lashes']) wear[k] = surface({ colour: '#ffffff', map: pic(k), rough: 0.5, alphaTest: k === 'hair' ? 0.35 : 0.3, side: THREE.DoubleSide, ...soft });
  for (const [k, o] of Object.entries(meshes)) {
    o.material = wear[k] ?? wear.skin;
    o.castShadow = o.receiveShadow = true;
    o.frustumCulled = false;
    if (k === 'hair') o.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: pic('hair'), alphaTest: 0.35 });
  }
  if (meshes.under) meshes.under.visible = false;
  const turn = new THREE.Quaternion(), e = new THREE.Euler(), world = new THREE.Quaternion();
  root.updateMatrixWorld(true);
  const frame = Object.fromEntries(Object.entries(bones).map(([k, b]) => [k, b.parent.getWorldQuaternion(new THREE.Quaternion())]));
  const self = {
    root, meshes, bones, wear,
    pose(p) {
      for (const [k, b] of Object.entries(bones)) {
        b.quaternion.copy(rest[k]);
        if (!p[k]) continue;
        // Degrees around the axes of the room (x: nod, y: turn, z: tilt), whatever way the bone itself points.
        e.set(...p[k].map((d) => (d * Math.PI) / 180));
        turn.setFromEuler(e);
        world.copy(frame[k]).invert().multiply(turn).multiply(frame[k]);
        b.quaternion.premultiply(world);
      }
      return self;
    },
    face(f) {
      for (const o of Object.values(meshes)) for (const [k, i] of Object.entries(o.morphTargetDictionary ?? {})) o.morphTargetInfluences[i] = f[k] ?? 0;
      return self;
    },
    bare(yes) {
      for (const k of ['clothes', 'shoes']) if (meshes[k]) meshes[k].visible = !yes;
      if (meshes.under) meshes.under.visible = yes;
      return self;
    },
  };
  return self;
}
