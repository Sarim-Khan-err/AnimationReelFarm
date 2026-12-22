import assert from 'node:assert/strict';
import test from 'node:test';
import * as plan from '../src/modules/plan/index.js';

const vocabulary = { coffee: [], key: [], bandage: [], cat: [], dog: [] };
const sceneFor = (script) => plan.planScenes({ script, vocabulary }).scenes[0];

test('each picture remembers the caption word that picked it, even with numbers and punctuation', () => {
  const scene = sceneFor('3 cats, a cat and a paper cut.');
  assert.deepEqual(
    scene.props.map(({ icon, word }) => [icon, word]),
    [
      ['cat', 1],
      ['bandage', 6],
    ],
  );
});

test('the pictures follow the current voice times, including a swap carried over from another reel', () => {
  const scene = sceneFor('Coffee has a fake key.');
  const changed = plan.putPicture({ scene, index: 0, slot: 1, icon: 'dog' });
  const [kept] = plan.carryPictures({ oldScenes: [changed], newScenes: [scene] });
  const words = [0.15, 0.68, 0.9, 1.3, 2.25].map((start) => ({ start }));
  const at = (words) => plan.cuePictures({ props: kept.props, words, dur: 3 }).map((p) => p.start);
  assert.deepEqual(at(words), [0.15, 2.25]);
  words[4].start = 1.8;
  assert.deepEqual(at(words), [0.15, 1.8]);
  assert.equal(kept.props[1].icon, 'dog');
});

test('added pictures and very short recordings keep both entrances inside the scene', () => {
  const props = [{ icon: 'cat' }, { icon: 'dog' }];
  const [first, next] = plan.cuePictures({ props, words: [], dur: 0.4 });
  assert.ok(first.start >= 0 && first.start < next.start && next.start < 0.4);
});
