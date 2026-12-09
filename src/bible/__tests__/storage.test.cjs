const { test } = require('node:test');
const assert = require('node:assert/strict');
const { DatabaseSync } = require('node:sqlite');
const { loader } = require('../../../scripts/test-support/load-ts.cjs');
const { IDBFactory } = require('fake-indexeddb');
const sample = () => ({ format: 'the-bible', version: 1, id: 'test', name: 'Test', abbreviation: 'TST', language: 'en', canon: 'custom', versification: 'source', books: [{ id: 'GEN', name: 'Genesis', section: 'OT', chapters: [{ number: 1, verses: [{ number: '1', text: 'In the beginning God created.' }] }] }] });
function nativeHarness() {
  const raw = new DatabaseSync(':memory:');
  const tx = { execAsync: async sql => raw.exec(sql), runAsync: async (sql, ...args) => raw.prepare(sql).run(...args), getFirstAsync: async (sql, ...args) => raw.prepare(sql).get(...args), getAllAsync: async (sql, ...args) => raw.prepare(sql).all(...args) };
  const db = { ...tx, withExclusiveTransactionAsync: async work => { raw.exec('BEGIN IMMEDIATE'); try { await work(tx); raw.exec('COMMIT'); } catch (e) { raw.exec('ROLLBACK'); throw e; } } };
  return { raw, sqlite: { openDatabaseAsync: async () => db } };
}
for (const platform of ['native', 'web']) {
  test(`${platform}: import, restart, duplicate rejection, search, export, edit and delete`, async () => {
    const harness = platform === 'native' ? nativeHarness() : null;
    if (!harness) global.indexedDB = new IDBFactory();
    const adapters = harness ? { 'expo-sqlite': harness.sqlite } : {};
    const path = `src/bible/data/store${platform === 'web' ? '.web' : ''}.ts`;
    let repo = loader(adapters)(path).repository;
    const bible = sample(); await repo.install(bible, 'fingerprint');
    repo = loader(adapters)(path).repository;
    assert.equal((await repo.list())[0].verseCount, 1);
    assert.deepEqual((await repo.books('test'))[0].chapters, [1]);
    assert.equal((await repo.chapter('test', 'GEN', 1)).verses[0].text, bible.books[0].chapters[0].verses[0].text);
    assert.equal(await repo.chapter('test', 'GEN', 2), null);
    assert.equal((await repo.search('test', 'beginning'))[0].verse, '1');
    assert.equal((await repo.search('test', '" OR "')).length, 0);
    await assert.rejects(() => repo.install({ ...bible, id: 'duplicate' }, 'fingerprint'));
    await assert.rejects(() => repo.install(bible, 'new-fingerprint'));
    assert.equal((await repo.list()).length, 1);
    assert.deepEqual(await repo.export('test'), bible);
    await repo.update('test', { name: 'Renamed', abbreviation: 'TST', language: 'en', canon: 'custom', versification: 'source' });
    assert.equal((await repo.export('test')).name, 'Renamed');
    await repo.remove('test'); assert.deepEqual(await repo.list(), []); assert.equal((await repo.search('test', 'beginning').catch(() => [])).length, 0);
    if (harness) { assert.equal(harness.raw.prepare('PRAGMA user_version').get().user_version, 1); assert.equal(harness.raw.prepare('SELECT COUNT(*) AS n FROM books').get().n, 0); }
  });
}
test('native migration and failed import transaction leave no partial rows', async () => {
  const harness = nativeHarness(), repo = loader({ 'expo-sqlite': harness.sqlite })('src/bible/data/store.ts').repository;
  const bible = sample(); bible.books.push(bible.books[0]);
  await assert.rejects(() => repo.install(bible, 'broken'));
  assert.deepEqual(await repo.list(), []); assert.deepEqual(await repo.books('test'), []);
  assert.equal(harness.raw.prepare('SELECT COUNT(*) AS n FROM scripture_search').get().n, 0);
  await repo.install(sample(), 'okay'); assert.equal((await repo.list()).length, 1);
});
test('full WEB import retrieves indexed chapters and scripture search after reopening', async () => {
  const harness = nativeHarness(), adapters = { 'expo-sqlite': harness.sqlite };
  const source = require('../../../assets/bibles/web.json');
  let repo = loader(adapters)('src/bible/data/store.ts').repository;
  const start = performance.now();
  await repo.install(source, 'web-starter');
  console.log(`Full WEB SQLite import: ${Math.round(performance.now()-start)} ms in Node SQLite (not a device benchmark).`);
  repo = loader(adapters)('src/bible/data/store.ts').repository;
  assert.equal((await repo.list())[0].chapterCount, 1189);
  assert.equal((await repo.chapter(source.id, 'JHN', 11)).verses.find(v=>v.number==='35').text, 'Jesus wept.');
  assert.ok((await repo.search(source.id, 'Jesus wept')).some(r=>r.bookId==='JHN'&&r.chapter===11));
  assert.deepEqual(await repo.export(source.id), source);
});

const importFixtures = {
  JSON: JSON.stringify(sample()),
  USFM: '\\id GEN\n\\h Genesis\n\\c 1\n\\v 1 In the beginning God created.',
  USX: '<usx version="3.0"><book code="GEN" style="id">Genesis</book><chapter number="1" style="c"/><para style="p"><verse number="1" style="v"/>In the beginning God created.</para></usx>',
  Zefania: '<XMLBIBLE biblename="Test"><BIBLEBOOK bnumber="1" bname="Genesis"><CHAPTER cnumber="1"><VERS vnumber="1">In the beginning God created.</VERS></CHAPTER></BIBLEBOOK></XMLBIBLE>',
};
for (const platform of ['native', 'web']) {
  for (const [format, source] of Object.entries(importFixtures)) {
    test(`${platform}: ${format} file parses, installs with progress and reads back after restart`, async () => {
      const harness = platform === 'native' ? nativeHarness() : null;
      if (!harness) global.indexedDB = new IDBFactory();
      const adapters = harness ? { 'expo-sqlite': harness.sqlite } : {};
      const path = `src/bible/data/store${platform === 'web' ? '.web' : ''}.ts`;
      const load = loader(adapters), { parseBible } = load('src/bible/parsers/index.ts');
      const { bible } = parseBible(source);
      const progress = [];
      try {
        await load(path).repository.install(bible, `format-${format}`, (done, total) => progress.push([done, total]));
        const reopened = loader(adapters)(path).repository;
        assert.equal((await reopened.chapter(bible.id, 'GEN', 1)).verses[0].text, 'In the beginning God created.');
        assert.deepEqual(await reopened.export(bible.id), bible);
        assert.ok(progress.length);
        assert.equal(progress.at(-1)[0], progress.at(-1)[1]);
      } finally { harness?.raw.close(); }
    });
  }
}
