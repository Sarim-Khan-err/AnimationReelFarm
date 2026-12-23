// Job: turn what the other stations know into the files that the site reads.
// In:  { number, at, categories: [{ category, style, screenshots: [{ path, shows, from, data }], samples }], profiles, hash, idOf }
//      samples: how many videos are in the category
//      profiles: [{ id, platform, handle, name, url, links, places: [{ category, share, confidence }], followers, growth, sample }]
//      The last three may be missing. sample marks an invented creator
//      hash(data) => sha256 in hex   idOf(kind, parts) => ID. Both come from outside, so this station knows no other file
// Out: [{ path, data }], the whole catalog
// Lookup files join when there are more creators than the front page holds. See docs/architecture.md
import { guides } from './guides.js';
import { zip } from './zip.js';

export const VERSION = '0.2.0';
const ON_A_PAGE = 100;
const ON_THE_FRONT = 100;

const json = (value) => Buffer.from(JSON.stringify(value, null, 2) + '\n');
const folder = (id) => `${id.slice(3, 5)}/${id.slice(5, 7)}/${id}`;
const real = (accounts) => accounts.filter((account) => !account.sample).length;
// JSON leaves out the ones that are missing.
const who = ({ id, platform, handle, name, followers, growth, sample }) => ({
  id,
  platform,
  handle,
  name,
  followers,
  growth,
  sample,
});

function pack({ number, hash, idOf, category, style, screenshots, accounts }) {
  const facts = ({ path, data }) => ({ path, bytes: data.length, sha256: hash(data) });
  const contents = [
    { path: 'style.json', kind: 'style', data: json(style) },
    // A pack leaves the site, where nothing would say that a creator is invented.
    ...Object.entries(guides({ style, category, accounts: accounts.filter((account) => !account.sample) })).map(
      ([path, text]) => ({
        path,
        kind: path.split('.')[0].toLowerCase(),
        data: Buffer.from(text),
      }),
    ),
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
      counts: { profiles: real(accounts), samples },
      children,
      profiles: best
        .slice(page * ON_A_PAGE, (page + 1) * ON_A_PAGE)
        .map((account) => ({ ...who(account), url: account.url, confidence: account.confidence })),
      page,
      more: page < pages - 1,
    }),
  }));
}

// The page of one creator. It borrows the pack of the main category until the creator has one.
function card({ number, profile, placed }) {
  const places = [...profile.places].sort((a, b) => b.share - a.share);
  return {
    path: `cards/${folder(profile.id)}.json`,
    data: json({
      schema: 'card/1',
      release: number,
      profile: { ...who(profile), url: profile.url },
      categories: places.map(({ category, share, confidence }) => ({
        id: category,
        name: placed.get(category).category.name,
        share,
        confidence,
      })),
      pack: { id: placed.get(places[0].category).packId, from: 'category' },
      links: profile.links,
    }),
  };
}

const coloursOf = ({ style }) => style.look.colours.map((colour) => colour.value).slice(0, 8);
function front({ number, entries, profiles, placed }) {
  const top = entries
    .filter(({ category }) => category.parent === null)
    .sort((a, b) => b.accounts.length - a.accounts.length || (a.category.name < b.category.name ? -1 : 1));
  const rising = [...profiles].sort((a, b) => (b.growth ?? -1) - (a.growth ?? -1));
  return {
    path: 'front.json',
    data: json({
      schema: 'front/1',
      release: number,
      counts: { categories: entries.length, profiles: real(profiles) },
      categories: top.slice(0, ON_THE_FRONT).map((entry) => ({
        id: entry.category.id,
        name: entry.category.name,
        about: entry.category.about,
        pack: entry.packId,
        profiles: real(entry.accounts),
        seconds: { min: entry.style.story.seconds.min, max: entry.style.story.seconds.max },
        colours: coloursOf(entry),
        shots: entry.screenshots.slice(0, 3).map((shot) => shot.path),
      })),
      creators: rising.slice(0, ON_THE_FRONT).map((profile) => {
        const main = placed.get([...profile.places].sort((a, b) => b.share - a.share)[0].category);
        const { id, name } = main.category;
        return { ...who(profile), category: { id, name }, colours: coloursOf(main) };
      }),
    }),
  };
}

const accountsOf = (id, profiles) =>
  profiles.flatMap((profile) =>
    profile.places
      .filter((place) => place.category === id)
      .map(({ share, confidence }) => ({ ...profile, share, confidence })),
  );

export function publish({ number, at, categories, profiles, hash, idOf }) {
  const entries = categories.map((entry) => {
    const accounts = accountsOf(entry.category.id, profiles);
    const made = pack({ number, hash, idOf, ...entry, accounts });
    return { ...entry, accounts, packId: made.id, files: made.files };
  });
  const placed = new Map(entries.map((entry) => [entry.category.id, entry]));
  const childrenOf = (id) =>
    entries
      .filter((entry) => entry.category.parent === id)
      .map(({ category, accounts }) => ({ id: category.id, name: category.name, profiles: real(accounts) }));
  const files = entries.flatMap((entry) => [
    ...entry.files,
    ...shelves({ number, children: childrenOf(entry.category.id), ...entry }),
  ]);
  const first = front({ number, entries, profiles, placed });
  const release = {
    schema: 'release/1',
    id: idOf('release', [number]),
    made: { at, by: { station: 'publish', version: VERSION }, from: categories.map((entry) => entry.style.id) },
    number,
    stations: { publish: { live: VERSION } },
    lookup_depth: 1,
    top: JSON.parse(first.data).categories.map((category) => category.id),
    scores: null,
  };
  return [
    ...files,
    ...profiles.map((profile) => card({ number, profile, placed })),
    first,
    { path: 'release.json', data: json(release) },
  ];
}
