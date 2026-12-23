// What the tests of the directory share.
import fs from 'node:fs';
import path from 'node:path';
import { expect } from '@playwright/test';

const front = path.resolve(import.meta.dirname, '../dist/catalog/front.json');

// The address of the page of a category or a creator. The build writes the file just before the tests start.
export function addressOf(name) {
  const { categories, creators } = JSON.parse(fs.readFileSync(front, 'utf8'));
  for (const [page, items] of Object.entries({ category: categories, creator: creators }))
    for (const item of items) if (item.name === name) return `/${page}.html?id=${item.id}`;
  throw new Error(`${name} is not in the directory`);
}

// The board with a category or creator already chosen. These are the short names of the looks.
const STYLES = {
  Toy: 'Toy worlds',
  Clay: 'Claymation',
  Paper: 'Paper cutouts',
  Cartoon: 'Cartoons',
  Pixel: 'Pixel art',
};
const styleOf = (name) => STYLES[name] ?? name;
export function board(name = 'Toy') {
  const { pathname, searchParams } = new URL(addressOf(styleOf(name)), 'http://localhost');
  return `/editor.html?${pathname.slice(1, -5)}=${searchParams.get('id')}`;
}
export async function choose(page, name) {
  if (await page.locator('#change').isVisible()) await page.locator('#change').click();
  await page.locator('#picker').getByRole('button', { name: 'Categories' }).click();
  await page.getByRole('option', { name: styleOf(name) }).click();
}
export const copies = (page, name) => expect(page.locator('#chosen .row b')).toHaveText(styleOf(name));

// Profiles and videos come from Instagram. The tests get an empty page instead, so they need no network.
export async function open(page, address) {
  await page.route('https://www.instagram.com/**', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<title>Instagram</title>' }),
  );
  await page.goto(address);
  await page.waitForFunction(() => window.ready);
}
export function watch(page) {
  const issues = [];
  page.on('pageerror', (error) => issues.push(error.message));
  page.on('console', (message) => message.type() === 'error' && issues.push(message.text()));
  return issues;
}
