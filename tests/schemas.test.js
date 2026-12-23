// Keeps the schemas honest: every example must fit its schema, agree with the others and break when it should.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import Ajv from 'ajv/dist/2020.js';
import { idOf, lookupPart } from '../schemas/id.js';

const root = path.resolve(import.meta.dirname, '../schemas');
const read = (file) => JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'));
const ajv = new Ajv({ allErrors: true, strict: true, strictRequired: false });
const kinds = fs.readdirSync(root).filter((f) => f.endsWith('.schema.json'));
for (const file of kinds) ajv.addSchema(read(file));

const KITS = fs
  .readdirSync(path.join(root, '../factory/by-hand'))
  .filter((name) => fs.existsSync(path.join(root, '../factory/by-hand', name, 'kit/kit.json')));
const examples = fs
  .readdirSync(path.join(root, 'examples'), { recursive: true })
  .filter((f) => f.endsWith('.json'))
  .map((f) => read(path.join('examples', f)))
  .concat(read('../src/modules/route/engines.json')) // the real ones
  .concat(KITS.map((name) => read(`../factory/by-hand/${name}/kit/kit.json`)));
const all = (kind) => examples.filter((e) => e.schema === `${kind}/1`);
const one = (kind) => structuredClone(all(kind)[0]);
const fits = (record) => ajv.getSchema(`${record.schema.split('/')[0]}.schema.json`)(record);
const sum = (numbers) => numbers.reduce((a, b) => a + b, 0);
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} is not ${b}`);

test('every schema has an example, and every example fits', () => {
  for (const file of kinds.filter((f) => !f.startsWith('common')))
    assert.ok(all(file.split('.')[0]).length, `${file} has no example`);
  for (const record of examples)
    assert.ok(
      fits(record),
      `${record.id}: ${ajv.errorsText(ajv.getSchema(`${record.schema.split('/')[0]}.schema.json`).errors)}`,
    );
});

test('an ID comes from what the record is about', () => {
  const parts = {
    creator: (r) => [r.profiles[0].id],
    profile: (r) => [r.platform, r.account_id],
    sample: (r) => [r.platform, r.video_id],
    fingerprint: (r) => [r.sample, r.made.by.version],
    category: (r) => [r.founder],
    membership: (r) => [r.profile, r.made.by.version],
    style: (r) => [r.owner, r.made.by.version],
    release: (r) => [r.number],
  };
  for (const [kind, of] of Object.entries(parts)) for (const r of all(kind)) assert.equal(r.id, idOf(kind, of(r)));
  assert.notEqual(idOf('profile', ['a', 'bc']), idOf('profile', ['ab', 'c']));
  const [{ platform, part, handles }] = all('lookup');
  for (const handle of Object.keys(handles))
    assert.equal(part, lookupPart({ platform, handle, depth: one('release').lookup_depth }));
});

test('two channels that make videos the same way meet in one category', () => {
  const numbers = ({ data }) => [...new Int8Array(Buffer.from(data, 'base64'))];
  const distance = (a, b) => {
    assert.equal(a.length, b.length);
    const dot = (x, y) => sum(x.map((n, i) => n * y[i]));
    return 1 - dot(a, b) / Math.sqrt(dot(a, a) * dot(b, b));
  };
  const members = all('membership');
  assert.equal(new Set(members.map((m) => m.profile)).size, 2);
  assert.equal(new Set(members.map((m) => m.places[0].category)).size, 1);
  const category = all('category').find((c) => c.id === members[0].places[0].category);
  for (const { vector } of all('fingerprint')) {
    assert.equal(vector.space, category.centre.space);
    assert.ok(distance(numbers(vector), numbers(category.centre)) <= category.reach);
  }
  for (const { places } of members) near(sum(places.map((p) => p.share)), 1);
  for (const { guesses } of all('fingerprint'))
    for (const group of Object.values(guesses)) near(sum(Object.values(group)), 1);
});

test('the examples point at each other', () => {
  const ids = new Set(examples.map((e) => e.id));
  const [card, shelf, job, style] = ['card', 'shelf', 'job', 'style'].map(one);
  const pack = one('pack');
  const front = one('front');
  for (const id of [
    card.profile.id,
    card.pack.id,
    shelf.category.pack,
    pack.owner,
    pack.style,
    shelf.category.id,
    shelf.category.parent,
    job.style,
    style.owner,
    ...front.categories.flatMap((category) => [category.id, category.pack]),
    ...front.creators.flatMap((creator) => [creator.id, creator.category.id]),
  ])
    assert.ok(ids.has(id), `${id} is missing`);
  for (const { engine } of job.steps.filter((s) => s.engine))
    assert.ok(
      all('engine')
        .find((e) => e.id === engine)
        .editions.includes(job.edition),
    );
});

const folder = path.join(root, 'examples/pack');
test('a pack lists every file in its folder, and its ID changes with any of them', () => {
  const { id, owner, files, zip } = one('pack');
  for (const { path: name, bytes, sha256 } of [...files, zip]) {
    const data = fs.readFileSync(path.join(folder, name));
    assert.equal(data.length, bytes, name);
    assert.equal(createHash('sha256').update(data).digest('hex'), sha256, name);
  }
  const found = fs.readdirSync(folder, { recursive: true, withFileTypes: true }).filter((f) => f.isFile());
  assert.equal(found.length, files.length + 1);
  assert.equal(id, idOf('pack', [owner, ...files.map((f) => f.sha256).sort()]));
});

test('the written guides repeat the values in style.json', () => {
  const { look, design, story, recipe } = one('style');
  const says = (file, values) => {
    const text = fs.readFileSync(path.join(folder, file), 'utf8');
    for (const value of values) assert.ok(text.includes(value), `${file} leaves out ${value}`);
  };
  says('LOOK.md', [look.font.family, ...look.colours.map((c) => c.value)]);
  says('DESIGN.md', [design.canvas.width, design.canvas.height, ...design.type.map((t) => t.size), ...design.layout]);
  says('SKILL.md', [recipe.renderer.id, story.words_per_minute, story.seconds.usual, ...story.beats]);
  says(
    'ACCOUNTS.md',
    one('shelf').profiles.map((p) => p.handle),
  );
});

test('a schema refuses what must never be stored', () => {
  const refuse = (record, change, why) => {
    change(record);
    assert.equal(fits(record), false, why);
  };
  refuse(one('job'), (r) => (r.key = 'secret'), 'a key in a job');
  refuse(one('sample'), (r) => (r.file = 'video.mp4'), 'a copy of the video');
  refuse(one('profile'), (r) => delete r.basis, 'a profile without a reason to hold it');
  refuse(one('profile'), (r) => (r.state = 'removed'), 'details of a removed profile');
  refuse(one('category'), (r) => (r.state = 'merged'), 'a merged category that leads nowhere');
  refuse(one('style'), (r) => delete r.recipe.renderer, 'a drawn style with nothing to draw it');
  refuse(one('style'), (r) => (r.recipe.pictures = ['generated']), 'a generated style without a prompt');
  refuse(
    one('style'),
    (r) => (r.assets = [{ path: 'assets/../../x', use: 'x', licence: 'x', source: 'x' }]),
    'a path that leaves the pack',
  );
  const withShot = (more) => {
    const record = one('pack');
    const { bytes, sha256 } = record.files[0];
    record.files.push({ path: 'screenshots/01.webp', kind: 'screenshot', shows: 'A test', bytes, sha256, ...more });
    return record;
  };
  assert.ok(fits(withShot({ from: 'sample', sample: one('sample').id })), 'a screenshot that the creator allows');
  refuse(withShot(), () => {}, 'a screenshot from nowhere');
  refuse(withShot({ from: 'sample' }), () => {}, 'a screenshot of a sample that is not named');
  refuse(one('pack'), (r) => (r.files = r.files.filter((f) => f.kind !== 'design')), 'a pack without DESIGN.md');
  const more = one('pack');
  more.files.push({ ...more.files[1], path: 'STORYBOARD.md', kind: 'storyboard' });
  assert.ok(fits(more), 'a new kind of file needs no new schema');
  const { id, schema, made } = one('profile');
  assert.ok(fits({ id, schema, made, state: 'removed' }));
});
