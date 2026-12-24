const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loader } = require('../../../scripts/test-support/load-ts.cjs');
const { hookHarness, find } = require('../../../scripts/test-support/hooks.cjs');
const marker = () => null;
const { translate } = loader()('src/i18n/messages.ts');
const appLanguage = { useAppLanguage: () => ({ t: (key, values) => translate('en-US', key, values) }) };
for (const group of ['collections', 'tags']) test(`${group}: the Tally editor saves the entered name, icon and colour together`, async () => {
  const h = hookHarness(), saved = [];
  const Layout = () => null;
  const { LabelEditor } = loader({
    '@/src/i18n/AppLanguageProvider': appLanguage,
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
function studyHarness(kind = 'bookmark') {
  const h = hookHarness(), Toolbar = () => null, Modal = () => null, List = () => null, Recovery = () => null;
  const data = { version: 1, collections: [{ id: 'peace', name: 'Peace' }], tags: [], items: [1, 2].map((n) => ({ id: String(n), kind, color: n === 1 ? '#E9BD58' : '#84BFA1', reference: { translationId: 'web', bookId: 'JHN', chapter: 1, verse: String(n) }, collectionIds: n === 1 ? ['peace'] : [], tagIds: [], text: 'Faith', note: '', translation: 'WEB', bookName: 'John', bookOrder: 42, createdAt: '2026-12-10T00:00:00Z', updatedAt: '2026-12-10T00:00:00Z' })) };
  const { StudyScreen } = loader({
    '@/src/i18n/AppLanguageProvider': appLanguage,
    '@/src/i18n/controls': { AppButton: marker },
    '@/components/DesignText': { DesignText: marker },
    react: h.hooks,
    'react-native': { View: marker, Pressable: marker, ScrollView: marker, FlatList: List },
    'react-native-paper': { Text: marker, Icon: marker, IconButton: marker, Chip: marker, Button: marker, useTheme: () => ({ colors: { primary: '#006B5B', onPrimary: '#FFFFFF' } }) },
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
    '../study/StudyUnavailableModal': { StudyUnavailableModal: Recovery },
    '../study/StudyItemCard': { StudyItemCard: marker },
    '../study/StudyItemEditor': { StudyItemEditor: marker },
    '../study/StudyHeader': { studySections: [{ kind, title: 'Study', icon: 'bookmark-outline' }] },
  })('src/screens/StudyScreen.tsx');
  return { render: () => h.render(() => StudyScreen({ kind })), Toolbar, Modal, List, Recovery };
}
test('Study filters apply immediately, stay open, and reset together from the header', () => {
  const { render, Toolbar, Modal, List } = studyHarness();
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

test('highlight colour and non-default sort pills share the horizontal primary-coloured row and reset independently', () => {
  const { render, Toolbar, Modal, List } = studyHarness('highlight');
  find(render(), node => node.type === Toolbar).props.sortActions.find(action => action.key === 'oldest').onPress();
  find(render(), node => node.type === Toolbar).props.onFilter();
  let tree = render();
  find(find(tree, node => node.type === Modal), node => node.type?.name === 'FilterPill' && node.props.children === 'Gold').props.onPress();
  tree = render(); assert.equal(find(tree, node => node.type === List).props.data.length, 1);
  const row = find(tree, node => node.props?.horizontal === true);
  const sort = find(row, node => node.type?.name === 'SelectionPill' && node.props.children === 'Oldest First');
  const colour = find(row, node => node.type?.name === 'SelectionPill' && node.props.children === 'Gold Highlights');
  assert.ok(sort); assert.ok(colour);
  assert.equal(sort.type(sort.props).props.style.backgroundColor, '#006B5B');
  colour.props.onClose(); tree = render(); assert.equal(find(tree, node => node.type === List).props.data.length, 2);
  assert.ok(find(tree, node => node.props?.children === 'Oldest First'));
  sort.props.onClose(); assert.equal(find(render(), node => node.props?.children === 'Oldest First'), null);
});

test('a verse that becomes unreadable after opening uses a retained recovery sheet instead of a dead study card', async () => {
  const app = studyHarness(); let tree = app.render();
  const list = find(tree, node => node.type === app.List);
  const item = list.props.data[0];
  list.props.renderItem({ item, index: 0 }).props.children.props.onOpen(item);
  await new Promise(resolve => setImmediate(resolve));
  tree = app.render(); let modal = find(tree, node => node.type === app.Recovery);
  assert.equal(modal.props.visible, true); assert.equal(modal.props.passage.issue, 'readError');
  modal.props.onDismiss(); tree = app.render(); modal = find(tree, node => node.type === app.Recovery);
  assert.equal(modal.props.visible, false); assert.equal(modal.props.source.id, item.id);
});
