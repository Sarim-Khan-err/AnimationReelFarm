// The list beside the reel: each line with its pictures, and the search that swaps them.
import * as reel from '../conductor.js';
import { $, element, icon } from './page.js';

const plain = (name) => name.replaceAll('-', ' ');

// propsOf answers the pictures that a scene has right now. The rows are drawn again only after new art has loaded.
export function startScenes({ onJump, onPicture, propsOf }) {
  const list = $('#scenes');
  let shown = -1;
  let history;

  function fill({ board, pictures, focus }) {
    if (!focus) history = board.scenes.map(() => ({ undo: [], redo: [] }));
    const restore = focus && list.contains(document.activeElement);
    shown = -1;
    list.replaceChildren(
      ...board.scenes.map((scene, i) => {
        const line = element('button', { className: 'line', dir: 'auto', onclick: () => onJump(i) }, scene.line);
        const item = element('li', {}, line);
        if (!pictures) return item;
        const row = element('div', { className: 'pics' });
        scene.props.forEach((p, slot) => {
          const change = element('button', { className: 'pic' }, icon(p.icon), 'Change');
          change.setAttribute('aria-label', `Change the ${plain(p.icon)} picture`);
          change.addEventListener('click', () => search(item, i, slot));
          row.append(change);
        });
        if (scene.props.length < 2) {
          const add = element('button', { className: 'pic' }, icon('plus'), 'Add a picture');
          add.addEventListener('click', () => search(item, i, scene.props.length));
          row.append(add);
        }
        const { undo, redo } = history[i];
        function action(name, from, to) {
          if (!from.length) return;
          const button = element('button', { className: 'link' }, name);
          button.setAttribute('aria-label', `${name} picture change in scene ${i + 1}`);
          button.onclick = () => {
            if (!from.length) return;
            const { slot, restore } = from.pop();
            to.push({ slot, restore: propsOf(i) });
            onPicture(i, { slot, restore });
          };
          row.append(button);
        }
        action('Undo', undo, redo);
        action('Redo', redo, undo);
        item.append(row);
        return item;
      }),
    );
    if (restore) list.children[focus[0]]?.querySelectorAll('.pic')[focus[1]]?.focus();
  }

  function search(item, scene, slot) {
    $('.find')?.remove();
    const field = element('input', { type: 'search', placeholder: 'Search pictures, like rocket or dog' });
    field.setAttribute('aria-label', 'Search pictures');
    const hits = element('div', { className: 'hits' });
    const look = () => {
      const names = reel.searchPictures({ text: field.value });
      hits.replaceChildren(
        ...names.map((name) => {
          const hit = element('button', { title: plain(name) }, icon(name));
          hit.setAttribute('aria-label', plain(name));
          hit.onclick = () => {
            const props = propsOf(scene);
            if (props[slot]?.icon !== name) {
              const { undo, redo } = history[scene];
              undo.push({ slot, restore: props });
              if (undo.length > 20) undo.shift();
              redo.length = 0;
            }
            onPicture(scene, { slot, icon: name });
          };
          return hit;
        }),
      );
      if (!names.length) hits.textContent = 'No picture for that word. Try a simpler one.';
    };
    field.addEventListener('input', look);
    const find = element('div', { className: 'find' }, field, hits);
    find.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      find.remove();
      item.querySelectorAll('.pic')[slot].focus();
    });
    item.append(find);
    look();
    field.focus();
  }

  return {
    fill,
    // Keep a picture search open while speech changes the timings of the scene buttons.
    retime(count) {
      const focused = list.contains(document.activeElement);
      while (list.children.length > count) list.lastElementChild.remove();
      if (focused && !list.contains(document.activeElement)) list.lastElementChild?.querySelector('.line').focus();
    },
    // Marks the line that is being spoken.
    mark(i) {
      if (i === shown) return;
      list.children[shown]?.classList.remove('on');
      list.children[i]?.classList.add('on');
      shown = i;
    },
  };
}

export function startLooks(LOOKS, change) {
  const swap = new Map(
    LOOKS.map(({ id, name }) => {
      const button = element('button', { onclick: () => change(id) }, name);
      $('#swap').append(button);
      return [id, button];
    }),
  );
  return (id) => {
    for (const [name, button] of swap) button.setAttribute('aria-pressed', String(name === id));
  };
}
