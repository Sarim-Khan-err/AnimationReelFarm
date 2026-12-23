// Small helpers that every part of the page uses.
import { pathsOf } from '../conductor.js';

export const PAGES = import.meta.env.MODE === 'pages' || import.meta.env.MODE === 'github';
export const $ = (selector, from = document) => from.querySelector(selector);
export const still = matchMedia('(prefers-reduced-motion: reduce)');
export const wait = (ms) => new Promise((done) => setTimeout(done, ms));

// Which screen is showing: 'write', 'making' or 'done'. The stylesheet does the rest.
export const screen = () => document.body.dataset.state;
export function show(name) {
  document.body.dataset.state = name;
  document.dispatchEvent(new Event('reelscreen'));
  if (name === 'making') $('#say').focus({ preventScroll: true });
}

// Announce the start and each new quarter, even if a fast job skips over an exact percentage.
export function announceProgress(label, fraction) {
  const status = $('#heard');
  const text = `${label} ${Math.floor(fraction * 4) * 25}%`;
  if (fraction < 1 && status.textContent !== text) status.textContent = text;
}

// element('button', { className: 'pic', onclick }, 'Change')   words go in as text, never as HTML
export function element(tag, props = {}, ...children) {
  const made = Object.assign(document.createElement(tag), tag === 'button' ? { type: 'button' } : {}, props);
  made.append(...children);
  return made;
}

// Signs for buttons, from Tabler Icons like the pictures in the reels.
const SIGNS = {
  download: ['M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2 -2v-2', 'M7 11l5 5l5 -5', 'M12 4l0 12'],
  link: [
    'M9 15l6 -6',
    'M11 6l.463 -.536a5 5 0 0 1 7.071 7.072l-.534 .464',
    'M13 18l-.397 .534a5.068 5.068 0 0 1 -7.127 0a4.972 4.972 0 0 1 0 -7.071l.524 -.463',
  ],
  share: ['M13 4v4c-6.575 1.028 -9.02 6.788 -10 12c-.037 .206 5.384 -5.962 10 -6v4l8 -7l-8 -7'],
  plus: ['M12 5l0 14', 'M5 12l14 0'],
  check: ['M5 12l5 5l10 -10'],
  bookmark: ['M18 7v14l-6 -4l-6 4v-14a4 4 0 0 1 4 -4h4a4 4 0 0 1 4 4'],
};

export function icon(name) {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  for (const d of SIGNS[name] ?? pathsOf(name)) {
    const path = document.createElementNS(NS, 'path');
    path.setAttribute('d', d);
    svg.append(path);
  }
  return svg;
}

// Gives a button its words, with a sign in front of them when there is a name for one.
export function face(button, text, sign) {
  button.replaceChildren(...(sign ? [icon(sign)] : []), text);
}

// Opens a dialog that closes with its Close button, with Escape, or with a click beside it.
export function openDialog(dialog) {
  if (!dialog.dataset.ready) {
    dialog.dataset.ready = 'yes';
    $('.close', dialog).addEventListener('click', () => dialog.close());
    dialog.addEventListener('pointerdown', (e) => {
      const { left, right, top, bottom } = dialog.getBoundingClientRect();
      const inside = e.clientX >= left && e.clientX <= right && e.clientY >= top && e.clientY <= bottom;
      if (e.target === dialog && !inside) dialog.close();
    });
  }
  dialog.showModal();
}

// Copies text, also in browsers that refuse the usual way. Answers whether it worked.
export async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const field = element('textarea', { value: text, readOnly: true, className: 'offscreen' });
    (document.querySelector('dialog[open]') ?? document.body).append(field);
    const before = document.activeElement;
    field.select();
    const worked = document.execCommand('copy');
    field.remove();
    before?.focus({ preventScroll: true });
    return worked;
  }
}
