const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loader } = require('../../../scripts/test-support/load-ts.cjs');
const { hookHarness, find } = require('../../../scripts/test-support/hooks.cjs');
const marker = () => null;
for (const group of ['collections', 'tags']) test(`${group}: the Tally editor saves the entered name, icon and colour together`, async () => {
  const h = hookHarness(), saved = [];
  const Layout = () => null;
  const { LabelEditor } = loader({
    react: h.hooks,
    'react-native': { Keyboard: { dismiss() {} } },
    'react-native-paper': { Text: marker, IconButton: marker, useTheme: () => ({ colors: {} }) },
    '@/components/EntityEditLayout': { EntityEditLayout: Layout },
    '@/components/alert/AlertModal': { AlertModal: marker },
    './StudyProvider': { useStudy: () => ({ ready: true, data: { items: [] }, label: async (...args) => { saved.push(args); return 'id'; } }) },
  })('src/study/LabelEditor.tsx');
  let dismissed = 0;
  const draft = { group };
  const render = () => h.render(() => LabelEditor({ draft, onDismiss: () => dismissed++ }));
  render(); h.effects();
  let editor = find(render(), node => node.type === Layout);
  editor.props.onChangeName('Hope'); editor.props.onChangeIcon('hands-pray'); editor.props.onChangeColor('#3B82F6');
  editor = find(render(), node => node.type === Layout);
  assert.equal(editor.props.canSubmit, true);
  editor.props.onSubmit(); await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(saved, [[group, 'Hope', undefined, { icon: 'hands-pray', color: '#3B82F6' }]]);
  assert.equal(dismissed, 1);
});
test('Study filters apply immediately, stay open, and reset together from the header', () => {
  const h = hookHarness(), Toolbar = () => null, Modal = () => null, List = () => null;
  const data = { version: 1, collections: [{ id: 'peace', name: 'Peace' }], tags: [], items: [1, 2].map((n) => ({ id: String(n), kind: 'bookmark', reference: { translationId: 'web', bookId: 'JHN', chapter: 1, verse: String(n) }, collectionIds: n === 1 ? ['peace'] : [], tagIds: [], text: 'Faith', note: '', translation: 'WEB', bookName: 'John', bookOrder: 42, createdAt: '2026-12-10T00:00:00Z', updatedAt: '2026-12-10T00:00:00Z' })) };
  const { StudyScreen } = loader({
    react: h.hooks,
    'react-native': { View: marker, Pressable: marker, ScrollView: marker, FlatList: List },
    'react-native-paper': { Text: marker, Icon: marker, IconButton: marker, Chip: marker, Button: marker, useTheme: () => ({ colors: {} }) },
    '@react-navigation/native': { useNavigation: () => ({}) },
    '@/components/OverflowMenu': { OverflowMenu: marker },
    '@/components/alert/AlertModal': { AlertModal: marker },
    '@/components/EmptyStates': { EmptyState: marker },
    '../study/StudyToolbar': { StudyToolbar: Toolbar },
    '@/components/animations/StaggerItem': { StaggerItem: marker },
    '../settings/SettingsModal': { SettingsModal: Modal },
    '../bible/BibleProvider': { useBible: () => ({ translations: [{ id: 'web' }] }) },
    '../bible/readerData': { readerData: {} },
    '../study/StudyProvider': { useStudy: () => ({ data, ready: true }) },
    '../study/StudyItemEditor': { StudyItemEditor: marker },
    '../study/StudyHeader': { studySections: [{ kind: 'bookmark', title: 'Bookmarks', icon: 'bookmark-outline' }] },
  })('src/screens/StudyScreen.tsx');
  const render = () => h.render(() => StudyScreen({ kind: 'bookmark' }));
  find(render(), node => node.type === Toolbar).props.onFilter();
  let tree = render(), modal = find(tree, node => node.type === Modal);
  find(modal, node => node.type?.name === 'FilterPill' && node.props.children === 'Peace').props.onPress();
  tree = render(); modal = find(tree, node => node.type === Modal);
  assert.equal(modal.props.visible, true);
  assert.equal(find(tree, node => node.type === List).props.data.length, 1);
  modal.props.headerRight.props.onPress();
  tree = render();
  assert.equal(find(tree, node => node.type === Modal).props.visible, true);
  assert.equal(find(tree, node => node.type === List).props.data.length, 2);
});
