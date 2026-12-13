const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loader } = require('../../../scripts/test-support/load-ts.cjs');
const { hookHarness, find } = require('../../../scripts/test-support/hooks.cjs');
test('book entrances follow testament changes and retain their state across page visits', async () => {
  const h = hookHarness(), marker = () => null, Grid = () => null, Scope = () => null;
  const { translate } = loader()('src/i18n/messages.ts');
  const { BooksScreen } = loader({
    '@/src/i18n/AppLanguageProvider': { useAppLanguage: () => ({ t: (key, values) => translate('en-US', key, values) }) },
    '@/src/i18n/controls': { AppButton: marker, AppSearchbar: marker },
    '@/components/DesignText': { DesignText: marker },
    react: h.hooks,
    'react-native': { View: marker, ScrollView: marker, Pressable: marker },
    'react-native-paper': { ActivityIndicator: marker, Button: marker, Icon: marker, Searchbar: marker, Text: marker, useTheme: () => ({ colors: {} }) },
    '@react-navigation/native': { useNavigation: () => ({}) },
    '@/components/EqualColumnGrid': { EqualColumnGrid: Grid },
    '@/components/EmptyStates': { EmptyState: marker },
    '../bible/BibleProvider': { useBible: () => ({ ready: true, personal: { defaultTranslation: 'web' }, translations: [{ id: 'web' }] }) },
    '../bible/readerData': { readerData: { books: async () => [{ id: 'GEN', name: 'Genesis', section: 'Old Testament', chapters: [1] }, { id: 'MAT', name: 'Matthew', section: 'New Testament', chapters: [1] }] } },
    '@/components/animations/Motion': { MotionItem: marker, MotionEntranceScope: Scope },
    '../bible/ChapterPicker': { ChapterPicker: marker },
    '@/components/animations/FlowDisclosure': { FlowDisclosure: marker },
  })('src/screens/BooksScreen.tsx');
  const onSectionsChange = () => {};
  let active = false, section = 'Old Testament';
  const render = () => h.render(() => BooksScreen({ active, section, searchOpen: false, hasResume: false, onSectionsChange }));
  render(); h.effects(); await new Promise(resolve => setImmediate(resolve));
  let tree = render(); let grid = find(tree, n => n.type === Grid);
  assert.equal(grid.props.renderItem(grid.props.items[0], 0).props.active, false);
  active = true; tree = render(); h.effects();
  const oldKey = find(tree, n => n.type === Scope).key;
  grid = find(tree, n => n.type === Grid);
  assert.equal(grid.props.renderItem(grid.props.items[0], 0).props.active, true);
  active = false; tree = render(); h.effects();
  assert.equal(find(tree, n => n.type === Scope).key, oldKey);
  grid = find(tree, n => n.type === Grid);
  assert.equal(grid.props.renderItem(grid.props.items[0], 0).props.active, true);
  active = true; tree = render(); h.effects();
  assert.equal(find(tree, n => n.type === Scope).key, oldKey);
  section = 'New Testament'; tree = render();
  assert.notEqual(find(tree, n => n.type === Scope).key, oldKey);
  section = 'Old Testament'; tree = render();
  assert.equal(find(tree, n => n.type === Scope).key, oldKey);
});
