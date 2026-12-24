const { withMainApplication, withDangerousMod } = require('expo/config-plugins');
const fs = require('node:fs/promises');
const path = require('node:path');
module.exports = function withReaderImmersive(config) {
  config = withMainApplication(config, mod => {
    if (mod.modResults.contents.includes('add(BibleImmersivePackage())')) return mod;
    const marker = 'PackageList(this).packages.apply {';
    if (mod.modResults.language !== 'kt' || !mod.modResults.contents.includes(marker)) throw new Error('Reader immersive: unsupported MainApplication template.');
    mod.modResults.contents = mod.modResults.contents.replace(marker, `${marker}\n              add(BibleImmersivePackage())`);
    return mod;
  });
  return withDangerousMod(config, ['android', async mod => {
    const namespace = mod.android?.package;
    if (!namespace || !/^[a-zA-Z_]\w*(?:\.[a-zA-Z_]\w*)+$/.test(namespace)) throw new Error('Reader immersive: invalid Android package.');
    const root = mod.modRequest.projectRoot;
    const destination = path.join(mod.modRequest.platformProjectRoot, 'app/src/main/java', ...namespace.split('.'));
    await fs.mkdir(destination, { recursive: true });
    for (const file of ['BibleImmersiveModule.kt', 'BibleImmersivePackage.kt']) {
      const source = await fs.readFile(path.join(root, 'native/immersive', file), 'utf8');
      await fs.writeFile(path.join(destination, file), source.replaceAll('__APP_PACKAGE__', namespace));
    }
    return mod;
  }]);
};
