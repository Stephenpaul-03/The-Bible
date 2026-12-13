const { test } = require('node:test');
const assert = require('node:assert/strict');
const React = require('react');
const { loader } = require('../../../scripts/test-support/load-ts.cjs');
const { translate } = loader()('src/i18n/messages.ts');
function harness(kind, existing = false, failRemove = false) {
  let scope = 'outer', index = 0, dismissed = 0;
  const scopes = { outer: [], form: [] }, saved = [], removed = [];
  function state(initial) {
    const cells = scopes[scope], slot = index++;
    if (!(slot in cells)) cells[slot] = typeof initial === 'function' ? initial() : initial;
    return [cells[slot], value => { cells[slot] = typeof value === 'function' ? value(cells[slot]) : value; }];
  }
  const marker = () => null, Modal = () => null, Picker = () => null, Button = () => null, Input = () => null, DeleteButton = () => null, Alert = () => null;
  const { StudyItemEditor } = loader({
    '@/src/i18n/AppLanguageProvider': { useAppLanguage: () => ({ t: (key, values) => translate('en-US', key, values) }) },
    '@/src/i18n/controls': { AppButton: Button, AppTextInput: Input },
    react: { ...React, useState: state, useRef: initial => state({ current: initial })[0], useEffect() {} },
    'react-native': { View: marker, Pressable: marker, Keyboard: { dismiss() {} } },
    'react-native-paper': { Button, Icon: marker, Text: marker, TextInput: Input, IconButton: DeleteButton, useTheme: () => ({ colors: {} }) },
    '@/src/settings/SettingsModal': { SettingsModal: Modal },
    './StudyProvider': { useStudy: () => ({ ready: true, save: async value => { saved.push(value); }, remove: async id => { if (failRemove) throw new Error('Delete failed'); removed.push(id); } }) },
    './LabelPicker': { LabelPicker: Picker },
    '@/components/alert/AlertModal': { AlertModal: Alert },
  })('src/study/StudyItemEditor.tsx');
  const draft = { kind, reference: { translationId: 'web', bookId: 'GEN', chapter: 1, verse: '1' }, bookName: 'Genesis', translation: 'WEB', text: 'In the beginning', note: '', color: '#E9BD58', collectionIds: [], tagIds: [] };
  if (existing) draft.id = 'saved-item';
  const form = StudyItemEditor({ draft, onDismiss: () => dismissed++ });
  const render = () => { scope = 'form'; index = 0; return form.type(form.props); };
  function find(node, type, predicate = () => true) {
    if (!node || typeof node !== 'object') return null;
    if (node.type === type && predicate(node)) return node;
    for (const child of [node.props?.children].flat(Infinity)) { const match = find(child, type, predicate); if (match) return match; }
    return null;
  }
  return { render, find, Modal, Picker, Button, Input, DeleteButton, Alert, saved, removed, get dismissed() { return dismissed; } };
}
for (const kind of ['note', 'highlight']) test(`${kind} header pickers preserve unsaved edits and save both label selections together`, async () => {
  const h = harness(kind);
  let tree = h.render();
  const modal = () => h.find(tree, h.Modal);
  const headerButton = icon => h.find(modal().props.headerActions, h.Button, node => node.props.icon === icon);
  if (kind === 'note') h.find(tree, h.Input).props.onChangeText('Keep this unsaved note');
  headerButton('folder-outline').props.onPress(); tree = h.render();
  assert.equal(modal().props.dismissable, false);
  assert.equal(modal().props.keyboardAware, true);
  assert.equal(modal().props.keyboardScrollEnabled, false);
  assert.equal(modal().props.freezeLayout, true);
  let picker = h.find(tree, h.Picker);
  assert.equal(picker.props.visible, true); assert.equal(picker.props.group, 'collections');
  picker.props.onChange(['collection-1']); picker.props.onDismiss(); tree = h.render();
  assert.equal(h.find(tree, h.Picker).props.visible, false);
  assert.equal(modal().props.dismissable, false); // Ownership stays with the child through its exit.
  h.find(tree, h.Picker).props.onHidden(); tree = h.render();
  assert.equal(modal().props.keyboardAware, true);
  assert.equal(modal().props.freezeLayout, false);
  headerButton('tag-outline').props.onPress(); tree = h.render();
  picker = h.find(tree, h.Picker); assert.equal(picker.props.group, 'tags');
  picker.props.onChange(['tag-1', 'tag-2']); picker.props.onDismiss(); picker.props.onHidden(); tree = h.render();
  assert.equal(h.saved.length, 0);
  assert.match(headerButton('folder-outline').props.accessibilityLabel, /1 selected/);
  assert.match(headerButton('tag-outline').props.accessibilityLabel, /2 selected/);
  if (kind === 'note') assert.equal(h.find(tree, h.Input).props.value, 'Keep this unsaved note');
  h.find(tree, h.Button, node => node.props.children === 'Save').props.onPress();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(h.saved.length, 1);
  assert.deepEqual(h.saved[0].collectionIds, ['collection-1']);
  assert.deepEqual(h.saved[0].tagIds, ['tag-1', 'tag-2']);
  assert.equal(h.dismissed, 1);
});
test('cancelling the note editor does not persist label assignments', () => {
  const h = harness('note'); let tree = h.render();
  const modal = h.find(tree, h.Modal);
  h.find(modal.props.headerActions, h.Button, node => node.props.icon === 'folder-outline').props.onPress(); tree = h.render();
  h.find(tree, h.Picker).props.onChange(['collection-1']);
  modal.props.onDismiss();
  assert.equal(h.saved.length, 0); assert.equal(h.dismissed, 1);
});

for (const kind of ['bookmark', 'highlight', 'note']) test(`${kind} can be deleted from its edit header only after confirmation`, async () => {
  const h = harness(kind, true); let tree = h.render();
  const modal = h.find(tree, h.Modal);
  assert.equal(modal.props.headerRight.props.accessibilityLabel, translate('en-US', `study.delete.${kind}`));
  modal.props.headerRight.props.onPress(); tree = h.render();
  const alert = h.find(tree, h.Alert); assert.equal(alert.props.isOpen, true); assert.deepEqual(h.removed, []);
  assert.equal(await alert.props.onConfirm(), true);
  assert.deepEqual(h.removed, ['saved-item']); assert.equal(h.dismissed, 1); assert.equal(h.saved.length, 0);
});
test('failed deletion keeps the edit form and its unsaved note', async () => {
  const h = harness('note', true, true); let tree = h.render();
  h.find(tree, h.Input).props.onChangeText('Unsaved note');
  h.find(tree, h.Modal).props.headerRight.props.onPress(); tree = h.render();
  assert.equal(await h.find(tree, h.Alert).props.onConfirm(), false);
  tree = h.render(); assert.equal(h.find(tree, h.Input).props.value, 'Unsaved note'); assert.equal(h.dismissed, 0);
});
