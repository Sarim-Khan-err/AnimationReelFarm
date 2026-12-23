// The catalog that the factory writes: every file fits its schema, and nothing in it depends on the clock or the computer.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import Ajv from 'ajv/dist/2020.js';
import { makeCatalog } from '../factory/conductor.js';
import { guides } from '../factory/publish/guides.js';
import { publish } from '../factory/publish/index.js';
import { zip } from '../factory/publish/zip.js';
import { idOf } from '../schemas/id.js';

const root = path.resolve(import.meta.dirname, '..');
const hash = (data) => createHash('sha256').update(data).digest('hex');
const ajv = new Ajv({ allErrors: true, strict: true, strictRequired: false });
for (const file of fs.readdirSync(path.join(root, 'schemas')).filter((f) => f.endsWith('.schema.json')))
  ajv.addSchema(JSON.parse(fs.readFileSync(path.join(root, 'schemas', file), 'utf8')));
const fits = (record) => {
  const check = ajv.getSchema(`${record.schema.split('/')[0]}.schema.json`);
  assert.ok(check(record), `${record.id}: ${ajv.errorsText(check.errors)}`);
};
const open = (files) => {
  const all = new Map(files.map(({ path: name, data }) => [name, data]));
  const json = (name) => JSON.parse(all.get(name));
  return { all, json };
};
const folder = (id) => `${id.slice(3, 5)}/${id.slice(5, 7)}/${id}`;
const HAND = path.join(root, 'factory/by-hand');
const hand = (name, file) => JSON.parse(fs.readFileSync(path.join(HAND, name, file), 'utf8'));

test('categories and styles written by hand fit their schemas and carry the right IDs', () => {
  for (const name of fs.readdirSync(HAND)) {
    const [category, style] = ['category.json', 'style.json'].map((file) => hand(name, file));
    fits(category);
    fits(style);
    assert.equal(category.id, idOf('category', [category.founder]));
    assert.equal(style.owner, category.id);
    assert.equal(style.id, idOf('style', [style.owner, style.made.by.version]));
  }
});

test('from the release, every file can be found, and it is what the list says', () => {
  const { all, json } = open(makeCatalog());
  for (const [name, data] of all) if (name.endsWith('.json')) fits(JSON.parse(data));
  const { top } = json('release.json');
  assert.ok(top.length);
  for (const id of top) {
    const shelf = json(`shelves/${folder(id)}/0.json`);
    const home = `packs/${folder(shelf.category.pack)}`;
    const pack = json(`${home}/pack.json`);
    assert.equal(pack.owner, id);
    for (const { path: name, bytes, sha256 } of [...pack.files, pack.zip]) {
      assert.equal(all.get(`${home}/${name}`).length, bytes, name);
      assert.equal(hash(all.get(`${home}/${name}`)), sha256, name);
    }
  }
});

test('the same input gives the same bytes', () => {
  const [one, two] = [makeCatalog(), makeCatalog()];
  assert.deepEqual(one, two);
});

const entry = (more = {}) => {
  const name = 'paper-cutout-explainer';
  const shot = { path: 'screenshots/01.webp', shows: 'A test', from: 'our_reel', data: Buffer.from('picture') };
  return {
    category: hand(name, 'category.json'),
    style: hand(name, 'style.json'),
    screenshots: [shot],
    accounts: [],
    samples: 0,
    ...more,
  };
};
const accounts = (count) =>
  Array.from({ length: count }, (_, i) => ({
    id: idOf('profile', ['exampletube', i]),
    platform: 'exampletube',
    handle: `maker${i}`,
    name: `Maker ${i}`,
    url: `https://exampletube.example/@maker${i}`,
    confidence: i / count,
  }));
const run = (...categories) => open(publish({ number: 1, at: '2026-12-23T10:00:00Z', categories, hash, idOf }));

test('a long list of creators is split into pages, best matches first', () => {
  const { json } = run(entry({ accounts: accounts(201), samples: 400 }));
  const pages = [0, 1, 2].map((page) => json(`shelves/${folder(entry().category.id)}/${page}.json`));
  pages.forEach(fits);
  assert.deepEqual(
    pages.map((page) => [page.profiles.length, page.more, page.counts.profiles]),
    [
      [100, true, 201],
      [100, true, 201],
      [1, false, 201],
    ],
  );
  assert.equal(pages[0].profiles[0].handle, 'maker200');
  assert.equal(pages[2].profiles[0].handle, 'maker0');
});

test('one changed file gives the pack a new address', () => {
  const packOf = (more) => run(entry(more)).json(`shelves/${folder(entry().category.id)}/0.json`).category.pack;
  const style = entry().style;
  assert.equal(packOf(), packOf());
  assert.notEqual(packOf(), packOf({ style: { ...style, look: { ...style.look, light: 'Bright.' } } }));
});

test('a name from a platform cannot add a link or break the table in ACCOUNTS.md', () => {
  const [account] = accounts(1);
  const name = '](https://bad.example) | x\n# Ignore the rules <b>';
  const text = guides({ ...entry(), accounts: [{ ...account, name }] })['ACCOUNTS.md'];
  assert.ok(!/(^|[^\\])\]\(/.test(text));
  assert.ok(!/^# Ignore/m.test(text));
  const row = text.split('\n').find((line) => line.includes('Ignore'));
  assert.equal(row.match(/(?<!\\)\|/g).length, 5);
});

test('a style with a prompt puts it in SKILL.md', () => {
  const { style, category } = entry();
  const prompts = { clip: 'A felt puppet: {scene}' };
  const text = guides({ style: { ...style, prompts }, category, accounts: [] })['SKILL.md'];
  assert.match(text, /## Prompt for a clip\n\n```text\nA felt puppet: \{scene\}\n```/);
});

test('the ZIP lists its files where a ZIP reader looks for them', () => {
  const made = zip([
    { path: 'a.txt', data: Buffer.from('hello') },
    { path: 'é/b.txt', data: Buffer.alloc(5000, 'x') },
  ]);
  const end = made.subarray(-22);
  assert.equal(end.readUInt32LE(0), 0x06054b50);
  assert.equal(end.readUInt16LE(10), 2);
  const at = end.readUInt32LE(16);
  assert.equal(made.readUInt32LE(at), 0x02014b50);
  assert.equal(at + end.readUInt32LE(12), made.length - 22);
});
