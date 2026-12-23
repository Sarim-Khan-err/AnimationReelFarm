// Job: give every record an ID that comes from what the record is about.
// In:  a kind and the parts that make the record unique   Out: 'pr_' and 26 characters
// The same account always gets the same ID, on any computer, so workers never have to ask each other for one.
// 128 bits keeps a clash unlikely past a trillion records.
import { createHash } from 'node:crypto';

const PREFIX = {
  creator: 'cr', // [first profile]
  profile: 'pr', // [platform, the platform's account ID]
  sample: 'sa', // [platform, the platform's video ID]
  fingerprint: 'fp', // [sample, version of measure]
  category: 'ct', // [first sample]
  membership: 'mb', // [profile, version of group]
  style: 'st', // [owner, version of describe]
  pack: 'pk', // [owner, the sha256 of every file, sorted]
  release: 'rl', // [number]
};
const LETTERS = 'abcdefghijklmnopqrstuvwxyz234567';

function code(parts) {
  // JSON keeps ['a', 'bc'] and ['ab', 'c'] apart.
  const bytes = createHash('sha256')
    .update(JSON.stringify(parts.map(String)))
    .digest()
    .subarray(0, 16);
  const bits = [...bytes].map((byte) => byte.toString(2).padStart(8, '0')).join('');
  return bits
    .match(/.{1,5}/g)
    .map((five) => LETTERS[parseInt(five.padEnd(5, '0'), 2)])
    .join('');
}

export function idOf(kind, parts) {
  if (!Object.hasOwn(PREFIX, kind)) throw new Error(`Unknown kind of record: ${kind}`);
  return `${PREFIX[kind]}_${code([kind, ...parts])}`;
}

// The lookup file that holds a handle. A longer part makes more, smaller files.
export const lookupPart = ({ platform, handle, depth }) =>
  code(['lookup', platform, handle.toLowerCase()]).slice(0, depth);
