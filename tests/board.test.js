import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { carryPictures, checkBoard, linesOf, planScenes } from '../src/modules/plan/index.js';
import { timeLines, trimToLimit } from '../src/modules/timing/index.js';

const pictures = JSON.parse(fs.readFileSync(new URL('../src/modules/pictures/pictures.json', import.meta.url)));
const vocabulary = Object.fromEntries(Object.entries(pictures).map(([name, p]) => [name, p.tags]));
const plan = (script) => planScenes({ script, vocabulary });
function board(script = 'Coffee has a fake key. It jams the lock.') {
  const { scenes, ...rest } = plan(script);
  const timing = timeLines({ lines: scenes.map((s) => s.line) });
  return { ...rest, duration: timing.duration, scenes: scenes.map((s, i) => ({ ...s, ...timing.scenes[i] })) };
}
const change = (edit) => {
  const b = structuredClone(board());
  edit(b, b.scenes[0]);
  return b;
};

test('a storyboard made by the app passes the check unchanged', () => {
  const made = board();
  assert.deepEqual(checkBoard(made), { ok: true, board: made });
});

test('unknown fields are dropped', () => {
  const extra = change((b, s) => {
    b.owner = 'x';
    s.script = 'x';
    s.actors[0].hat = 'x';
    s.props[0].onclick = 'x';
    s.words[0].html = 'x';
  });
  assert.deepEqual(checkBoard(extra).board, board());
});

test('every value outside the allowed list is refused, with a reason', () => {
  const wrong = {
    'not an object': () => null,
    'another version': () => change((b) => (b.version = 2)),
    'no scenes': () => change((b) => (b.scenes = [])),
    '41 scenes': () => change((b, s) => (b.scenes = Array(41).fill(s))),
    'a title that is not text': () => change((b) => (b.title = {})),
    'longer than 180 seconds': () => change((b) => (b.duration = 181)),
    'a duration that is not a number': () => change((b) => (b.duration = NaN)),
    'a line that is not text': () => change((b, s) => (s.line = 7)),
    'more than 4,000 characters': () => change((b, s) => (s.line = 'a'.repeat(4001))),
    'an unknown place': () => change((b, s) => (s.setting = 'moon')),
    'no actor': () => change((b, s) => (s.actors = [])),
    'two actors': () => change((b, s) => s.actors.push(s.actors[0])),
    'an unknown pose': () => change((b, s) => (s.actors[0].pose = 'fly')),
    'an unknown emotion': () => change((b, s) => (s.actors[0].emotion = 'bored')),
    'an actor in the air': () => change((b, s) => (s.actors[0].at = 'top')),
    'three pictures': () => change((b, s) => (s.props = Array(3).fill(s.props[0]))),
    'a picture name with code in it': () => change((b, s) => (s.props[0].icon = '<b>')),
    'an unknown spot': () => change((b, s) => (s.props[0].at = 'behind')),
    'an unknown size': () => change((b, s) => (s.props[0].size = 'xl')),
    'an unknown motion': () => change((b, s) => (s.props[0].motion = 'spin')),
    'a word with no time': () => change((b, s) => delete s.words[0].start),
    'a scene with no length': () => change((b, s) => (s.dur = 0)),
    'a scene past the end': () => change((b, s) => (s.start = 500)),
  };
  for (const [name, make] of Object.entries(wrong)) {
    const answer = checkBoard(make());
    assert.equal(answer.ok, false, name);
    assert.ok(answer.reason.length > 5, name);
  }
});

test('whole scenes are kept up to the limit, and at least one', () => {
  const scenes = [{ dur: 100 }, { dur: 70 }, { dur: 20 }, { dur: 5 }];
  assert.deepEqual(trimToLimit({ scenes, seconds: 180 }), { keep: 2, dropped: 2 });
  assert.deepEqual(trimToLimit({ scenes, seconds: 195 }), { keep: 4, dropped: 0 });
  assert.deepEqual(trimToLimit({ scenes, seconds: 10 }), { keep: 1, dropped: 3 });
});

test('a script of 400 sentences is counted in full and cut to 180 seconds', () => {
  const lines = linesOf('The dog ran all the way home because it was very hungry. '.repeat(400));
  assert.equal(lines.length, 400);
  const timed = timeLines({ lines });
  const { keep, dropped } = trimToLimit({ scenes: timed.scenes, seconds: 180 });
  assert.ok(timed.scenes[keep - 1].start + timed.scenes[keep - 1].dur <= 180);
  assert.ok(dropped > 0);
  assert.equal(keep + dropped, 400);
});

test('a sentence that is too long for one scene becomes several, with no word lost', () => {
  for (const long of ['word '.repeat(700).trim(), 'one, two and three, '.repeat(40).trim(), 'x'.repeat(1500)]) {
    const lines = linesOf(long);
    assert.ok(lines.length > 1);
    for (const line of lines) assert.ok(line.length <= 240, `${line.length} characters`);
    assert.equal(lines.join('').replace(/\s/g, ''), long.replace(/\s/g, ''));
  }
});

test('when the words change, lines that stayed the same keep their pictures', () => {
  const oldScenes = plan('Coffee has a fake key. The dog ran home. The cat slept.').scenes;
  oldScenes[1].props = [{ icon: 'rocket', at: 'right', size: 'l', motion: 'pop' }];
  const newScenes = plan('Tea has a real key. The dog ran home. A new line. The cat slept.').scenes;
  const scenes = carryPictures({ oldScenes, newScenes });
  assert.equal(scenes[1].props[0].icon, 'rocket');
  assert.deepEqual(scenes[0], newScenes[0]);
  assert.deepEqual(scenes[2], newScenes[2]);
  scenes[1].props[0].icon = 'cat';
  assert.equal(oldScenes[1].props[0].icon, 'rocket', 'the old scenes are not touched');
});

test('two equal lines each keep their own picture', () => {
  const oldScenes = plan('Go home. Go home.').scenes;
  oldScenes[0].props = [{ icon: 'cat', at: 'right', size: 'l', motion: 'pop' }];
  oldScenes[1].props = [{ icon: 'dog', at: 'right', size: 'l', motion: 'pop' }];
  const icons = carryPictures({ oldScenes, newScenes: plan('Go home. Go home.').scenes }).map((s) => s.props[0].icon);
  assert.deepEqual(icons, ['cat', 'dog']);
});
