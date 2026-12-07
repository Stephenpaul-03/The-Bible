const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loader } = require('../../../scripts/test-support/load-ts.cjs');
const { bookSections, filterSectionBooks } = loader()('src/bible/bookSections.ts');
test('testament selection filters books and search without dropping custom canon sections', () => {
  const books = [
    { id: 'GEN', name: 'Genesis', section: 'Old Testament', chapters: [1] },
    { id: 'REV', name: 'Revelation', section: 'New Testament', chapters: [1] },
    { id: 'TOB', name: 'Tobit', section: 'Deuterocanonical', chapters: [1] },
  ];
  assert.deepEqual(bookSections(books), ['Old Testament', 'New Testament', 'Deuterocanonical']);
  assert.deepEqual(filterSectionBooks(books, 'New Testament').map(b => b.id), ['REV']);
  assert.deepEqual(filterSectionBooks(books, 'New Testament', ' rev ').map(b => b.id), ['REV']);
  assert.deepEqual(filterSectionBooks(books, 'New Testament', 'Genesis').map(b => b.id), ['GEN']);
  assert.deepEqual(filterSectionBooks(books, 'Old Testament', 'Tobit').map(b => b.id), ['TOB']);
  assert.deepEqual(filterSectionBooks(books, 'Old Testament', 'missing'), []);
  assert.equal(filterSectionBooks(books, 'Deuterocanonical')[0].id, 'TOB');
  assert.equal(filterSectionBooks(books, 'Removed Section')[0].id, 'GEN');
  assert.deepEqual(filterSectionBooks([], null), []);
});
