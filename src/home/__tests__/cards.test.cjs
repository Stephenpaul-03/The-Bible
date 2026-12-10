const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loader } = require('../../../scripts/test-support/load-ts.cjs');
const { hookHarness, find } = require('../../../scripts/test-support/hooks.cjs');
const flush = () => new Promise(resolve => setImmediate(resolve));
const reference = (bookId = 'GEN', translationId = 'web') => ({ translationId, bookId, chapter: 1 });

test('Home waits for every preview and ignores offsets when deciding whether content changed', async () => {
  const h = hookHarness(), pending = new Map(); let reads = 0;
  const { useHomePreviews } = loader({
    react: h.hooks,
    '../bible/readerData': { readerData: {
      books: async () => [{ id: 'GEN', name: 'Genesis' }, { id: 'JHN', name: 'John' }],
      chapter: ref => { reads++; return new Promise(resolve => pending.set(`${ref.translationId}:${ref.bookId}`, resolve)); },
    } },
  })('src/home/useHomePreviews.ts');
  let refs = [reference(), reference('JHN')];
  const render = () => h.render(() => useHomePreviews(refs, true));
  assert.equal(render().data, null); h.effects();
  pending.get('web:GEN')({ number: 1, verses: [] }); await flush();
  assert.equal(render().data, null);
  pending.get('web:JHN')({ number: 1, verses: [] }); await flush();
  const data = render().data; assert.ok(data); assert.equal(Object.keys(data).length, 2);
  refs = refs.map(ref => ({ ...ref, offset: 500 }));
  assert.equal(render().data, data); h.effects(); assert.equal(reads, 2);
  refs = [reference('GEN', 'kjv')];
  assert.equal(render().data, null); h.effects();
  pending.get('kjv:GEN')({ number: 1, verses: [] }); await flush(); assert.ok(render().data);
});
test('slow stale previews cannot replace a newer translation and failures settle for retry', async () => {
  const h = hookHarness(), pending = {};
  const { useHomePreviews } = loader({ react: h.hooks, '../bible/readerData': { readerData: {
    books: async () => [{ id: 'GEN', name: 'Genesis' }], chapter: ref => new Promise((resolve, reject) => { pending[ref.translationId] = { resolve, reject }; }),
  } } })('src/home/useHomePreviews.ts');
  let refs = [reference()]; const render = () => h.render(() => useHomePreviews(refs, true));
  render(); h.effects(); refs = [reference('GEN', 'kjv')]; render(); h.effects();
  pending.web.resolve({ number: 1, verses: [] }); await flush(); assert.equal(render().data, null);
  pending.kjv.reject(new Error('Read failed')); await flush();
  let result = render(); assert.match(result.get(refs[0]).error, /Read failed/);
  result.retry(); assert.equal(render().data, null); h.effects();
  pending.kjv.resolve({ number: 1, verses: [] }); await flush(); assert.ok(render().get(refs[0]).content);
});
test('loaded recent cards use book icons, horizontal single-line content, and stagger only after the dashboard is ready', () => {
  const h = hookHarness(), Grid = () => null, Motion = () => null, marker = () => null;
  let ready = false;
  const ref = reference();
  const personal = { lastRead: ref, history: [1, 2, 3].map(chapter => ({ ...ref, chapter, at: new Date(chapter * 1000).toISOString() })) };
  const preview = { name: 'Genesis', content: { number: 1, verses: [] } };
  const { HomeScreen } = loader({
    react: h.hooks,
    'react-native': { Pressable: marker, ScrollView: marker, View: marker },
    'react-native-paper': { Text: marker, Icon: marker, Button: marker, ActivityIndicator: marker, useTheme: () => ({ colors: {} }) },
    'react-native-safe-area-context': { useSafeAreaInsets: () => ({ left: 0, right: 0 }) },
    '@react-navigation/native': { useNavigation: () => ({}) },
    '@/components/EqualColumnGrid': { EqualColumnGrid: Grid },
    '@/src/home/startup': { useStartup: () => ({ revealed:true, markReady() {} }) },
    '@/components/animations/MainEntrance': { MainEntrance: Motion },
    '@/components/animations/Motion': { MotionEntranceScope: marker, MotionItem: Motion },
    '@/src/bible/BibleProvider': { useBible: () => ({ personal, translations: [{ id: 'web', abbreviation: 'WEB', language: 'en' }], ready: true }) },
    '@/src/bible/readerData': { readerData: {} },
    '@/src/home/useHomePreviews': { useHomePreviews: () => ({ data: ready ? {} : null, get: () => preview, retry() {} }) },
    '@/src/study/StudyProvider': { useStudy: () => ({ ready: true, data: { items: [] } }) },
    '@/src/study/StudyItemCard': { StudyItemCard: marker },
    '@/src/study/StudyItemEditor': { StudyItemEditor: marker },
  })('src/screens/HomeScreen.tsx');
  const render = () => h.render(() => HomeScreen({ onBrowseBible() {} }));
  assert.equal(find(render(), node => node.type === Motion), null);
  ready = true; let tree = render();
  const grid = find(tree, node => node.type === Grid); assert.equal(grid.props.columns, 3);
  const entrance = grid.props.renderItem(ref, 1); assert.equal(entrance.props.delay, 600); assert.equal(entrance.props.initiallyVisible, undefined);
  const card = entrance.props.children; tree = card.type(card.props);
  assert.ok(find(tree, node => node.props?.source === 'leaf'));
  assert.equal(find(tree, node => node.props?.children === 'WEB'), null);
  assert.equal(find(tree, node => node.props?.accessibilityRole === 'button').props.style.flexDirection, 'row');
  assert.equal(tree.props.style.minHeight, 60);
  assert.equal(find(tree, node => node.props?.accessibilityRole === 'button').props.style.justifyContent, 'center');
  assert.equal(find(tree, node => node.props?.numberOfLines === 1).props.style.flex, undefined);
  assert.ok(find(tree, node => node.props?.numberOfLines === 1 && node.props.children.join('') === 'Genesis 1'));
  personal.lastRead = null;
  tree = render();
  assert.ok(find(tree, node => node.props?.children === 'A MOMENT IN THE WORD'));
  assert.ok(find(tree, node => node.props?.children === 'Start Reading'));
  assert.equal(find(tree, node => node.type === Grid).props.items.length, 3);
  assert.equal(find(tree, node => node.props?.primary === true), null);
});
