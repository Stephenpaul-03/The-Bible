const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loader } = require('../../../scripts/test-support/load-ts.cjs');
const { recentChapters, recentStudy } = loader()('src/home/model.ts');
const entry = (bookId, at, patch = {}) => ({ translationId: 'web', bookId, chapter: 1, at, ...patch });
test('Home shows three distinct installed chapters by actual visit date and keeps the latest offset', () => {
  const history = [entry('GEN', '2026-12-06T12:00:00Z', { offset: 10 }), entry('GEN', '2026-12-07T12:00:00Z', { offset: 250, verse: '3' }), entry('EXO', '2026-12-07T14:00:00+02:00'), entry('MAT', '2026-12-07T13:00:00Z'), entry('REV', '2026-12-08T00:00:00Z', { translationId: 'removed' }), entry('RUT', '2026-12-05T00:00:00Z')];
  const snapshot = JSON.stringify(history);
  const result = recentChapters(history, [{ id: 'web' }]);
  assert.deepEqual(result.map(item => item.bookId), ['REV', 'MAT', 'GEN']);
  assert.equal(result[2].offset, 250); assert.equal(result[2].verse, undefined);
  assert.equal(JSON.stringify(history), snapshot);
});
test('Home handles a fresh library, removed translations and the same chapter in different Bibles', () => {
  assert.deepEqual(recentChapters([], []), []);
  const history = [entry('GEN', '2026-12-07T00:00:00Z'), entry('GEN', '2026-12-06T00:00:00Z', { translationId: 'other' }), entry('REV', 'invalid')];
  assert.deepEqual(recentChapters(history, []), []);
  assert.equal(recentChapters(history, [{ id: 'web' }, { id: 'other' }]).length, 2);
  assert.deepEqual(recentChapters(history, [{ id: 'web' }], 0), []);
});
test('recent Study uses update time, keeps retained notes from removed Bibles and does not mutate data', () => {
  const items = [{ id: 'old-note', createdAt: '2025-01-01', updatedAt: '2026-12-07T10:00:00Z', reference: { translationId: 'removed' } }, { id: 'bookmark', createdAt: '2026-12-06', updatedAt: '2026-12-06T10:00:00Z' }, { id: 'highlight', updatedAt: '2026-12-07T11:00:00+02:00' }];
  const snapshot = JSON.stringify(items);
  assert.deepEqual(recentStudy(items).map(item => item.id), ['old-note', 'highlight']);
  assert.equal(JSON.stringify(items), snapshot);
  assert.deepEqual(recentStudy([]), []);
});

test('recent chapters use the selected Bible and collapse translation duplicates without reusing another version’s offset', () => {
  const result = recentChapters([entry('GEN', '2026-12-10', { translationId: 'removed', offset: 900 }), entry('GEN', '2026-12-09'), entry('JHN', '2026-12-08', { chapter: 3 })], [{ id: 'web' }, { id: 'kjv' }], 3, 'kjv');
  assert.deepEqual(result, [{ translationId: 'kjv', bookId: 'GEN', chapter: 1 }, { translationId: 'kjv', bookId: 'JHN', chapter: 3 }]);
});
