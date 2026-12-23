#!/usr/bin/env node
// Gets single parts of BodyParts3D 4.0 (CC BY 4.0, The Database Center for Life Science): about 2,000 bones, muscles, vessels and organs
// of one body. The whole archive is 136 MB. This reads only the parts you ask for and makes them small.
//   npm install --no-save @gltf-transform/core@4 @gltf-transform/extensions@4 @gltf-transform/functions@4 meshoptimizer
//   node tools/get-bodyparts.mjs --find rib                       names that contain "rib"
//   node tools/get-bodyparts.mjs diaphragm:9000 "rib:16000"       one .glb each, about that many triangles
// The result is in metres and stands up (y), facing +z, and is moved to fit the organs of the Human Reference Atlas.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { Document, NodeIO, Logger } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { prune, weld, simplify, meshopt } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';

const HOME = 'https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST';
const ZIP = `${HOME}/isa_BP3D_4.0_obj_99.zip`;
// The two bodies differ in size. These numbers put the windpipe and the bottom of the lungs in the same place.
const FIT = { scale: 1.143, move: [0.0106, -0.9059, -0.118] };

const part = async (from, to) => {
  const r = await fetch(ZIP, { headers: { Range: `bytes=${from}-${to - 1}` } });
  if (r.status !== 206) throw new Error('The archive did not send a part of the file.');
  return Buffer.from(await r.arrayBuffer());
};
async function index() {
  const size = Number((await fetch(ZIP, { method: 'HEAD' })).headers.get('content-length'));
  const tail = await part(size - 70_000, size);
  const end = tail.lastIndexOf(Buffer.from('PK\x05\x06', 'latin1'));
  const [length, start] = [tail.readUInt32LE(end + 12), tail.readUInt32LE(end + 16)];
  const dir = await part(start, start + length);
  const files = new Map();
  for (let p = 0; p + 46 < dir.length && dir.readUInt32LE(p) === 0x02014b50; ) {
    const [packed, n, x, c, at] = [dir.readUInt32LE(p + 20), dir.readUInt16LE(p + 28), dir.readUInt16LE(p + 30), dir.readUInt16LE(p + 32), dir.readUInt32LE(p + 42)];
    files.set(path.basename(dir.toString('latin1', p + 46, p + 46 + n), '.obj'), { at, packed });
    p += 46 + n + x + c;
  }
  return files;
}
async function obj({ at, packed }) {
  const b = await part(at, at + packed + 400);
  const from = 30 + b.readUInt16LE(26) + b.readUInt16LE(28);
  const text = zlib.inflateRawSync(b.subarray(from, from + packed)).toString('latin1');
  const v = [], f = [];
  for (const line of text.split('\n')) {
    if (line.startsWith('v ')) v.push(...line.slice(2).trim().split(/\s+/).map(Number));
    else if (line.startsWith('f ')) {
      const ids = line.slice(2).trim().split(/\s+/).map((s) => parseInt(s, 10) - 1);
      for (let i = 2; i < ids.length; i++) f.push(ids[0], ids[i - 1], ids[i]);
    }
  }
  return { v, f };
}

const args = process.argv.slice(2);
const opt = (name) => { const i = args.indexOf(name); return i < 0 ? null : args.splice(i, 2)[1]; };
const out = opt('--out') ?? path.join(import.meta.dirname, '../models');
const find = opt('--find');
const list = (await (await fetch(`${HOME}/isa_element_parts.txt`)).text()).split('\n').slice(1).map((l) => l.trim().split('\t')).filter((l) => l.length === 3);
if (find || !args.length) {
  const names = [...new Set(list.map((l) => l[1]))].filter((n) => n.includes(find ?? ''));
  console.log(names.map((n) => `${n}  (${list.filter((l) => l[1] === n).length})`).join('\n'));
  process.exit(0);
}
await Promise.all([MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const files = await index();
for (const arg of args) {
  const [name, keep = 16000] = arg.split(':');
  const ids = list.filter((l) => l[1] === name).map((l) => l[2]);
  if (!ids.length) throw new Error(`There is no part called ${name}. Try --find.`);
  const doc = new Document().setLogger(new Logger(Logger.Verbosity.ERROR));
  const buffer = doc.createBuffer(), scene = doc.createScene();
  let all = 0;
  for (const id of ids) {
    const { v, f } = await obj(files.get(id));
    all += f.length / 3;
    const at = new Float32Array(v.length); // millimetres, z up, facing -y  ->  metres, y up, facing +z
    for (let i = 0; i < v.length; i += 3) {
      at[i] = (v[i] / 1000) * FIT.scale + FIT.move[0];
      at[i + 1] = (v[i + 2] / 1000) * FIT.scale + FIT.move[1];
      at[i + 2] = (-v[i + 1] / 1000) * FIT.scale + FIT.move[2];
    }
    const mesh = doc.createMesh(id).addPrimitive(doc.createPrimitive()
      .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(at).setBuffer(buffer))
      .setIndices(doc.createAccessor().setType('SCALAR').setArray(new Uint32Array(f)).setBuffer(buffer)));
    scene.addChild(doc.createNode(id).setMesh(mesh));
  }
  await doc.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio: Math.min(1, keep / all), error: 0.006 }), prune(), meshopt({ encoder: MeshoptEncoder, level: 'high', quantizePosition: 13 }));
  const file = path.join(out, `${name.replaceAll(' ', '-')}.glb`);
  fs.writeFileSync(file, await io.writeBinary(doc));
  console.log(`${name}: ${ids.length} pieces, ${all} triangles to about ${keep}, ${(fs.statSync(file).size / 1000).toFixed(0)} kB`);
}
