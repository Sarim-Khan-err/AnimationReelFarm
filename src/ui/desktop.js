// "Set it up on my computer": the way from the website to the same video in the app on somebody's own computer.
import * as reel from '../conductor.js';
import { $, PAGES, copy } from './page.js';
import { boardOf } from './tiles.js';

const APP = 'http://localhost:4321/'; // where local/server.mjs starts

export function startDesktop({ box, source }) {
  if (!PAGES) return;
  const way = $('#open-there');
  $('#copyall').addEventListener('click', async (e) => {
    if (await copy($('#command').textContent.trim().replace(/\s+/g, ' '))) e.target.textContent = 'Copied';
  });
  // The words travel in the part of the address after #, which a browser sends to nobody.
  way.addEventListener('click', async (e) => {
    e.preventDefault();
    const { script, look } = box;
    const words = script ? await reel.startLink({ script, look }) : '';
    open(new URL(boardOf(source.shown) + words, APP), '_blank', 'noopener');
  });
}
