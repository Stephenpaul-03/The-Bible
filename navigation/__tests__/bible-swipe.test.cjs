const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loader } = require('../../scripts/test-support/load-ts.cjs');
const { isBibleSectionSwipe, bibleSectionSwipePosition, snapBibleSection } = loader()('navigation/bibleSwipe.ts');
const { clampSwipePosition, snapSwipeIndex } = loader()('navigation/pagerGeometry.ts');
function release(page, section, distance, velocity = 0) {
  return isBibleSectionSwipe(page, section, 2, distance)
    ? { page, section: snapBibleSection(section, 2, distance, velocity, 400) }
    : { page: snapSwipeIndex(clampSwipePosition(page - distance / 400, page), -velocity / 400, page), section };
}
test('forward and reverse swipes traverse Home, Old Testament, New Testament', () => {
  assert.deepEqual(release(1, 0, -300), { page: 2, section: 0 });
  assert.deepEqual(release(2, 0, -300), { page: 2, section: 1 });
  assert.deepEqual(release(2, 1, 300), { page: 2, section: 0 });
  assert.deepEqual(release(2, 0, 300), { page: 1, section: 0 });
});
test('partial testament swipes follow the finger and cancel without leaving Bible', () => {
  assert.equal(bibleSectionSwipePosition(0, 2, -100, 400), 0.25);
  assert.equal(bibleSectionSwipePosition(1, 2, 100, 400), 0.75);
  assert.deepEqual(release(2, 0, -100), { page: 2, section: 0 });
  assert.deepEqual(release(2, 1, 100), { page: 2, section: 1 });
  assert.deepEqual(release(2, 0, -100, -1200), { page: 2, section: 1 });
});
test('section swipes are bounded and never intercept Study or Home', () => {
  assert.equal(isBibleSectionSwipe(1, 1, 2, 300), false);
  assert.equal(isBibleSectionSwipe(0, 0, 2, -300), false);
  assert.equal(isBibleSectionSwipe(2, 0, 0, -300), false);
  assert.deepEqual(release(2, 1, -300), { page: 2, section: 1 });
  assert.equal(snapBibleSection(0, 4, -2000, -5000, 400), 1);
});
