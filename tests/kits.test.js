// Every category has a kit that follows factory/KITS.md, and everything in it may be passed on.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { checkKit } from '../factory/check-kit.js';
import { kitOf } from '../factory/kit.js';

const HAND = path.resolve(import.meta.dirname, '../factory/by-hand');

for (const name of fs.readdirSync(HAND))
  test(`the kit of ${name} is complete`, () => {
    assert.deepEqual(checkKit(path.join(HAND, name, 'kit')), []);
    const files = kitOf(path.join(HAND, name)).map((file) => file.path);
    for (const file of files) assert.match(file, /^[A-Za-z0-9@+_.-]+(\/[A-Za-z0-9@+_.-]+)*$/);
    assert.ok(files.length < 1000);
  });
