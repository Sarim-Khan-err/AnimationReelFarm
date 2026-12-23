// The folders under the guides. A folder opens with a click, and what is in it is only drawn then.
import { element } from './page.js';

const byName = ([a], [b]) => a.localeCompare(b, 'en');

// In: files, each with a path, and onOpen(file)   Out: { mark(file) }, which shows the open one
export function startTree({ box, files, onOpen }) {
  box.hidden = !files.length;
  const buttons = new Map();
  let marked;

  function grow(entries) {
    const folders = new Map();
    const here = [];
    for (const [path, file] of entries) {
      const at = path.indexOf('/');
      if (at < 0) here.push([path, file]);
      else {
        const name = path.slice(0, at);
        folders.set(name, [...(folders.get(name) ?? []), [path.slice(at + 1), file]]);
      }
    }
    return [
      ...[...folders].sort(byName).map(([name, inside]) => {
        const list = element('ul', {});
        const folder = element('details', {}, element('summary', {}, name), list);
        folder.addEventListener('toggle', () => list.append(...grow(inside)), { once: true });
        return element('li', {}, folder);
      }),
      ...here.sort(byName).map(([name, file]) => {
        const button = element('button', { type: 'button', title: file.path }, name);
        button.addEventListener('click', () => onOpen(file));
        buttons.set(file, button);
        return element('li', {}, button);
      }),
    ];
  }
  box.append(...grow(files.map((file) => [file.path, file])));

  return {
    mark(file) {
      marked?.removeAttribute('aria-current');
      marked = buttons.get(file);
      marked?.setAttribute('aria-current', 'true');
    },
  };
}
