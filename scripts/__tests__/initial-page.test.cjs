const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loader } = require('../test-support/load-ts.cjs');
test('the first laid-out pager shows Home before animated styles reach the native view', () => {
  const marker = () => null, Pager = () => null, Empty = () => null;
  const chain = new Proxy({}, { get: () => () => chain });
  const { MainScreen } = loader({
    react: { ...require('react'), useState: initial => [initial === 0 ? 400 : initial, () => {}], useEffect() {}, useMemo: factory => factory() },
    'react-native': { View: marker },
    '@expo/vector-icons': { MaterialCommunityIcons: marker },
    '@react-navigation/native': { useNavigation: () => ({}) },
    'react-native-paper': { Button: marker, IconButton: marker, useTheme: () => ({ colors: {} }) },
    'react-native-safe-area-context': { useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) },
    'react-native-gesture-handler': { Gesture: { Pan: () => chain }, GestureDetector: marker },
    'react-native-reanimated': { __esModule: true, default: { View: Pager }, useSharedValue: value => ({ value }), useAnimatedStyle: callback => callback(), Easing: {} },
    '@/src/bible/BibleProvider': { useBible: () => ({ personal: { lastRead: null, defaultTranslation: null }, translations: [], select() {} }) },
    '@/src/bible/readerData': { readerData: {} },
    '@/src/bible/TranslationPicker': { TranslationPicker: marker },
    '@/src/bible/BibleSectionToggle': { BibleSectionToggle: marker },
    '@/src/study/StudyHeader': { StudyHeader: marker },
    '@/src/screens/StudyScreen': { StudyScreen: marker },
    '@/src/screens/BooksScreen': { BooksScreen: marker },
    '@/components/tabbar/BottomTabBar': { RaisedActionButton: marker },
    '@/components/layout/AppBar': { AppBar: marker },
    '@/components/tabbar/ExpressiveTabBar': { ExpressiveTabBar: marker },
    '@/components/tabbar/TabletNavigationRail': { TabletNavigationRail: marker },
    '@/src/home/startup': { useStartup: () => ({ revealed:true, markReady() {} }) },
    '@/components/animations/MainEntrance': { MainEntrance: marker },
    '@/components/animations/Motion': { useMotionEnabled: () => true },
    '@/hooks/use-tablet-landscape': { useTabletLandscape: () => false },
    '@/hooks/use-interface-preferences': { useInterfacePreferences: () => ({ preferences: { tabletNavigationSide: 'left' } }) },
    '@/src/i18n/AppLanguageProvider': { useAppLanguage: () => ({ t: key => key }) },
    '@/src/screens/HomeScreen': { HomeScreen: Empty },
  })('src/screens/MainScreen.tsx');
  function findPager(node) {
    if (!node || typeof node !== 'object') return null;
    if (node.type === Pager) return node;
    for (const child of [node.props?.children].flat(Infinity)) { const found = findPager(child); if (found) return found; }
    return null;
  }
  const pager = findPager(MainScreen());
  assert.ok(pager);
  assert.equal(pager.props.style[0].left, -400);
  assert.deepEqual(pager.props.style[1].transform, [{ translateX: 0 }]);
  assert.equal(pager.props.children[1].props.children.type, Empty);
  assert.equal(typeof pager.props.children[1].props.children.props.onBrowseBible, 'function');
});
