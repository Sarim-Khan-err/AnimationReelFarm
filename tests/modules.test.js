// Keeps the modules separate. Each folder in src/modules/ does one job and imports nothing from the others.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const root = path.resolve(import.meta.dirname, '..');
const modules = path.join(root, 'src/modules');
const importsOf = (file) =>
  [...fs.readFileSync(file, 'utf8').matchAll(/(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g)].map((m) => m[1]);

test('a module never imports another module, the conductor or the page', () => {
  for (const name of fs.readdirSync(modules)) {
    const home = path.join(modules, name);
    for (const file of fs.readdirSync(home, { recursive: true }).filter((f) => f.endsWith('.js'))) {
      for (const target of importsOf(path.join(home, file)).filter((t) => t.startsWith('.'))) {
        const full = path.resolve(home, path.dirname(file), target);
        assert.ok(full.startsWith(home + path.sep), `${name}/${file} reaches outside its folder: ${target}`);
      }
    }
  }
});

test('the page talks only to the conductor', () => {
  const ui = path.join(root, 'src/ui');
  const local = (file) => importsOf(file).filter((t) => t.startsWith('.'));
  for (const name of fs.readdirSync(ui))
    for (const target of local(path.join(ui, name)))
      assert.ok(target === '../conductor.js' || /^\.\/[\w-]+\.js$/.test(target), `ui/${name} imports ${target}`);
  for (const start of ['main.js', 'home.js', 'browse.js', 'category.js', 'creator.js'])
    for (const target of local(path.join(root, 'src', start)))
      assert.ok(/^\.\/ui\/[\w-]+\.js$/.test(target), `${start} imports ${target}`);
});

test('a station of the factory imports only files in its own folder', () => {
  const factory = path.join(root, 'factory');
  const stations = fs.readdirSync(factory, { withFileTypes: true }).filter((entry) => entry.isDirectory());
  for (const { name } of stations)
    for (const file of fs.readdirSync(path.join(factory, name)).filter((f) => f.endsWith('.js')))
      for (const target of importsOf(path.join(factory, name, file)))
        assert.ok(/^(node:|\.\/[\w-]+\.js$)/.test(target), `${name}/${file} imports ${target}`);
});

// The word list is data, not code.
test('files stay short, apart from the drawing code', () => {
  const long = fs
    .readdirSync(path.join(root, 'src'), { recursive: true })
    .filter((f) => f.endsWith('.js') && !f.includes(`draw${path.sep}`) && !f.endsWith('words.js'))
    .filter((f) => fs.readFileSync(path.join(root, 'src', f), 'utf8').split('\n').length > 310);
  assert.deepEqual(long, []);
});

// A colour that stands anywhere else would stay the same when somebody switches between light and dark.
test('every colour comes from the two design files, and both have the same names', () => {
  const read = (file) => fs.readFileSync(path.join(root, 'src', file), 'utf8');
  const names = (file) => [...read(file).matchAll(/^\s*(--[\w-]+):/gm)].map((found) => found[1]).sort();
  const dark = names('design/dark.css');
  assert.deepEqual(
    dark.filter((name) => !names('design/light.css').includes(name)),
    [],
  );
  assert.ok(dark.length > 20);
  for (const file of fs.readdirSync(path.join(root, 'src')).filter((name) => name.endsWith('.css'))) {
    const rest = read(file)
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/^\s*(-webkit-)?mask: .*$/gm, ''); // a mask uses black for what stays
    assert.deepEqual(rest.match(/#[0-9a-f]{3,8}\b(?=[^{]*;)|\b(?:rgb|hsl)a?\([^)]*\)/gi) ?? [], [], file);
  }
});
