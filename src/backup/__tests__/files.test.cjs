const { test } = require('node:test');
const { Buffer } = require('node:buffer');
const assert = require('node:assert/strict');
const { loader } = require('../../../scripts/test-support/load-ts.cjs');
function android({ granted = true, failWrite = false } = {}) {
  const calls = [];
  class File {
    exists = true;
    create() { calls.push(['cache']); }
    write(bytes) { this.bytes = bytes; }
    async base64() { return Buffer.from(this.bytes).toString('base64'); }
    delete() { calls.push(['delete-cache']); }
  }
  const { saveBackupFile } = loader({
    'react-native': { Platform: { OS: 'android' } },
    'expo-file-system': { File, Paths: { cache: 'cache' } },
    'expo-document-picker': {},
    'expo-file-system/legacy': { EncodingType: { Base64: 'base64' }, StorageAccessFramework: {
      requestDirectoryPermissionsAsync: async () => ({ granted, directoryUri: 'content://chosen-folder' }),
      createFileAsync: async (...args) => { calls.push(['create', ...args]); return 'content://backup'; },
      writeAsStringAsync: async (...args) => { if (failWrite) throw new Error('disk full'); calls.push(['write', ...args]); },
      deleteAsync: async uri => { calls.push(['remove-partial', uri]); },
    } },
    // If the Android path accidentally imports this missing native module, the test fails.
    'expo-sharing': null,
  })('src/backup/files.ts');
  return { saveBackupFile, calls };
}
test('Android exports directly to the chosen folder without loading ExpoSharing', async () => {
  const h = android(), bytes = new Uint8Array([0, 1, 255, 32]);
  assert.equal(await h.saveBackupFile({ name: 'backup.zip', bytes }), true);
  assert.deepEqual(h.calls, [['cache'], ['create', 'content://chosen-folder', 'backup.zip', 'application/zip'], ['write', 'content://backup', Buffer.from(bytes).toString('base64'), { encoding: 'base64' }], ['delete-cache']]);
});
test('cancelling the Android folder picker writes nothing', async () => {
  const h = android({ granted: false });
  assert.equal(await h.saveBackupFile({ name: 'backup.json', bytes: new Uint8Array() }), false);
  assert.deepEqual(h.calls, []);
});
test('a failed destination write cleans up the partial file and the cache', async () => {
  const h = android({ failWrite: true });
  await assert.rejects(() => h.saveBackupFile({ name: 'backup.json', bytes: new Uint8Array() }), /disk full/);
  assert.deepEqual(h.calls.slice(-2), [['remove-partial', 'content://backup'], ['delete-cache']]);
});
