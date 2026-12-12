const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loader } = require('../../../scripts/test-support/load-ts.cjs');
const glyphs = require('@expo/vector-icons/build/vendor/react-native-vector-icons/glyphmaps/MaterialCommunityIcons.json');
const load = loader();
const { STANDARD_BOOK_IDS } = load('src/bible/parsers/bookIds.ts');
const { bookPresentation } = load('src/bible/bookPresentation.ts');
const { assignBibleIcons, bibleIconChoices } = load('src/bible/bibleIcons.ts');
const { defaultPersonal, restorePersonal } = load('src/bible/personal.ts');
test('every standard book has a supported icon and its own chapter-picker subtitle', () => {
  for (const id of STANDARD_BOOK_IDS) {
    const item = bookPresentation(id, 'Old Testament');
    assert.ok(Object.hasOwn(glyphs, item.icon), `${id}: ${item.icon}`);
    assert.notEqual(item.subtitle, 'Old Testament', id);
    assert.notEqual(item.subtitle, 'Select a Chapter', id);
  }
  assert.equal(bookPresentation('CUSTOM', 'Custom Section').subtitle, 'Custom Section');
});
test('Bible icon choices use glyphs actually shipped with the application', () => {
  for (const { icon } of bibleIconChoices) assert.ok(Object.hasOwn(glyphs, icon), icon);
});
test('new imports use available icons and preserve chosen icons for existing translations', () => {
  const ids = ['web', 'kjv', 'asv'];
  const saved = { kjv: 'star-outline' };
  const icons = assignBibleIcons(ids, saved);
  assert.equal(icons.kjv, saved.kjv);
  assert.equal(new Set(ids.map(id => icons[id])).size, ids.length);
  assert.strictEqual(assignBibleIcons(ids, icons), icons);
  const next = assignBibleIcons([...ids, 'new'], icons);
  assert.equal(new Set(Object.values(next)).size, 4);
  for (const id of ids) assert.equal(next[id], icons[id]);
});
test('all reader font choices survive restart and unknown values fall back safely', () => {
  for (const font of ['serif', 'system', 'classic', 'mono']) {
    assert.equal(restorePersonal(JSON.stringify({ ...defaultPersonal, preferences: { ...defaultPersonal.preferences, font } })).preferences.font, font);
  }
  assert.equal(restorePersonal(JSON.stringify({ ...defaultPersonal, preferences: { font: 'sans' } })).preferences.font, 'system');
  assert.equal(restorePersonal(JSON.stringify({ ...defaultPersonal, preferences: { font: 'missing' } })).preferences.font, 'serif');
});
