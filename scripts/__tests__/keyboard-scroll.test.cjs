const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loader } = require('../test-support/load-ts.cjs');
test('opening a child editor disables keyboard scrolling without replacing the parent form tree', () => {
  const refs = []; let cursor = 0;
  const React = { useRef(initial) { return refs[cursor++] ?? (refs[cursor - 1] = { current: initial }); } };
  const ScrollView = () => null, KeyboardAwareScrollView = () => null;
  const { SettingsModal } = loader({
    react: React,
    'react-native': { Platform: { OS: 'android' }, ScrollView, View: () => null, StyleSheet: { create: value => value } },
    'react-native-paper': { useTheme: () => ({ colors: {} }), IconButton: () => null },
    'react-native-keyboard-controller': { KeyboardAwareScrollView },
    '@/components/DesignText': { DesignText: () => null },
    '@/src/i18n/AppLanguageProvider': { useAppLanguage: () => ({ t: key => key }) },
    '@/components/animations/StaggerItem': { StaggerItem: () => null },
    '@/components/modal/modal': { AnimatedPaperModal: () => null },
    '@/components/modal/ModalCloseButton': { ModalCloseButton: () => null },
    '@/components/modal/SheetHandle': { SettingsSheetHandle: () => null },
  })('src/settings/SettingsModal.tsx');
  const child = 'unsaved-note-form';
  const render = aware => { cursor = 0; return SettingsModal({ visible: true, onDismiss() {}, title: 'Note', keyboardAware: aware, children: child, headerActions: 'label-picker-buttons' }).props.children.find(node => node && (node.type === ScrollView || node.type === KeyboardAwareScrollView)); };
  const initial = render(true), childEditorOpen = render(false), restored = render(true);
  assert.equal(initial.type, KeyboardAwareScrollView);
  assert.equal(childEditorOpen.type, initial.type);
  assert.equal(childEditorOpen.props.enabled, false);
  assert.equal(childEditorOpen.props.children, child);
  assert.equal(restored.type, initial.type); assert.equal(restored.props.enabled, true);
});
