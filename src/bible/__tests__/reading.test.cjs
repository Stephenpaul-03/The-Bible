const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loader } = require('../../../scripts/test-support/load-ts.cjs');
const load = loader();
const { adjacent, mapReference } = load('src/bible/model.ts');
const { defaultPersonal, restorePersonal, recordReading } = load('src/bible/personal.ts');
test('changing the default translation clears Resume across restarts and keeps chapter history', () => {
  const { selectTranslation } = load('src/bible/personal.ts');
  const before = recordReading({ ...defaultPersonal, defaultTranslation: 'web' }, { translationId: 'web', bookId: 'GEN', chapter: 1, offset: 42 });
  assert.equal(selectTranslation(before, 'web'), before);
  const switched = restorePersonal(JSON.stringify(selectTranslation(before, 'tamil')));
  assert.equal(switched.defaultTranslation, 'tamil');
  assert.equal(switched.lastRead, null);
  assert.deepEqual(switched.history, before.history);
  assert.equal(selectTranslation(switched, 'web').lastRead, null);
});
const { paragraphs } = load('src/bible/reading.ts');
const books = [{ id: 'GEN', name: 'Genesis', section: 'OT', chapters: [1, 3] }, { id: 'JHN', name: 'John', section: 'NT', chapters: [2] }];
const ref = { translationId: 'test', bookId: 'GEN', chapter: 3 };
test('navigation follows installed chapters across gaps and book boundaries', () => {
  assert.equal(adjacent(books, ref, -1).chapter, 1);
  assert.deepEqual(adjacent(books, ref, 1), { translationId: 'test', bookId: 'JHN', chapter: 2 });
  assert.equal(adjacent(books, { ...ref, chapter: 1 }, -1), null);
  assert.equal(adjacent(books, { ...ref, chapter: 99 }, 1), null);
});
test('translation switching preserves exact available reference and reports missing chapters', () => {
  assert.equal(mapReference(books, ref, 'other').translationId, 'other');
  assert.equal(mapReference(books, { ...ref, chapter: 2 }, 'other'), null);
});
test('restart restores reading preferences, reference, scroll and bounded history', () => {
  let data = recordReading(defaultPersonal, { ...ref, offset: 431 });
  data = recordReading(data, { ...ref, offset: 500 });
  data.preferences = { ...data.preferences, theme: 'amoled', size: 25 };
  const restored = restorePersonal(JSON.stringify(data));
  assert.equal(restored.lastRead.offset, 500); assert.equal(restored.history.length, 1); assert.equal(restored.preferences.theme, 'amoled'); assert.equal(restored.preferences.size, 25);
  assert.throws(() => restorePersonal('{'));
  assert.equal(restorePersonal(JSON.stringify({ ...data, preferences: { ...data.preferences, size: 1000 } })).preferences.size, 36);
});
test('paragraph grouping respects heading and paragraph starts', () => {
  const verses = [{ number: '1', text: 'One' }, { number: '2', text: 'Two' }, { number: '3', text: 'Three', paragraph: true }, { number: '4', text: 'Four', heading: 'Heading' }];
  assert.deepEqual(paragraphs(verses, false).map(p => p.length), [2, 1, 1]);
  assert.equal(paragraphs(verses, true).length, 4);
});

test('Bible icons survive restart without losing reading data and older saves receive defaults', () => {
  const data = recordReading({ ...defaultPersonal, translationIcons: { test: 'leaf' } }, { ...ref, offset: 220 });
  const restored = restorePersonal(JSON.stringify(data));
  assert.deepEqual(restored.translationIcons, { test: 'leaf' });
  assert.equal(restored.lastRead.offset, 220);
  assert.equal(restored.history.length, 1);
  const legacy = { ...data }; delete legacy.translationIcons;
  assert.deepEqual(restorePersonal(JSON.stringify(legacy)).translationIcons, {});
  assert.deepEqual(restorePersonal(JSON.stringify({ ...data, translationIcons: { test: 'unknown-icon', other: 'anchor' } })).translationIcons, { other: 'anchor' });
});

test('clearing Resume survives restart without deleting recent chapters or preferences', () => {
  const { clearReadingResume, recordReading, defaultPersonal, restorePersonal } = load('src/bible/personal.ts');
  const before = recordReading(defaultPersonal, { translationId: 'web', bookId: 'GEN', chapter: 1, offset: 42 });
  const cleared = clearReadingResume(before), restored = restorePersonal(JSON.stringify(cleared));
  assert.equal(restored.lastRead, null); assert.deepEqual(restored.history, before.history); assert.deepEqual(restored.preferences, before.preferences);
  assert.notEqual(before.lastRead, null);
});

test('stored Sepia preferences migrate to Light without changing the saved reading location', () => {
  const { defaultPersonal, restorePersonal } = loader()('src/bible/personal.ts');
  const reference = { translationId:'web', bookId:'JHN', chapter:3, offset:125 };
  const restored = restorePersonal(JSON.stringify({ ...defaultPersonal, lastRead:reference, preferences:{ ...defaultPersonal.preferences, theme:'sepia' } }));
  assert.equal(restored.preferences.theme,'light');
  assert.deepEqual(restored.lastRead,reference);
});
