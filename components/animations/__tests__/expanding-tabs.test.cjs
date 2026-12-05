const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loader } = require('../../../scripts/test-support/load-ts.cjs');
const { expandingTabGeometry } = loader()('components/expandingTabGeometry.ts');
test('expanding tabs preserve row width for every frame without changing label measurement', () => {
  for (const count of [2, 3]) for (const width of [180, 228, 301, 600]) {
    for (let position = 0; position <= count - 1; position += 0.125) {
      const cells = Array.from({ length: count }, (_, index) => expandingTabGeometry(width, count, position, index));
      const total = cells.reduce((sum, cell) => sum + cell.width, 0) + 6 * (count - 1);
      assert.ok(Math.abs(total - width) < 0.00001);
      cells.forEach((cell, i) => {
        assert.ok(cell.width >= 0);
        assert.equal(cell.labelWidth, expandingTabGeometry(width, count, i, i).labelWidth);
        if (i) assert.ok(Math.abs(cell.left - cells[i - 1].left - cells[i - 1].width - 6) < 0.00001);
      });
    }
  }
});
