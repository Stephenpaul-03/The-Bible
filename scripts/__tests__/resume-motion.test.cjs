const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loader } = require('../test-support/load-ts.cjs');
const { hookHarness, find } = require('../test-support/hooks.cjs');
test('Resume follows fractional page drags in both directions and passes through its clear-on-hold action', () => {
  const h = hookHarness(), marker = () => null, position = { value: 2 };
  let cleared = 0, opened = 0, timedEntrances = 0;
  class Value { constructor(value) { this.value = value; } }
  const { RaisedActionButton } = loader({
    react: h.hooks,
    'react-native': { Animated: { Value, View: marker, spring: () => ({ start() {} }) }, Pressable: marker, StyleSheet: { create: value => value }, Text: marker, View: marker },
    'react-native-reanimated': { __esModule: true, default: { View: marker }, useAnimatedStyle: callback => callback() },
    'react-native-paper': { useTheme: () => ({ colors: {} }) },
    'react-native-safe-area-context': {},
    'react-native-gesture-handler': {},
    '@/components/animations/MainEntrance': { MainEntrance: marker },
    '@/components/animations/UseFadeSlide': { useFadeSlide: () => ({ animStyle: {}, slideIn: () => timedEntrances++, slideOut: () => timedEntrances++ }) },
    '@/components/animations/Motion': { useMotionEnabled: () => true },
    '@/components/tabbar/TabBarContext': {},
    '@/components/tabbar/TabBarModePreference': {},
    '@/theme/typography': { typography: { editorial: { sectionLabel: {} } } },
    '@/hooks/use-tablet-layout': {},
  })('components/tabbar/BottomTabBar.tsx');
  const props = { visible: true, pagePosition: position, side: 'right', primaryColor: '#006B5B', action: { label: 'Resume', icon: marker, onPress: () => opened++, onLongPress: () => cleared++ } };
  const render = () => h.render(() => RaisedActionButton(props));
  for (const value of [2, 1.75, 1.25, 1, 1.5, 2]) {
    position.value = value; const tree = render(); h.effects();
    const style = tree.props.style.at(-1);
    assert.equal(style.opacity, value - 1); assert.equal(style.transform[0].translateX, (2 - value) * 80);
  }
  assert.equal(timedEntrances, 0);
  find(render(), node => node.props?.accessibilityRole === 'button').props.onLongPress();
  assert.equal(cleared, 1); assert.equal(opened, 0);
});
