const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loader } = require('../../../scripts/test-support/load-ts.cjs');
const load = loader();
const { validateBackup, backupStudy, mergeStudy, selectBackup, combineBackups } = load('src/backup/model.ts');
const { collectBackup, restoreBackup } = load('src/backup/service.ts');
const { encodeBackup, decodeBackup, backupSizeLimit } = load('src/backup/archive.ts');
const { createStudyStorage } = load('src/study/storage.ts');
const { zipSync, strToU8 } = require('fflate');
const { createHash } = require('node:crypto');
const now = '2026-12-16T08:00:00Z';
const hash = async text => createHash('sha256').update(text).digest('hex');
let nextId = 0;
const id = () => `new-${++nextId}`;
const bible = (identifier = 'web', text = 'SCRIPTURE MUST NOT APPEAR IN STUDY EXPORT') => ({ format: 'the-bible', version: 1, id: identifier, name: 'World English Bible', abbreviation: 'WEB', language: 'en', canon: 'custom', versification: 'source', books: [{ id: 'GEN', name: 'Genesis', section: 'OT', chapters: [{ number: 1, verses: [{ number: '1', text }] }] }] });
const item = kind => ({ id: kind, kind, reference: { translationId: 'web', bookId: 'GEN', chapter: 1, verse: '1', offset: 123 }, bookName: 'Genesis', bookOrder: 0, translation: 'WEB', text: bible().books[0].chapters[0].verses[0].text, note: kind === 'note' ? 'My actual personal note' : '', color: '#82AED6', collectionIds: ['c1'], tagIds: ['t1', 't2'], createdAt: now, updatedAt: now });
const study = () => ({ version: 1, items: ['bookmark', 'highlight', 'note'].map(item), collections: [{ id: 'c1', name: 'Promises', icon: 'heart-outline', color: '#123456' }], tags: [{ id: 't1', name: 'Hope', icon: 'tag-outline', color: '#654321' }, { id: 't2', name: 'Faith' }] });
const empty = () => ({ version: 1, items: [], collections: [], tags: [] });
function repository(initial = [bible()]) {
  const bibles = new Map(initial.map(b => [b.id, structuredClone(b)]));
  const events = [];
  return { events, bibles,
    list: async () => [...bibles.values()].map(({ books, ...b }) => ({ ...b, bytes: 0, bookCount: books.length, chapterCount: 1, verseCount: 1 })),
    export: async id => structuredClone(bibles.get(id)),
    books: async id => (bibles.get(id)?.books ?? []).map(({ chapters, ...b }) => ({ ...b, chapters: chapters.map(c => c.number) })),
    chapter: async (id, book, number) => bibles.get(id)?.books.find(b => b.id === book)?.chapters.find(c => c.number === number) ?? null,
    install: async (b, fingerprint, progress) => { assert.ok(!bibles.has(b.id)); events.push(['install', b.id]); bibles.set(b.id, b); progress?.(1, 1); },
    remove: async id => { events.push(['remove', id]); bibles.delete(id); },
  };
}
async function backup(selected = ['bookmarks', 'highlights', 'notes'], repo = repository()) { return collectBackup(study(), selected, repo); }
for (const [section, kind] of [['bookmarks', 'bookmark'], ['highlights', 'highlight'], ['notes', 'note']]) test(`${section}: independent compact export includes all label links but never verse text or scroll offsets`, async () => {
  const b = await backup([section]);
  assert.deepEqual(b.sections, [section]);
  assert.equal(b[section].length, 1);
  assert.deepEqual(b[section][0].tagIds, ['t1', 't2']);
  assert.equal(b[section][0].color, '#82AED6');
  assert.deepEqual(b.collections, study().collections); assert.deepEqual(b.tags, study().tags);
  assert.ok(!JSON.stringify(b).includes('SCRIPTURE MUST NOT'));
  assert.ok(!('offset' in b[section][0].reference));
  assert.ok(!('text' in b[section][0]));
  assert.equal(b[section][0].note, kind === 'note' ? 'My actual personal note' : undefined);
  assert.equal(backupStudy(b).items[0].kind, kind);
});
test('Bible-only export includes complete scripture without study labels', async () => {
  const b = await backup(['bibles']); assert.deepEqual(b.bibles, [bible()]); assert.equal(b.collections, undefined); assert.equal(b.tags, undefined);
});
test('JSON and separate-section ZIP round trips preserve selected data without Web Workers', async () => {
  const b = await backup(['bookmarks', 'highlights', 'notes', 'bibles']);
  for (const separate of [false, true]) assert.deepEqual(await decodeBackup(await encodeBackup(b, separate)), b);
  const one = selectBackup(b, ['bookmarks']); assert.equal(one.bibles, undefined); assert.deepEqual(one.tags, b.tags);
});
test('multiple separate JSON files combine dependencies without duplicating labels', async () => {
  const b = await backup(); const merged = combineBackups(['bookmarks', 'notes'].map(section => selectBackup(b, [section])));
  assert.deepEqual(merged.sections, ['bookmarks', 'notes']); assert.equal(merged.tags.length, 2);
});
test('corrupt files, foreign formats, unknown versions, malformed notes and incomplete dependencies are rejected', async () => {
  const b = await backup();
  for (const mutate of [b => b.version = 2, b => b.format = 'tally-backup', b => b.sections.push('unknown'), b => delete b.tags,
    b => b.tags = [], b => b.notes[0].note = '', b => b.highlights[0].color = 'blue', b => b.bookmarks[0].reference.verse = 'whole verse text',
    b => b.collections[0].icon = 'not-an-icon', b => b.tags.push(b.tags[0]), b => b.notes.push(b.notes[0])]) {
    const bad = structuredClone(b); mutate(bad); assert.throws(() => validateBackup(bad));
  }
  await assert.rejects(() => decodeBackup({ name: 'bad.json', bytes: strToU8('{') }));
});
test('archive paths, unknown entries, expansion bombs and empty archives are rejected', async () => {
  for (const contents of [{ '../notes.json': strToU8('{}') }, { 'unknown.json': strToU8('{}') }, {}]) {
    await assert.rejects(() => decodeBackup({ name: 'backup.zip', bytes: zipSync(contents) }));
  }
  // Tamper the declared uncompressed size; reject before allocating its claimed output.
  const bytes = zipSync({ 'notes.json': strToU8('{}') }, { level: 0 });
  const view = new DataView(bytes.buffer);
  for (let i = 0; i < bytes.length - 24; i++) if (view.getUint32(i, true) === 0x02014b50) view.setUint32(i + 24, backupSizeLimit + 1, true);
  await assert.rejects(() => decodeBackup({ name: 'backup.zip', bytes }));
});
test('conflicting section files and mismatched section payloads fail before restore', async () => {
  const b = await backup(['bookmarks']), other = structuredClone(b); other.bookmarks[0].color = '#E9BD58';
  assert.throws(() => combineBackups([b, other]), /Conflicting/);
  assert.throws(() => validateBackup({ ...b, bibles: [] }));
});
test('restore remaps collided collection/tag IDs and supports repeated imports and multiple tags', async () => {
  const incoming = backupStudy(await backup());
  const existing = { ...empty(), collections: [{ id: 'c1', name: 'Different' }], tags: [{ id: 't1', name: 'Different tag' }] };
  const once = mergeStudy(existing, incoming, id), twice = mergeStudy(once, incoming, id);
  assert.equal(once.items.length, 3); assert.deepEqual(twice, once);
  const imported = once.items[0]; assert.notEqual(imported.collectionIds[0], 'c1'); assert.notEqual(imported.tagIds[0], 't1');
  assert.equal(imported.tagIds.length, 2); assert.equal(once.tags.find(t => t.id === imported.tagIds[0]).name, 'Hope');
});
test('newer edits win while local IDs, unrelated items and all tag relationships survive', async () => {
  const incoming = backupStudy(await backup(['notes']));
  const current = study(); current.items.find(i => i.kind === 'note').updatedAt = '2026-12-17T00:00:00Z'; current.items.find(i => i.kind === 'note').note = 'New local edit';
  const merged = mergeStudy(current, incoming, id); assert.equal(merged.items.length, 3); assert.equal(merged.items.find(i => i.kind === 'note').note, 'New local edit');
  incoming.items[0].updatedAt = '2026-12-18T00:00:00Z'; incoming.items[0].id = 'foreign-id';
  const updated = mergeStudy(merged, incoming, id); assert.equal(updated.items.find(i => i.kind === 'note').id, 'note'); assert.equal(updated.items.find(i => i.kind === 'note').note, 'My actual personal note');
});
test('missing Bible restores retain references and labels with no invented verse text', async () => {
  let restored;
  const outcome = await restoreBackup(await backup(), ['bookmarks', 'notes'], { repository: repository([bible('other')]), hash, newId: id, mergeStudy: async value => { restored = value; } });
  assert.equal(restored.items.length, 2); assert.equal(restored.items[0].text, ''); assert.deepEqual(outcome.missingTranslations, ['WEB']); assert.equal(restored.tags.length, 2);
});
test('restore reconstructs scripture only from the installed Bible and skips identical Bibles', async () => {
  const repo = repository(); let restored;
  const outcome = await restoreBackup(await backup(['bibles', 'bookmarks']), ['bookmarks', 'bibles'], { repository: repo, hash, newId: id, mergeStudy: async value => { restored = value; } });
  assert.equal(outcome.installed, 0); assert.deepEqual(repo.events, []); assert.equal(restored.items[0].text, item('bookmark').text);
});
test('same-content Bibles with different IDs remap study references to the installed ID', async () => {
  const b = await backup(['bibles', 'highlights']); const repo = repository([bible('local-web')]); let restored;
  await restoreBackup(b, b.sections, { repository: repo, hash, newId: id, mergeStudy: async value => { restored = value; } });
  assert.equal(repo.bibles.size, 1); assert.equal(restored.items[0].reference.translationId, 'local-web'); assert.equal(restored.items[0].color, '#82AED6');
});
test('different-content Bible with a collided ID is installed separately without overwriting local scripture', async () => {
  const repo = repository([bible('web', 'Local Bible text')]); let restored;
  const b = await backup(['bibles', 'notes']);
  await restoreBackup(b, b.sections, { repository: repo, hash, newId: id, mergeStudy: async value => { restored = value; } });
  assert.equal(repo.bibles.size, 2); assert.equal(repo.bibles.get('web').books[0].chapters[0].verses[0].text, 'Local Bible text'); assert.notEqual(restored.items[0].reference.translationId, 'web');
});
test('failed study write rolls back only newly installed Bibles and keeps the original Bible', async () => {
  const repo = repository([bible('local', 'Original text')]); const b = await backup(['notes', 'bibles']);
  await assert.rejects(() => restoreBackup(b, b.sections, { repository: repo, hash, newId: id, mergeStudy: async () => { throw new Error('disk full'); } }), /disk full/);
  assert.deepEqual([...repo.bibles.keys()], ['local']); assert.deepEqual(repo.events, [['install', 'web'], ['remove', 'web']]);
});
test('failed second Bible install rolls back the first and never writes study data', async () => {
  const repo = repository([bible('local', 'Original')]); const originalInstall = repo.install; let calls = 0, writes = 0;
  repo.install = async (...args) => { if (++calls === 2) throw new Error('disk full'); await originalInstall(...args); };
  const b = await backup(['bibles', 'notes']); b.bibles.push(bible('second', 'Second new content'));
  await assert.rejects(() => restoreBackup(b, b.sections, { repository: repo, hash, newId: id, mergeStudy: async () => { writes++; } }), /disk full/);
  assert.equal(writes, 0); assert.deepEqual([...repo.bibles.keys()], ['local']);
});
test('study restore serializes with edits, publishes only durable writes and recovers after failure', async () => {
  let persisted = null, fail = false;
  const storage = createStudyStorage({ getItem: async () => persisted, setItem: async (_, value) => { if (fail) throw new Error('disk full'); persisted = value; } });
  await storage.load(); const incoming = backupStudy(await backup(['notes']));
  fail = true; await assert.rejects(() => storage.merge(incoming, id)); fail = false;
  assert.deepEqual(await storage.snapshot(), empty());
  const [merged, edited] = await Promise.all([storage.merge(incoming, id), storage.dispatch({ type: 'label', group: 'tags', id: 'extra', name: 'Extra' })]);
  assert.equal(merged.items.length, 1); assert.equal(edited.tags.length, 3); assert.equal(JSON.parse(persisted).items.length, 1);
});
for (const platform of ['native', 'web']) test(`${platform}: backup restores through the real repository, survives reopen and rolls back a failed study write`, async () => {
  let overrides = {};
  if (platform === 'web') global.indexedDB = new (require('fake-indexeddb').IDBFactory)();
  else {
    const db = new (require('node:sqlite').DatabaseSync)(':memory:');
    const tx = { execAsync: async sql => db.exec(sql), runAsync: async (sql, ...args) => db.prepare(sql).run(...args), getFirstAsync: async (sql, ...args) => db.prepare(sql).get(...args), getAllAsync: async (sql, ...args) => db.prepare(sql).all(...args) };
    const database = { ...tx, withExclusiveTransactionAsync: async work => { db.exec('BEGIN'); try { await work(tx); db.exec('COMMIT'); } catch (error) { db.exec('ROLLBACK'); throw error; } } };
    overrides = { 'expo-sqlite': { openDatabaseAsync: async () => database } };
  }
  const file = `src/bible/data/store${platform === 'web' ? '.web' : ''}.ts`;
  let repo = loader(overrides)(file).repository;
  await repo.install(bible('existing', 'Existing local Bible'), 'original');
  const b = await backup(['bibles', 'highlights', 'notes']);
  await assert.rejects(() => restoreBackup(b, b.sections, { repository: repo, hash, newId: id, mergeStudy: async () => { throw new Error('full'); } }), /full/);
  assert.deepEqual((await repo.list()).map(b => b.id), ['existing']);
  let restored;
  await restoreBackup(b, b.sections, { repository: repo, hash, newId: id, mergeStudy: async study => { restored = study; } });
  repo = loader(overrides)(file).repository;
  assert.equal((await repo.list()).length, 2);
  assert.equal((await repo.chapter('web', 'GEN', 1)).verses[0].text, item('note').text);
  assert.equal(restored.items.find(i => i.kind === 'note').note, 'My actual personal note');
  assert.equal(restored.items.find(i => i.kind === 'highlight').color, '#82AED6');
});
