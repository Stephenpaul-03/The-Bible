const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loader } = require('../../../scripts/test-support/load-ts.cjs');
const { menuExitDuration, menuExitWindow } = loader()('components/menuMotion.ts');
test('menu options leave in reverse entrance order within the retained menu lifetime', () => {
  for (const nearest of [0, 5]) {
    const windows = Array.from({ length: 6 }, (_, i) => menuExitWindow(i, nearest, 6));
    const farthest = nearest === 0 ? 5 : 0;
    assert.equal(windows[farthest].start, 0);
    assert.ok(windows[nearest].start > windows[farthest].start);
    assert.equal(windows[nearest].end, 1);
    for (const window of windows) assert.ok(window.start >= 0 && window.start < window.end && window.end <= 1);
  }
  assert.equal(menuExitDuration(1), 120);
  assert.ok(menuExitDuration(100) <= 264);
});
