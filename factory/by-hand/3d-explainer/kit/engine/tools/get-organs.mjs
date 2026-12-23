#!/usr/bin/env node
// Gets organs of the Human Reference Atlas (CC BY 4.0) and makes them small enough for a video scene.
// All of them share one body, in metres, so they already sit in the right place.
//   npm install --no-save @gltf-transform/core@4 @gltf-transform/extensions@4 @gltf-transform/functions@4 meshoptimizer
//   node tools/get-organs.mjs                     lists what there is
//   node tools/get-organs.mjs kidney-male-left brain-male:60000
// The number after the colon is how many triangles to keep (default 24000).
import fs from 'node:fs';
import path from 'node:path';
import { NodeIO, Logger } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, weld, simplify, meshopt } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';

const LIST = 'https://apps.humanatlas.io/api/v1/reference-organs';
const args = process.argv.slice(2);
const at = args.indexOf('--out');
const out = at >= 0 ? args.splice(at, 2)[1] : path.join(import.meta.dirname, '../models');
const from = args.indexOf('--cache') >= 0 ? args.splice(args.indexOf('--cache'), 2)[1] : null;

const organs = (await (await fetch(LIST)).json()).map((o) => ({ id: o.object.file.split('/ref-organ/')[1].split('/')[0], url: o.object.file }));
if (!args.length) {
  console.log(organs.map((o) => `${o.id}  ${o.url.match(/v[\d.]+/)[0]}`).join('\n'));
  process.exit(0);
}
await Promise.all([MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
fs.mkdirSync(out, { recursive: true });
for (const arg of args) {
  const [id, keep = 24000] = arg.split(':');
  const organ = organs.find((o) => o.id === id);
  if (!organ) throw new Error(`There is no organ called ${id}. Run this without a name to see the list.`);
  const local = from && path.join(from, path.basename(organ.url));
  const bytes = local && fs.existsSync(local) ? fs.readFileSync(local) : new Uint8Array(await (await fetch(organ.url)).arrayBuffer());
  const doc = await io.readBinary(new Uint8Array(bytes));
  doc.setLogger(new Logger(Logger.Verbosity.ERROR));
  let all = 0;
  for (const mesh of doc.getRoot().listMeshes())
    for (const p of mesh.listPrimitives()) {
      // Only the shape is kept. The kit has its own materials, and normals are computed when the file is opened.
      for (const s of p.listSemantics()) if (s !== 'POSITION') p.setAttribute(s, null);
      p.setMaterial(null);
      all += (p.getIndices()?.getCount() ?? p.getAttribute('POSITION').getCount()) / 3;
    }
  await doc.transform(weld(), dedup(), simplify({ simplifier: MeshoptSimplifier, ratio: Math.min(1, keep / all), error: 0.004 }), prune({ keepLeaves: false }), meshopt({ encoder: MeshoptEncoder, level: 'high', quantizePosition: 13 }));
  const file = path.join(out, `${id}.glb`);
  fs.writeFileSync(file, await io.writeBinary(doc));
  console.log(`${id}: ${Math.round(all)} triangles to about ${keep}, ${(fs.statSync(file).size / 1000).toFixed(0)} kB, from ${organ.url}`);
}
