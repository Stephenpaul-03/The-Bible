const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loader } = require('../../../scripts/test-support/load-ts.cjs');
const { hookHarness, find } = require('../../../scripts/test-support/hooks.cjs');
const { translate } = loader()('src/i18n/messages.ts');
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
function harness(mode) {
  const h = hookHarness(), calls = [], marker = () => null, Button = () => null, Modal = () => null, Slide = () => null;
  let bad = false, release;
  const preview = { format: 'the-bible-backup', version: 1, exportedAt: '2026-12-16T00:00:00Z', sections: ['bookmarks'], bookmarks: [], collections: [{ id: 'c', name: 'Collection' }], tags: [{ id: 't', name: 'Tag' }] };
  const { BackupSheet } = loader({
    react: h.hooks, 'react-native': { Pressable: marker, View: marker },
    'react-native-paper': { ActivityIndicator: marker, Icon: marker, ProgressBar: marker, useTheme: () => ({ colors: { primary: '#123456' } }) },
    'expo-crypto': { randomUUID: () => 'id', CryptoDigestAlgorithm: { SHA256: 'sha' }, digestStringAsync: async () => 'hash' },
    '@/components/DesignText': { DesignText: marker }, '@/src/i18n/controls': { AppButton: Button }, '@/src/settings/SettingsModal': { SettingsModal: Modal },
    '@/components/alert/AlertModal': { SlideConfirmControl: Slide },
    '@/src/i18n/AppLanguageProvider': { useAppLanguage: () => ({ t: (key, values) => translate('en-US', key, values), language: 'en-US' }) },
    '@/src/study/StudyProvider': { useStudy: () => ({ ready: true, data: { items: [], collections: [], tags: [] }, snapshot: async () => ({}), restore: async () => {} }) },
    '@/src/bible/BibleProvider': { useBible: () => ({ ready: true, translations: [], refresh: async () => {} }) }, '@/src/bible/data/store': { repository: {} },
    './service': { collectBackup: async (_, selected) => { calls.push(['export', selected]); return preview; }, restoreBackup: async (_, selected) => { calls.push(['restore', selected]); await new Promise(resolve => { release = resolve; }); return { missingTranslations: [] }; } },
    './archive': { decodeBackup: async () => { if (bad) throw new Error('Broken file'); return preview; }, encodeBackup: async () => ({ name: 'backup.json', bytes: new Uint8Array() }) },
    './files': { pickBackupFiles: async () => [{ name: 'bookmarks.json', bytes: new Uint8Array([1, 2]) }], saveBackupFile: async () => { calls.push(['share']); } },
  })('src/backup/BackupSheet.tsx');
  const render = () => { const tree = h.render(() => BackupSheet({ mode, visible: true, onDismiss() {} })); h.effects(); return tree; };
  return { render, calls, Modal, Button, Slide, bad: () => { bad = true; }, release: () => release(),
    choice: (tree, title) => find(tree, node => node.props?.title === title && node.type.name === 'Choice'),
    button: (tree, title) => find(tree, node => node.type === Button && node.props.children === title) };
}
test('export can independently choose notes and creates a share file without toggling automatic labels', async () => {
  const app = harness('export'); let tree = app.render();
  for (const title of ['Bookmarks', 'Highlights', 'Bibles']) { app.choice(tree, title).props.onPress(); tree = app.render(); }
  assert.ok(find(tree, node => node.props?.children === 'Collections and tags included'));
  app.button(tree, 'Export backup').props.onPress();
  tree = app.render(); assert.equal(find(tree, node => node.type === app.Modal).props.dismissable, false);
  await sleep(70); tree = app.render();
  assert.deepEqual(app.calls, [['export', ['notes']], ['share']]);
  assert.equal(find(tree, node => node.type === app.Modal).props.dismissable, true);
});
test('restore previews without writing, requires a selected section and blocks repeat confirms while restoring', async () => {
  const app = harness('restore'); let tree = app.render();
  assert.equal(find(tree, node => node.type === app.Slide), null);
  app.button(tree, 'Choose backup files').props.onPress(); await sleep(70); tree = app.render();
  assert.deepEqual(app.calls, []); assert.ok(find(tree, node => node.props?.children === 'bookmarks.json'));
  app.choice(tree, 'Bookmarks').props.onPress(); tree = app.render();
  assert.equal(find(tree, node => node.type === app.Slide).props.disabled, true);
  app.choice(tree, 'Bookmarks').props.onPress(); tree = app.render();
  const confirm = find(tree, node => node.type === app.Slide).props.onConfirm;
  const pending = confirm(); await sleep(50); tree = app.render();
  assert.equal(find(tree, node => node.type === app.Modal).props.dismissable, false);
  assert.equal(await confirm(), false); app.release(); assert.equal(await pending, true);
  assert.deepEqual(app.calls, [['restore', ['bookmarks']]]);
});
test('a replacement file that fails validation removes the previous restore preview', async () => {
  const app = harness('restore'); let tree = app.render();
  app.button(tree, 'Choose backup files').props.onPress(); await sleep(70); tree = app.render();
  assert.ok(find(tree, node => node.type === app.Slide));
  app.bad(); app.button(tree, 'Choose different files').props.onPress(); await sleep(70); tree = app.render();
  assert.equal(find(tree, node => node.type === app.Slide), null);
  assert.ok(find(tree, node => node.props?.children === 'Broken file'));
  assert.deepEqual(app.calls, []);
});
