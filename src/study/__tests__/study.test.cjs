const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loader } = require('../../../scripts/test-support/load-ts.cjs');
const load = loader();
const { emptyStudy, applyStudy, restoreStudy, selectStudy, highlightColors, sameVerse } = load('src/study/model.ts');
const { createStudyStorage } = load('src/study/storage.ts');
const now = '2026-12-04T12:00:00Z';
function draft(patch = {}) { return { kind: 'bookmark', reference: { translationId: 'web', bookId: 'GEN', chapter: 1, verse: '1' }, bookName: 'Genesis', bookOrder: 0, translation: 'WEB', text: 'In the beginning', note: '', color: highlightColors[0], collectionIds: [], tagIds: [], ...patch }; }
function save(data, value, id = 'item', time = now) { return applyStudy(data, { type: 'save', draft: value, id, now: time }); }
test('bookmarks, highlights and notes coexist, update in place and survive restart with scripture snapshots', () => {
  let data = restoreStudy(null);
  data = save(data, draft(), 'b'); data = save(data, draft({ kind: 'highlight' }), 'h'); data = save(data, draft({ kind: 'note', note: ' My thought ' }), 'n');
  data = save(data, draft({ kind: 'highlight', color: highlightColors[2] }), 'duplicate', '2026-12-05T12:00:00Z');
  assert.equal(data.items.length, 3);
  const highlight = data.items.find(i => i.kind === 'highlight');
  assert.equal(highlight.id, 'h'); assert.equal(highlight.createdAt, now); assert.equal(highlight.color, highlightColors[2]);
  const restored = restoreStudy(JSON.stringify(data));
  assert.equal(restored.items.find(i => i.kind === 'note').note, 'My thought');
  assert.equal(restored.items[0].text, 'In the beginning');
  assert.equal(sameVerse(restored.items[0].reference, draft().reference), true);
});
test('collections and tags can be renamed and removed without deleting their saved material', () => {
  let data = applyStudy(restoreStudy(null), { type: 'label', group: 'collections', id: 'c', name: 'Promises' });
  data = applyStudy(data, { type: 'label', group: 'tags', id: 't', name: 'Hope' });
  data = save(data, draft({ collectionIds: ['c', 'c', 'missing'], tagIds: ['t'] }));
  assert.deepEqual(data.items[0].collectionIds, ['c']);
  assert.throws(() => applyStudy(data, { type: 'label', group: 'tags', id: 'other', name: ' hope ' }), /already in use/);
  data = applyStudy(data, { type: 'label', group: 'collections', id: 'c', name: 'My Promises' });
  assert.equal(data.collections[0].name, 'My Promises');
  data = applyStudy(data, { type: 'deleteLabel', group: 'collections', id: 'c' });
  assert.equal(data.items.length, 1); assert.deepEqual(data.items[0].collectionIds, []); assert.deepEqual(data.items[0].tagIds, ['t']);
  data = applyStudy(data, { type: 'deleteLabel', group: 'tags', id: 't' });
  assert.deepEqual(data.items[0].tagIds, []); assert.equal(data.items[0].text, 'In the beginning');
});
test('search covers notes, scripture, references and labels; filters and sort preserve type boundaries', () => {
  let data = applyStudy(restoreStudy(null), { type: 'label', group: 'tags', id: 't', name: 'Hope' });
  data = save(data, draft({ kind: 'note', note: 'Creation insight', tagIds: ['t'] }), 'n');
  data = save(data, draft({ reference: { translationId: 'other', bookId: 'GEN', chapter: 2, verse: '10' } }), 'b', '2026-12-05T12:00:00Z');
  data = save(data, draft(), 'a');
  assert.equal(selectStudy(data, 'note', 'hope insight', 'newest').length, 1);
  assert.equal(selectStudy(data, 'note', 'Genesis 1:1', 'newest').length, 1);
  assert.equal(selectStudy(data, 'bookmark', '', 'newest', null, 't').length, 0);
  assert.equal(selectStudy(data, 'bookmark', '', 'newest', null, null, 'other')[0].id, 'b');
  assert.equal(selectStudy(data, 'bookmark', '', 'newest', null, null, null, 'REV').length, 0);
  assert.deepEqual(selectStudy(data, 'bookmark', '', 'biblical').map(i => i.id), ['a', 'b']);
  assert.deepEqual(selectStudy(data, 'bookmark', '', 'newest').map(i => i.id), ['b', 'a']);
});
test('invalid notes and malformed storage fail without silently dropping saved data', () => {
  assert.throws(() => save(restoreStudy(null), draft({ kind: 'note', note: ' ' })), /Check the verse/);
  assert.throws(() => restoreStudy('{'));
  assert.throws(() => restoreStudy(JSON.stringify({ version: 2, items: [], collections: [], tags: [] })));
  assert.throws(() => save(restoreStudy(null), draft({ id: 'deleted' })), /deleted/);
  const valid = save(restoreStudy(null), draft());
  assert.throws(() => restoreStudy(JSON.stringify({ ...valid, items: [{ ...valid.items[0], reference: { chapter: 0 } }] })));
});
test('serialized saves survive restart; failed writes do not publish or poison later changes', async () => {
  let persisted = null, fail = false;
  const backend = { getItem: async () => persisted, setItem: async (key, value) => { if (fail) throw new Error('Storage full'); persisted = value; } };
  const store = createStudyStorage(backend); await store.load();
  await Promise.all([
    store.dispatch({ type: 'save', draft: draft(), id: 'b', now }),
    store.dispatch({ type: 'save', draft: draft({ kind: 'note', note: 'Saved note' }), id: 'n', now }),
  ]);
  assert.equal(restoreStudy(persisted).items.length, 2);
  fail = true;
  await assert.rejects(store.dispatch({ type: 'delete', id: 'b' }), /Storage full/);
  assert.equal(restoreStudy(persisted).items.length, 2);
  fail = false;
  await store.dispatch({ type: 'label', group: 'tags', id: 't', name: 'Faith' });
  const reopened = await createStudyStorage(backend).load();
  assert.equal(reopened.items.length, 2); assert.equal(reopened.tags[0].name, 'Faith');
});
test('failed hydration cannot overwrite corrupt storage, and saving in another Bible reuses the canonical item', async () => {
  let writes = 0;
  const store = createStudyStorage({ getItem: async () => 'broken', setItem: async () => { writes++; } });
  await assert.rejects(store.load());
  await assert.rejects(store.dispatch({ type: 'save', draft: draft(), id: 'b', now }), /not ready/);
  assert.equal(writes, 0);
  let data = save(restoreStudy(null), draft());
  data = save(data, draft({ reference: { ...draft().reference, translationId: 'kjv' } }), 'other');
  assert.equal(data.items.length, 1);
  assert.equal(data.items[0].id, 'item');
  assert.equal(data.items[0].reference.translationId, 'kjv');
  assert.equal(sameVerse(draft().reference, data.items[0].reference), false);
});
test('removing and reimporting a Bible leaves saved notes and verse snapshots intact', async () => {
  globalThis.indexedDB = require('fake-indexeddb').indexedDB;
  const { repository } = load('src/bible/data/store.web.ts');
  const bible = { format: 'the-bible', version: 1, id: 'web', name: 'Test Bible', abbreviation: 'WEB', language: 'en', canon: 'custom', versification: 'source', books: [{ id: 'GEN', name: 'Genesis', section: 'OT', chapters: [] }] };
  function chapterFixture() { return { number: 1, verses: [{ number: '1', text: 'In the beginning' }] }; }
  bible.books[0].chapters = [chapterFixture()];
  await repository.install(bible, 'study-integration-fixture');
  const alternate = structuredClone(bible);
  alternate.id = 'alternate';
  alternate.books[0].chapters[0].verses[0].text = 'Alternate translation.';
  await repository.install(alternate, 'alternate-study-fixture');
  let persisted = null;
  const backend = { getItem: async () => persisted, setItem: async (key, value) => { persisted = value; } };
  const study = createStudyStorage(backend); await study.load();
  await study.dispatch({ type: 'save', draft: draft({ kind: 'note', note: 'Keep this after removing the Bible' }), id: 'n', now });
  await repository.remove('web');
  assert.deepEqual((await repository.list()).map(translation => translation.id), ['alternate']);
  const restored = await createStudyStorage(backend).load();
  assert.equal(restored.items[0].note, 'Keep this after removing the Bible');
  assert.equal(restored.items[0].text, 'In the beginning');
  await repository.install(bible, 'study-integration-fixture');
  const reference = restored.items[0].reference;
  assert.equal((await repository.chapter(reference.translationId, reference.bookId, reference.chapter)).verses[0].number, reference.verse);
});
test('one label search filters both collections and tags while keeping their groups separate', () => {
  const { filterStudyLabels } = load('src/study/model.ts');
  const data = { collections: [{ id: 'c', name: 'Hope in Psalms' }, { id: 'x', name: 'Prayer' }], tags: [{ id: 't', name: 'Hope' }, { id: 'y', name: 'Faith' }] };
  const result = filterStudyLabels(data, ' HOPE ');
  assert.deepEqual(result.collections.map(l => l.id), ['c']);
  assert.deepEqual(result.tags.map(l => l.id), ['t']);
  assert.equal(filterStudyLabels(data, '').collections.length, 2);
  assert.equal(filterStudyLabels(data, 'missing').tags.length, 0);
});
test('v10 labels retain assignments on upgrade and icon/colour edits survive restart and plain renaming', () => {
  const { labelIcon, labelColor } = load('src/study/labelAppearance.ts');
  let data = applyStudy(restoreStudy(null), { type: 'label', group: 'collections', id: 'c', name: 'Promises' });
  data = applyStudy(data, { type: 'label', group: 'tags', id: 't', name: 'Hope' });
  data = save(data, draft({ kind: 'note', note: 'Keep this note', collectionIds: ['c'], tagIds: ['t'] }));
  data = restoreStudy(JSON.stringify(data));
  assert.equal(labelIcon(data.collections[0], 'collections'), 'folder-outline');
  assert.equal(labelIcon(data.tags[0], 'tags'), 'tag-outline');
  data = applyStudy(data, { type: 'label', group: 'collections', id: 'c', name: 'Promises', appearance: { icon: 'anchor' } });
  data = applyStudy(data, { type: 'label', group: 'tags', id: 't', name: 'Hope', appearance: { icon: 'heart-outline', color: '#84BFA1' } });
  data = applyStudy(data, { type: 'label', group: 'tags', id: 't', name: 'Living Hope' });
  data = restoreStudy(JSON.stringify(data));
  assert.equal(data.collections[0].icon, 'anchor');
  assert.equal(data.tags[0].icon, 'heart-outline'); assert.equal(labelColor(data.tags[0]), '#84BFA1');
  assert.equal(data.items[0].note, 'Keep this note');
  assert.deepEqual(data.items[0].collectionIds, ['c']); assert.deepEqual(data.items[0].tagIds, ['t']);
  data = applyStudy(data, { type: 'deleteLabel', group: 'tags', id: 't' });
  assert.equal(data.items[0].note, 'Keep this note'); assert.deepEqual(data.items[0].tagIds, []);
});
test('invalid label appearance falls back on restore, and malformed edits never change saved data', () => {
  const { labelColor } = load('src/study/labelAppearance.ts');
  const source = { version: 1, items: [], collections: [{ id: 'c', name: 'Collection', icon: 'missing-icon' }], tags: [{ id: 't', name: 'Tag', color: 'transparent', icon: 42 }] };
  const data = restoreStudy(JSON.stringify(source));
  assert.equal(data.collections[0].icon, 'folder-outline'); assert.equal(data.tags[0].icon, 'tag-outline');
  assert.match(labelColor(data.tags[0]), /^#[0-9a-f]{6}$/i);
  const snapshot = JSON.stringify(data);
  assert.throws(() => applyStudy(data, { type: 'label', group: 'tags', id: 't', name: 'Changed', appearance: { color: 'bad' } }), /colour/);
  assert.throws(() => applyStudy(data, { type: 'label', group: 'tags', id: 't', name: 'Changed', appearance: { icon: 'bad' } }), /icon/);
  assert.equal(JSON.stringify(data), snapshot);
});

test('Tally palette choices persist for both collections and tags, with legacy icons preserved', () => {
  const { labelIcons, labelColors } = load('src/study/labelAppearance.ts');
  const glyphs = require('@expo/vector-icons/build/vendor/react-native-vector-icons/glyphmaps/MaterialCommunityIcons.json');
  assert.ok(labelIcons.length > 150); assert.equal(labelColors.length, 26);
  for (const icon of labelIcons) assert.ok(Object.hasOwn(glyphs, icon), icon);
  for (const group of ['collections', 'tags']) {
    let data = applyStudy(emptyStudy, { type: 'label', group, id: 'one', name: 'Hope', appearance: { icon: 'hands-pray', color: labelColors[10] } });
    data = restoreStudy(JSON.stringify(data));
    assert.equal(data[group][0].icon, 'hands-pray');
    assert.equal(data[group][0].color, labelColors[10]);
    assert.equal(restoreStudy(JSON.stringify({ ...emptyStudy, [group]: [{ id: 'old', name: 'Legacy', icon: 'cross', color: '#78A7CF' }] }))[group][0].icon, 'cross');
  }
});

test('highlight colour filtering combines with labels and leaves other study types unaffected', () => {
  let data = applyStudy(emptyStudy, { type: 'label', group: 'tags', id: 'tag', name: 'Hope' });
  data = save(data, draft({ kind: 'highlight', color: highlightColors[0], tagIds: ['tag'] }), 'gold');
  data = save(data, draft({ kind: 'highlight', color: highlightColors[1], reference: { translationId: 'web', bookId: 'GEN', chapter: 1, verse: '2' } }), 'green');
  assert.deepEqual(selectStudy(data, 'highlight', '', 'newest', null, 'tag', null, null, highlightColors[0]).map(item => item.id), ['gold']);
  assert.equal(selectStudy(data, 'highlight', '', 'newest', null, 'tag', null, null, highlightColors[1]).length, 0);
  data = save(data, draft(), 'bookmark');
  assert.equal(selectStudy(data, 'bookmark', '', 'newest', null, null, null, null, highlightColors[1]).length, 1);
});
