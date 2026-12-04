const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loader } = require('../../../scripts/test-support/load-ts.cjs');
const { studyHeaderWeight, studyFallbackWeight } = loader()('src/study/headerMotion.ts');
test('holding a swipe removes Study headers progressively and reversing restores the same state', () => {
  const weights = position => [0, 1, 2].map(i => studyHeaderWeight(position, 0, i));
  assert.deepEqual(weights(0), [1, 1, 1]);
  const first = weights(0.15);
  assert.ok(first[0] < 1); assert.equal(first[1], 1); assert.equal(first[2], 1);
  const middle = weights(0.4);
  assert.equal(middle[0], 0); assert.ok(middle[1] > 0 && middle[1] < 1); assert.ok(middle[2] > middle[1]);
  const later = weights(0.65);
  assert.equal(later[0], 0); assert.equal(later[1], 0); assert.ok(later[2] > 0);
  assert.deepEqual(weights(1), [0, 0, 0]);
  assert.deepEqual(weights(0.15), first);
  assert.deepEqual(weights(0), [1, 1, 1]);
  assert.equal(studyFallbackWeight(0, 0), 0);
  assert.ok(studyFallbackWeight(1, 0) > 0.99);
});
