const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loader } = require('../../../scripts/test-support/load-ts.cjs');
const { createReadingCache } = loader()('src/bible/readingCache.ts');
const ref = { translationId: 'web', bookId: 'GEN', chapter: 1 };
const chapter = { number: 1, verses: [{ number: '1', text: 'In the beginning' }] };
function fixture(limit) {
  const calls = { books: 0, chapter: 0 };
  const source = {
    async books() { calls.books++; return [{ id: 'GEN', name: 'Genesis', section: 'OT', chapters: [1, 2, 3] }]; },
    async chapter(id, book, number) { calls.chapter++; return { ...chapter, number }; },
  };
  return { source, calls, cache: createReadingCache(source, limit) };
}
test('concurrent reader/prefetch requests share reads and warm chapter switches need no storage read', async () => {
  const { cache, calls } = fixture();
  const [first, second] = await Promise.all([cache.chapter(ref), cache.chapter(ref)]);
  assert.equal(first, second); assert.equal(calls.chapter, 1);
  await Promise.all([cache.books('web'), cache.books('web')]);
  assert.equal(calls.books, 1);
  const next = { ...ref, chapter: 2 };
  cache.prefetch(next); await cache.chapter(next);
  assert.equal(cache.peekChapter(next).number, 2);
  await cache.chapter(next); await cache.books('web');
  assert.deepEqual(calls, { books: 1, chapter: 2 });
});
test('cache stays bounded, separates translations and invalidates after library changes', async () => {
  const { cache, calls } = fixture(2);
  await cache.chapter(ref); await cache.chapter({ ...ref, chapter: 2 });
  cache.peekChapter(ref);
  await cache.chapter({ ...ref, translationId: 'other' });
  assert.equal(cache.peekChapter({ ...ref, chapter: 2 }), undefined);
  assert.equal(cache.peekChapter(ref).number, 1);
  cache.clear(); assert.equal(cache.peekChapter(ref), undefined);
  await cache.chapter(ref); assert.equal(calls.chapter, 4);
});
test('in-flight reads cannot repopulate invalidated caches, and failures can retry', async () => {
  let resolve;
  const source = { books: async () => [], chapter: () => new Promise(done => { resolve = done; }) };
  const cache = createReadingCache(source);
  const pending = cache.chapter(ref); cache.clear(); resolve(chapter); await pending;
  assert.equal(cache.peekChapter(ref), undefined);
  let fail = true;
  const retry = createReadingCache({ books: async () => [], chapter: async () => { if (fail) throw new Error('Read failed'); return chapter; } });
  await assert.rejects(retry.chapter(ref), /Read failed/);
  fail = false; assert.deepEqual(await retry.chapter(ref), chapter);
});
test('unavailable chapters are cached without confusing them with an unfinished read', async () => {
  let calls = 0;
  const cache = createReadingCache({ books: async () => [], chapter: async () => { calls++; return null; } });
  assert.equal(cache.peekChapter(ref), undefined);
  assert.equal(await cache.chapter(ref), null);
  assert.equal(cache.peekChapter(ref), null);
  await cache.chapter(ref); assert.equal(calls, 1);
});
