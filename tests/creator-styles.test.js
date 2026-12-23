// The styles of single creators: each fits its schema, belongs to a creator in the list and carries the right ID.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import Ajv from 'ajv/dist/2020.js';
import { idOf } from '../schemas/id.js';

const root = path.resolve(import.meta.dirname, '..');
const read = (...names) => JSON.parse(fs.readFileSync(path.join(root, ...names), 'utf8'));
const ajv = new Ajv({ allErrors: true, strict: true, strictRequired: false });
for (const file of fs.readdirSync(path.join(root, 'schemas')).filter((f) => f.endsWith('.schema.json')))
  ajv.addSchema(read('schemas', file));

test('the styles of single creators fit the schema and belong to somebody in the list', () => {
  const { creators } = read('factory/creators.json');
  const check = ajv.getSchema('style.schema.json');
  for (const handle of fs.readdirSync(path.join(root, 'factory/creator-styles'))) {
    const style = read('factory/creator-styles', handle, 'style.json');
    const creator = creators.find((one) => one.handle === handle);
    assert.ok(creator, `${handle} is not in creators.json`);
    assert.ok(check(style), `${handle}: ${ajv.errorsText(check.errors)}`);
    assert.equal(style.owner, idOf('profile', [creator.platform, handle]));
    assert.equal(style.id, idOf('style', [style.owner, style.made.by.version]));
  }
});
