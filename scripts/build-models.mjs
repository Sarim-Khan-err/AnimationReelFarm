// Builds src/modules/draw/models/ from the free KayKit packs by Kay Lousberg (CC0, no credit required, we give it anyway).
// Usage: node scripts/build-models.mjs ../reference
// It keeps only the pieces and the movements we use, and packs them small. The result is in the repo, so most people never run this.
import fs from 'node:fs';
import path from 'node:path';
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, mergeDocuments, meshopt, prune, resample, unpartition } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer/encoder';

const root = path.resolve(process.argv[2] ?? '../reference');
const out = path.resolve(import.meta.dirname, '../src/modules/draw/models');
const MOVES =
  'Idle Unarmed_Idle Walking_A Cheer Spellcast_Raise Spellcast_Shoot Sit_Floor_Down Sit_Floor_Idle';
const PLACES = {
  'KayKit-Medieval-Hexagon-Pack-1.0':
    'tree_single_A tree_single_B trees_A_medium trees_B_medium hill_single_A hills_A_trees hills_B mountain_A_grass_trees mountain_B_grass mountain_C_grass cloud_big cloud_small rock_single_A rock_single_C building_windmill_blue building_home_A_blue building_castle_blue tent target building_church_blue building_home_B_blue building_market_blue building_tower_B_blue resource_lumber',
  'KayKit-City-Builder-Bits-1.0':
    'building_A_withoutBase building_B_withoutBase building_C_withoutBase building_D_withoutBase building_E_withoutBase building_G_withoutBase streetlight car_taxi car_sedan car_police bench bush trafficlight_A watertower firehydrant trash_A box_A',
  'KayKit-Furniture-Bits-1.0':
    'bed_single_A armchair_pillows couch_pillows lamp_standing lamp_table shelf_B_large_decorated rug_oval_A table_medium cactus_medium_A cactus_small_A pictureframe_medium book_set cabinet_medium_decorated chair_A book_single pillow_A table_medium_long',
  'KayKit-Restaurant-Bits-1.0':
    'food_burger food_dinner food_ingredient_tomato food_ingredient_cheese food_ingredient_carrot food_ingredient_steak fridge_A oven pot_A_stew bowl door_A food_ingredient_bun food_ingredient_lettuce food_stew stove_multi',
  'KayKit-Space-Base-Bits-1.0': 'lander_A spacetruck windturbine_tall solarpanel',
  'KayKit-Halloween-Bits-1.0':
    'candle lantern_standing pumpkin_orange_jackolantern skull tree_pine_orange_medium bone_A gravestone',
  'KayKit-Character-Pack-Adventures-1.0':
    'mug_full spellbook_closed arrow_bundle axe_1handed shield_round sword_1handed',
};
const HEROES = { mage: 'Mage.glb', knight: 'Knight.glb', barbarian: 'Barbarian.glb', rogue: 'Rogue.glb' };
const WEAPONS = /sword|axe|wand|staff|spellbook|shield|crossbow|knife|throwable|offhand|mug|quiver|arrow/i;

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const files = fs
  .readdirSync(root)
  .filter((d) => d.startsWith('KayKit-'))
  .flatMap((d) => fs.readdirSync(path.join(root, d), { recursive: true }).map((f) => path.join(root, d, f)));
const find = (pack, name) => {
  const hit = files.find((f) => f.includes(pack) && path.basename(f) === name);
  if (!hit) throw new Error(`${name} is not in ${pack}`);
  return hit;
};
const pack = (doc) =>
  doc.transform(dedup(), prune(), unpartition(), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));

// A channel that never moves away from the resting pose only makes the file bigger.
function dropStillChannels(doc) {
  const rest = { scale: 'getScale', rotation: 'getRotation', translation: 'getTranslation' };
  for (const animation of doc.getRoot().listAnimations()) {
    for (const channel of animation.listChannels()) {
      const node = channel.getTargetNode();
      const read = rest[channel.getTargetPath()];
      const values = channel.getSampler().getOutput();
      const base = node?.[read]?.();
      if (!base) continue;
      const still = Array.from({ length: values.getCount() }, (_, i) => values.getElement(i, [])).every((v) =>
        v.every((x, k) => Math.abs(x - base[k]) < 0.002),
      );
      if (still) channel.dispose();
    }
    const used = new Set(animation.listChannels().map((c) => c.getSampler()));
    for (const sampler of animation.listSamplers()) if (!used.has(sampler)) sampler.dispose();
  }
}

fs.mkdirSync(out, { recursive: true });
for (const [name, file] of Object.entries(HEROES)) {
  const doc = await io.read(find('KayKit-Character-Pack-Adventures-1.0', file));
  const keep = new Set(MOVES.split(' '));
  for (const a of doc.getRoot().listAnimations()) {
    if (keep.has(a.getName())) continue;
    for (const part of [...a.listChannels(), ...a.listSamplers()]) part.dispose();
    a.dispose();
  }
  for (const n of doc.getRoot().listNodes()) if (n.getMesh() && WEAPONS.test(n.getName())) n.dispose();
  await doc.transform(resample());
  dropStillChannels(doc);
  await pack(doc);
  await io.write(path.join(out, `hero-${name}.glb`), doc);
}

const places = new Document();
const scene = places.createScene('places');
for (const [pack, names] of Object.entries(PLACES)) {
  for (const name of names.split(' ')) {
    const doc = await io.read(find(pack, `${name}.gltf`));
    const map = mergeDocuments(places, doc);
    const holder = places.createNode(name);
    for (const s of doc.getRoot().listScenes()) {
      const copy = map.get(s);
      for (const child of copy.listChildren()) holder.addChild(child);
      copy.dispose();
    }
    scene.addChild(holder);
  }
}
await pack(places);
await io.write(path.join(out, 'places.glb'), places);
for (const f of fs.readdirSync(out)) console.log(f, Math.round(fs.statSync(path.join(out, f)).size / 1024), 'KB');
