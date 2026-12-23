// Job: turn what the other stations know into the files that the site reads.
// In:  { number, at, categories: [{ category, style, screenshots: [{ path, shows, from, data }], accounts, samples }], hash, idOf }
//      accounts: [{ id, platform, handle, name, url, confidence }]   samples: how many videos are in the category
//      hash(data) => sha256 in hex   idOf(kind, parts) => ID. Both come from outside, so this station knows no other file
// Out: [{ path, data }], the whole catalog
// Cards and lookup files join when the first accounts do. See docs/architecture.md
import { guides } from './guides.js';
import { zip } from './zip.js';

export const VERSION = '0.1.0';
const ON_A_PAGE = 100;

const json = (value) => Buffer.from(JSON.stringify(value, null, 2) + '\n');
const folder = (id) => `${id.slice(3, 5)}/${id.slice(5, 7)}/${id}`;

function pack({ number, hash, idOf, category, style, screenshots, accounts }) {
  const facts = ({ path, data }) => ({ path, bytes: data.length, sha256: hash(data) });
  const contents = [
    { path: 'style.json', kind: 'style', data: json(style) },
    ...Object.entries(guides({ style, category, accounts })).map(([path, text]) => ({
      path,
      kind: path.split('.')[0].toLowerCase(),
      data: Buffer.from(text),
    })),
    ...screenshots.map((shot) => ({ ...shot, kind: 'screenshot' })),
  ];
  const files = contents.map(({ data, ...about }) => ({ ...about, ...facts({ path: about.path, data }) }));
  const id = idOf('pack', [category.id, ...files.map((file) => file.sha256).sort()]);
  const all = { path: 'pack.zip', data: zip(contents) };
  const list = { schema: 'pack/1', release: number, id, owner: category.id, style: style.id, files, zip: facts(all) };
  const home = `packs/${folder(id)}`;
  return {
    id,
    files: [...contents, all, { path: 'pack.json', data: json(list) }].map(({ path, data }) => ({
      path: `${home}/${path}`,
      data,
    })),
  };
}

function shelves({ number, packId, category, children, accounts, samples }) {
  const { id, name, about, parent } = category;
  const best = [...accounts].sort((a, b) => b.confidence - a.confidence);
  const pages = Math.max(1, Math.ceil(best.length / ON_A_PAGE));
  return Array.from({ length: pages }, (_, page) => ({
    path: `shelves/${folder(id)}/${page}.json`,
    data: json({
      schema: 'shelf/1',
      release: number,
      category: { id, name, about, parent, pack: packId },
      counts: { profiles: accounts.length, samples },
      children,
      profiles: best
        .slice(page * ON_A_PAGE, (page + 1) * ON_A_PAGE)
        .map(({ id, platform, handle, name, url, confidence }) => ({ id, platform, handle, name, url, confidence })),
      page,
      more: page < pages - 1,
    }),
  }));
}

export function publish({ number, at, categories, hash, idOf }) {
  const childrenOf = (id) =>
    categories
      .filter((entry) => entry.category.parent === id)
      .map(({ category, accounts }) => ({ id: category.id, name: category.name, profiles: accounts.length }));
  const files = categories.flatMap((entry) => {
    const made = pack({ number, hash, idOf, ...entry });
    return [...made.files, ...shelves({ number, packId: made.id, children: childrenOf(entry.category.id), ...entry })];
  });
  const release = {
    schema: 'release/1',
    id: idOf('release', [number]),
    made: { at, by: { station: 'publish', version: VERSION }, from: categories.map((entry) => entry.style.id) },
    number,
    stations: { publish: { live: VERSION } },
    lookup_depth: 1,
    top: categories.filter((entry) => entry.category.parent === null).map((entry) => entry.category.id),
    scores: null,
  };
  return [...files, { path: 'release.json', data: json(release) }];
}
