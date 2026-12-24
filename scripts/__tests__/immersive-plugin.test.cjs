const { test } = require('node:test');
const assert = require('node:assert/strict');
const { mkdtemp, readFile, rm } = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const Module = require('node:module');
const fs = require('node:fs');
function plugin() {
  const filename = path.resolve('plugins/withReaderImmersive.js');
  const loaded = new Module(filename, module); let main, dangerous;
  loaded.require = id => id === 'expo/config-plugins' ? {
    withMainApplication: (config, mod) => { main = mod; return config; },
    withDangerousMod: (config, [,mod]) => { dangerous = mod; return config; },
  } : require(id);
  loaded._compile(fs.readFileSync(filename, 'utf8'), filename);
  loaded.exports({}); return { main, dangerous };
}
test('native prebuild registration is idempotent and targets the configured Android namespace', async () => {
  const mods = plugin(), directory = await mkdtemp(path.join(os.tmpdir(), 'bible-immersive-'));
  try {
    const main = { modResults: { language: 'kt', contents: 'val packages = PackageList(this).packages.apply {\n}' } };
    mods.main(main); mods.main(main);
    assert.equal(main.modResults.contents.match(/add\(BibleImmersivePackage\(\)\)/g).length, 1);
    const config = { android: { package: 'app.bible.example' }, modRequest: { projectRoot: process.cwd(), platformProjectRoot: directory } };
    await mods.dangerous(config);
    const module = await readFile(path.join(directory, 'app/src/main/java/app/bible/example/BibleImmersiveModule.kt'), 'utf8');
    const pkg = await readFile(path.join(directory, 'app/src/main/java/app/bible/example/BibleImmersivePackage.kt'), 'utf8');
    assert.match(module, /^package app\.bible\.example/); assert.match(module, /getName\(\) = "BibleImmersive"/);
    assert.match(pkg, /listOf\(BibleImmersiveModule\(context\)\)/);
    assert.throws(() => mods.main({ modResults: { language: 'java', contents: 'other template' } }), /unsupported/);
  } finally { await rm(directory, { recursive: true, force: true }); }
});
