// What the tests of the directory share.
import fs from 'node:fs';
import path from 'node:path';

const front = path.resolve(import.meta.dirname, '../dist/catalog/front.json');

// The address of the page of a category or a creator. The build writes the file just before the tests start.
export function addressOf(name) {
  const { categories, creators } = JSON.parse(fs.readFileSync(front, 'utf8'));
  for (const [page, items] of Object.entries({ category: categories, creator: creators }))
    for (const item of items) if (item.name === name) return `/${page}.html?id=${item.id}`;
  throw new Error(`${name} is not in the directory`);
}

export async function open(page, address) {
  await page.goto(address);
  await page.waitForFunction(() => window.ready);
}
export function watch(page) {
  const issues = [];
  // Under Playwright, Chrome sometimes skips the fade between two pages and says so. By itself, it never does.
  const skipped = 'Transition was aborted because of invalid state. ViewTransition opt-in disabled';
  page.on('pageerror', (error) => error.message !== skipped && issues.push(error.message));
  page.on('console', (message) => message.type() === 'error' && issues.push(message.text()));
  return issues;
}
