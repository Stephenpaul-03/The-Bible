const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loader } = require('../../../scripts/test-support/load-ts.cjs');
const { resolveStudyPassage, findStudyBible } = loader()('src/study/passage.ts');
const { applyStudy, emptyStudy, samePassage, sameVerse } = loader()('src/study/model.ts');
const { mergeStudy } = loader()('src/backup/model.ts');
const now = '2026-12-24T01:00:00Z';
const english = { id: 'en', name: 'English', abbreviation: 'ENG' }, tamil = { id: 'ta', name: 'தமிழ்', abbreviation: 'TAM' };
const source = kind => ({ id: kind, kind, reference: { translationId: 'en', bookId: 'GEN', chapter: 1, verse: '1' }, bookName: 'Genesis', bookOrder: 0, translation: 'ENG', text: 'In the beginning', note: kind === 'note' ? 'Keep my own English note' : '', color: '#82AED6', collectionIds: ['c'], tagIds: ['t1','t2'], createdAt: now, updatedAt: now });
const reader = {
  books: async id => [{ id: 'GEN', name: id === 'ta' ? 'ஆதியாகமம்' : 'Genesis', chapters: [1], section: 'OT' }],
  chapter: async id => ({ number: 1, verses: [{ number: '1', text: id === 'ta' ? 'ஆதியிலே தேவன்' : 'In the beginning' }] }),
};
for (const kind of ['bookmark', 'highlight', 'note']) test(`${kind} follows the selected Tamil Bible without changing the saved source or note`, async () => {
  const original = source(kind), snapshot = structuredClone(original);
  const result = await resolveStudyPassage(original, tamil, reader);
  assert.equal(result.issue, null); assert.equal(result.item.text, 'ஆதியிலே தேவன்');
  assert.equal(result.item.bookName, 'ஆதியாகமம்'); assert.equal(result.item.translation, 'TAM'); assert.equal(result.item.reference.translationId, 'ta');
  assert.equal(result.item.note, original.note); assert.equal(result.item.color, original.color);
  assert.deepEqual(result.item.tagIds, ['t1','t2']); assert.deepEqual(original, snapshot);
});
test('a missing original Bible does not prevent reading the same reference in the selected Bible', async () => {
  const result = await resolveStudyPassage({ ...source('note'), reference: { ...source('note').reference, translationId: 'deleted' } }, tamil, reader);
  assert.equal(result.issue, null); assert.equal(result.item.note, 'Keep my own English note');
});
test('missing Bible, book, chapter, verse and storage errors have distinct reasons and never reuse stale text', async () => {
  const cases = [
    [undefined, reader, 'missingBible'],
    [tamil, { ...reader, books: async () => [] }, 'missingBook'],
    [tamil, { ...reader, books: async () => [{ id: 'GEN', name: 'Genesis', chapters: [2] }] }, 'missingChapter'],
    [tamil, { ...reader, chapter: async () => null }, 'missingChapter'],
    [tamil, { ...reader, chapter: async () => ({ verses: [{ number: '2', text: 'Wrong neighbouring verse' }] }) }, 'missingVerse'],
    [tamil, { ...reader, books: async () => { throw Error('disk unavailable'); } }, 'readError'],
  ];
  for (const [translation, data, issue] of cases) {
    const resolved = await resolveStudyPassage(source('note'), translation, data);
    assert.equal(resolved.issue, issue); assert.equal(resolved.item.text, ''); assert.equal(resolved.item.note, source('note').note);
  }
});
test('recovery prefers the original compatible Bible and otherwise finds another installed Bible', async () => {
  const third = { id: 'other', name: 'Other', abbreviation: 'OTH' };
  assert.equal((await findStudyBible(source('note'), [third, english, tamil], 'ta', reader)).item.reference.translationId, 'en');
  assert.equal((await findStudyBible(source('note'), [third, tamil], 'ta', reader)).item.reference.translationId, 'other');
  assert.equal(await findStudyBible(source('note'), [tamil], 'ta', reader), null);
});
test('editing a note in a new Bible updates the existing item and keeps tags instead of creating a copy', () => {
  const saved = source('note'); const data = { ...emptyStudy, items: [saved], collections: [{ id: 'c', name: 'Collection' }], tags: [{ id:'t1',name:'One' },{ id:'t2',name:'Two' }] };
  const draft = { ...saved, reference: { ...saved.reference, translationId: 'ta' }, translation: 'TAM', text: 'தமிழ்', note: 'My edited note' };
  const edited = applyStudy(data, { type: 'save', draft, id: 'unused', now });
  assert.equal(edited.items.length, 1); assert.equal(edited.items[0].id, saved.id); assert.equal(edited.items[0].note, draft.note); assert.deepEqual(edited.items[0].tagIds, saved.tagIds);
  const noId = { ...draft, id: undefined, kind: 'note' };
  assert.equal(applyStudy(data, { type: 'save', draft: noId, id: 'new-copy', now }).items[0].id, saved.id);
  assert.equal(samePassage(saved.reference, draft.reference), true); assert.equal(sameVerse(saved.reference, draft.reference), false);
});
test('restoring an older source-translation backup does not duplicate an edited cross-Bible item', () => {
  const old = source('note'), edited = { ...old, reference: { ...old.reference, translationId: 'ta' }, updatedAt: '2026-12-25T01:00:00Z', note: 'New local note' };
  const labels = { version:1, collections:[{ id:'c',name:'Collection' }], tags:[{ id:'t1',name:'One' },{ id:'t2',name:'Two' }] };
  const restored = mergeStudy({ ...labels, items: [edited] }, { ...labels, items:[old] }, () => 'new');
  assert.equal(restored.items.length, 1); assert.equal(restored.items[0].note, 'New local note'); assert.equal(restored.items[0].id, old.id);
});
