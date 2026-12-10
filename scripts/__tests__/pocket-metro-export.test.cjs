const { test } = require('node:test');
const assert = require('node:assert/strict');
const { mkdtemp, mkdir, writeFile, rm } = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
async function fixture(t, overrides = {}) {
  const root = await mkdtemp(path.join(os.tmpdir(), 'bible-export-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(path.join(root, 'assets'));
  const metadata = overrides.metadata ?? { fileMetadata: { android: { bundle: 'entry.js', assets: [{ path: 'assets/a1' }] } } };
  const assetmap = overrides.assetmap ?? { font: { httpServerLocation: '/assets/fonts', name: 'Lora', type: 'ttf', scales: [1], fileHashes: ['a1'] } };
  for (const [name, content] of Object.entries({ 'metadata.json': JSON.stringify(metadata), 'assetmap.json': JSON.stringify(assetmap), 'app.config.json': '{}', 'entry.js': 'test', 'assets/a1': 'font' })) await writeFile(path.join(root, name), content);
  return root;
}
test('catches assets referenced only by assetmap.json, which metadata-only validation misses', async t => {
  const { validatePocketMetroExport } = await import('../validate-pocket-metro.mjs');
  const root = await fixture(t, { assetmap: {
    font: { httpServerLocation: '/assets/fonts', name: 'Lora', type: 'ttf', scales: [1], fileHashes: ['a1'] },
    image: { httpServerLocation: '/assets/images', name: 'back-icon', type: 'png', scales: [1, 2], fileHashes: ['b2', 'c3'] },
  } });
  await assert.rejects(validatePocketMetroExport(root), /assets\/b2\nassets\/c3/);
  await writeFile(path.join(root, 'assets/b2'), 'image 1'); await writeFile(path.join(root, 'assets/c3'), 'image 2');
  assert.equal((await validatePocketMetroExport(root)).files.length, 4);
});
test('matches Pocket Metro first-file handling of duplicate scales', async t => {
  const { validatePocketMetroExport } = await import('../validate-pocket-metro.mjs');
  const root = await fixture(t, { assetmap: { font: { httpServerLocation: '/assets/fonts', name: 'Lora', type: 'ttf', scales: [1, 1], fileHashes: ['a1', 'ffff'] } } });
  assert.equal((await validatePocketMetroExport(root)).assetCount, 1);
});
test('rejects mixed-platform exports, bytecode, unsafe paths and missing metadata', async t => {
  const { validatePocketMetroExport } = await import('../validate-pocket-metro.mjs');
  const root = await fixture(t);
  await writeFile(path.join(root, 'metadata.json'), JSON.stringify({ fileMetadata: { android: { bundle: 'entry.js' }, ios: { bundle: 'ios.js' } } }));
  await assert.rejects(validatePocketMetroExport(root), /Android-only/);
  for (const bundle of ['entry.hbc', '../entry.js']) {
    await writeFile(path.join(root, 'metadata.json'), JSON.stringify({ fileMetadata: { android: { bundle } } }));
    await assert.rejects(validatePocketMetroExport(root), /JavaScript|Unsafe/);
  }
  await rm(path.join(root, 'metadata.json'));
  await assert.rejects(validatePocketMetroExport(root), /ENOENT/);
});
