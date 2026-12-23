// Small files for the engine, plain files for Blender.
//   node pack.mjs man-raw.glb ../engine/models/man.glb       packs one file (about 5 times smaller)
//   node pack.mjs --unpack ../engine/models plain            writes plain copies of all models for Blender
// Needs: npm install @gltf-transform/core@4 @gltf-transform/extensions@4 @gltf-transform/functions@4 meshoptimizer
import fs from 'node:fs';
import path from 'node:path';
import { NodeIO, Logger, PropertyType } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, meshopt, dequantize } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';

await MeshoptEncoder.ready;
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const [a, b, c] = process.argv.slice(2);
if (a === '--unpack') {
  fs.mkdirSync(c, { recursive: true });
  for (const f of fs.readdirSync(b).filter((f) => f.endsWith('.glb'))) {
    const doc = await io.read(path.join(b, f));
    await doc.transform(dequantize());
    for (const e of doc.getRoot().listExtensionsUsed()) if (/meshopt|quantization/.test(e.extensionName)) e.dispose();
    await io.write(path.join(c, f), doc);
    console.log(path.join(c, f));
  }
} else {
  const doc = await io.read(a);
  doc.setLogger(new Logger(Logger.Verbosity.ERROR));
  // Face shapes need only the moved points.
  for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) for (const t of p.listTargets()) for (const s of t.listSemantics()) if (s !== 'POSITION') t.setAttribute(s, null);
  await doc.transform(dedup({ propertyTypes: [PropertyType.ACCESSOR, PropertyType.MESH, PropertyType.TEXTURE, PropertyType.SKIN] }), prune(), meshopt({ encoder: MeshoptEncoder, level: 'high' }));
  fs.writeFileSync(b, await io.writeBinary(doc));
  console.log(b, fs.statSync(b).size, 'bytes');
}
