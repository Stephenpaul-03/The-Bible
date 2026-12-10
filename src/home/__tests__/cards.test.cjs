const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loader } = require('../../../scripts/test-support/load-ts.cjs');
const { hookHarness, find } = require('../../../scripts/test-support/hooks.cjs');
const flush = () => new Promise(resolve => setImmediate(resolve));
test('Home hides a reading card until both its name and scripture resolve, including a changed reference', async () => {
  const outer = hookHarness(), card = hookHarness();
  let hooks = outer.hooks;
  const fakeReact = new Proxy({}, { get: (_, name) => hooks[name] });
  const marker = () => null, Grid = () => null;
  let resolveBooks, resolveChapter;
  const books = new Promise(resolve => { resolveBooks = resolve; });
  let chapter = new Promise(resolve => { resolveChapter = resolve; });
  const reference = { translationId: 'web', bookId: 'JHN', chapter: 1 };
  const translation = { id: 'web', abbreviation: 'WEB', language: 'en' };
  const { HomeScreen } = loader({
    react: fakeReact,
    'react-native': { Pressable: marker, ScrollView: marker, View: marker },
    'react-native-paper': { Text: marker, Icon: marker, Button: marker, ActivityIndicator: marker, useTheme: () => ({ colors: {} }) },
    'react-native-safe-area-context': { useSafeAreaInsets: () => ({ left: 0, right: 0 }) },
    '@react-navigation/native': { useNavigation: () => ({}) },
    '@/components/EqualColumnGrid': { EqualColumnGrid: Grid },
    '@/components/animations/Motion': { MotionEntranceScope: marker, MotionItem: marker },
    '@/src/bible/BibleProvider': { useBible: () => ({ personal: { lastRead: reference, history: [1, 2, 3].map(chapter => ({ ...reference, chapter, at: new Date(chapter * 1000).toISOString() })) }, translations: [translation], ready: true }) },
    '@/src/bible/readerData': { readerData: { peekBooks: () => undefined, peekChapter: () => undefined, books: () => books, chapter: () => chapter } },
    '@/src/study/StudyProvider': { useStudy: () => ({ ready: true, data: { items: [] } }) },
    '@/src/study/StudyItemEditor': { StudyItemEditor: marker },
  })('src/screens/HomeScreen.tsx');
  const tree = outer.render(() => HomeScreen({ onBrowseBible() {} }));
  assert.equal(find(tree, node => node.type === Grid).props.columns, 3);
  assert.equal(find(tree, node => node.type === Grid).props.items.length, 3);
  const element = find(tree, node => node.type?.name === 'ReadingCard');
  hooks = card.hooks;
  let props = element.props;
  const render = () => card.render(() => element.type(props));
  assert.equal(render(), null); card.effects();
  resolveChapter({ number: 1, verses: [{ number: '1', text: 'Scripture ready.' }] }); await flush();
  assert.equal(render(), null);
  resolveBooks([{ id: 'JHN', name: 'John' }]); await flush();
  assert.ok(render());
  chapter = new Promise(resolve => { resolveChapter = resolve; });
  props = { ...props, reference: { ...reference, chapter: 2 } };
  assert.equal(render(), null); card.effects();
  resolveChapter({ number: 2, verses: [{ number: '1', text: 'New chapter.' }] }); await flush();
  assert.ok(render());
});
