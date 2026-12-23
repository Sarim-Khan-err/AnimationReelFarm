// The files of a pack. The ones made of text open on the page. The rest are downloads, also kinds that are newer than
// this page.
import { openGuide } from '../conductor.js';
import { $, copy, element, still } from './page.js';

const ABOUT = {
  skill: 'Give this file to an AI assistant, and it writes and makes videos in this style.',
  design: 'Where things go in the frame, and how big the words are.',
  look: 'Colours, light, texture and motion.',
  videos: 'The videos to match, by the creators themselves.',
  accounts: 'The creators in this style.',
  style: 'Every value in one file, for programs.',
};
const FIRST = Object.keys(ABOUT);

export function startGuides({ files, name }) {
  const guides = files
    .filter((file) => /\.(md|json)$/.test(file.path))
    .sort((a, b) => (FIRST.indexOf(a.kind) + 1 || 99) - (FIRST.indexOf(b.kind) + 1 || 99));
  const others = files.filter((file) => !guides.includes(file) && !['art', 'film', 'small'].includes(file.kind));
  const panel = $('#guide');
  const text = $('#text');
  let open;

  const tabs = guides.map((file, i) => {
    const tab = element('button', { id: `tab-${i}`, onclick: () => choose(i) }, file.path);
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', 'guide');
    return tab;
  });
  $('#tabs').append(...tabs);

  // Puts the highlight behind the open file. The first time and after a resize it jumps, and otherwise it slides.
  function point() {
    const { offsetLeft: x, offsetTop: y, offsetWidth: w, offsetHeight: h } = tabs[guides.indexOf(open)];
    for (const [name, value] of Object.entries({ x, y, w, h })) $('#tabs').style.setProperty(`--${name}`, `${value}px`);
  }
  new ResizeObserver(() => {
    $('#tabs').classList.remove('moves');
    point();
    requestAnimationFrame(() => $('#tabs').classList.add('moves'));
  }).observe($('#tabs'));

  async function choose(i) {
    const file = (open = guides[i]);
    tabs.forEach((tab, n) => {
      tab.setAttribute('aria-selected', String(n === i));
      tab.tabIndex = n === i ? 0 : -1;
    });
    point();
    panel.setAttribute('aria-labelledby', tabs[i].id);
    $('#guide-about').textContent = ABOUT[file.kind] ?? '';
    $('#copy').textContent = 'Copy';
    Object.assign($('#download'), { href: file.url, download: `${name}-${file.path.replaceAll('/', '-')}` });
    try {
      file.text ??= await openGuide({ url: file.url });
      if (open === file) text.textContent = file.text;
    } catch (error) {
      console.error(error);
      if (open === file) text.textContent = "This file didn't load. Select it again to retry.";
    }
    if (open !== file) return;
    text.scrollTop = 0;
    if (!still.matches)
      text.animate([{ opacity: 0, transform: 'translateY(8px)' }, {}], { duration: 260, easing: 'ease-out' });
  }
  // One stop for the Tab key. The arrow keys move between the files.
  $('#tabs').addEventListener('keydown', (e) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const next = (guides.indexOf(open) + step + guides.length) % guides.length;
    choose(next);
    tabs[next].focus();
  });
  $('#copy').addEventListener('click', async () => {
    $('#copy').textContent = open.text && (await copy(open.text)) ? 'Copied' : "Couldn't copy";
  });

  $('#others').hidden = !others.length;
  $('#others').append(
    ...others.map((file) => element('li', {}, element('a', { href: file.url, download: '' }, file.path))),
  );
  choose(0);
}
