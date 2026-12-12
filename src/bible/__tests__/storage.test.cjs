const { test } = require('node:test');
const assert = require('node:assert/strict');
const { DatabaseSync } = require('node:sqlite');
const { loader } = require('../../../scripts/test-support/load-ts.cjs');
const { IDBFactory } = require('fake-indexeddb');
const sample = () => ({ format: 'the-bible', version: 1, id: 'test', name: 'Test', abbreviation: 'TST', language: 'en', canon: 'custom', versification: 'source', books: [{ id: 'GEN', name: 'Genesis', section: 'OT', chapters: [{ number: 1, verses: [{ number: '1', text: 'In the beginning God created.' }] }] }] });
function secondBible() {
  const bible = { ...sample(), id: 'keeper', name: 'Keeper' };
  bible.books[0].chapters[0].verses[0].text = 'A different translation.';
  return bible;
}
function nativeHarness({ transactionForeignKeys = true } = {}) {
  const raw = new DatabaseSync(':memory:');
  const tx = { execAsync: async sql => raw.exec(sql), runAsync: async (sql, ...args) => raw.prepare(sql).run(...args), getFirstAsync: async (sql, ...args) => raw.prepare(sql).get(...args), getAllAsync: async (sql, ...args) => raw.prepare(sql).all(...args) };
  const db = { ...tx, withExclusiveTransactionAsync: async work => {
    raw.exec(`PRAGMA foreign_keys=${transactionForeignKeys ? 'ON' : 'OFF'}; BEGIN IMMEDIATE`);
    try { await work(tx); raw.exec('COMMIT'); }
    catch (e) { raw.exec('ROLLBACK'); throw e; }
    finally { raw.exec('PRAGMA foreign_keys=ON'); }
  } };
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
    await assert.rejects(() => repo.remove('test'), /Keep at least one Bible installed/);
    assert.equal((await repo.chapter('test', 'GEN', 1)).verses.length, 1);
    await repo.install(secondBible(), 'second-translation');
    await repo.remove('test');
    assert.deepEqual((await repo.list()).map(t => t.id), ['keeper']);
    assert.equal((await repo.search('test', 'beginning')).length, 0);
    await assert.rejects(() => repo.remove('keeper'), /Keep at least one Bible installed/);
    if (harness) { assert.equal(harness.raw.prepare('PRAGMA user_version').get().user_version, 1); assert.equal(harness.raw.prepare("SELECT COUNT(*) AS n FROM books WHERE translation_id='test'").get().n, 0); }
  });
}
test('overlapping browser removals leave one installed Bible', async () => {
  global.indexedDB = new IDBFactory();
  const path = 'src/bible/data/store.web.ts';
  const first = loader()(path).repository;
  const second = loader()(path).repository;
  await first.install(sample(), 'first-translation');
  await first.install(secondBible(), 'second-translation');

  const results = await Promise.allSettled([first.remove('test'), second.remove('keeper')]);
  assert.equal(results.filter(result => result.status === 'fulfilled').length, 1);
  const rejected = results.find(result => result.status === 'rejected');
  assert.match(rejected.reason.message, /Keep at least one Bible installed/);
  assert.equal((await first.list()).length, 1);
});
test('native migration and failed import transaction leave no partial rows', async () => {
  const harness = nativeHarness(), repo = loader({ 'expo-sqlite': harness.sqlite })('src/bible/data/store.ts').repository;
  const bible = sample(); bible.books.push(bible.books[0]);
  await assert.rejects(() => repo.install(bible, 'broken'));
  assert.deepEqual(await repo.list(), []); assert.deepEqual(await repo.books('test'), []);
  assert.equal(harness.raw.prepare('SELECT COUNT(*) AS n FROM scripture_search').get().n, 0);
  await repo.install(sample(), 'okay'); assert.equal((await repo.list()).length, 1);
});
test('native delete and reinstall work when the transaction connection lacks foreign-key cascades', async () => {
  const harness = nativeHarness({ transactionForeignKeys: false });
  const { repository } = loader({ 'expo-sqlite': harness.sqlite })('src/bible/data/store.ts');
  const bible = sample();
  try {
    await repository.install(bible, 'first');
    await repository.install(secondBible(), 'keeper-fingerprint');
    await repository.remove(bible.id);
    assert.deepEqual(await repository.books(bible.id), []);
    assert.equal(await repository.chapter(bible.id, 'GEN', 1), null);
    await repository.install(bible, 'second');

    // Simulate a prior version deleting the translation but leaving its books and chapters.
    harness.raw.exec("PRAGMA foreign_keys=OFF; DELETE FROM scripture_search WHERE translation_id='test'; DELETE FROM translations WHERE id='test'; PRAGMA foreign_keys=ON;");
    await repository.install(bible, 'third');
    assert.deepEqual(await repository.export(bible.id), bible);
  } finally { harness.raw.close(); }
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
