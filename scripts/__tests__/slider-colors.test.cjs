const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loader } = require('../test-support/load-ts.cjs');
const { hookHarness, find } = require('../test-support/hooks.cjs');
test('slider icons and labels share fractional drag colours before the selected value changes', () => {
  const h = hookHarness(), marker = () => null;
  let events = {};
  const chain = new Proxy({}, { get: (_, name) => (...args) => { events[name] = args[0]; return chain; } });
  const colors = { onSurfaceVariant: '#6C6458', onPrimary: '#FFFFFF' };
  const position = { value: 0 };
  const { PagerToggle } = loader({
    react: h.hooks,
    'react-native': { Pressable: marker, View: marker },
    'react-native-paper': { Text: marker, useTheme: () => ({ colors }) },
    '@expo/vector-icons': { MaterialCommunityIcons: marker },
    './animations/Motion': { useMotionEnabled: () => true },
    'react-native-gesture-handler': { Gesture: { Pan: () => chain }, GestureDetector: marker },
    'react-native-reanimated': { __esModule: true, default: { View: marker, createAnimatedComponent: c => c }, useSharedValue: value => h.hooks.useRef({ value }).current, useAnimatedStyle: fn => fn(), interpolateColor: (weight, _, palette) => ({ weight, palette }), cancelAnimation() {}, withTiming: value => value, runOnJS: fn => fn },
  })('components/PagerToggle.tsx');
  const render = () => h.render(() => PagerToggle({ options: [{ title:'Collections', icon:'folder' }, { title:'Tags', icon:'tag' }], position, selected:0, onSelect() {} }));
  let tree = render();
  find(tree, n => n.props.onLayout).props.onLayout({ nativeEvent:{ layout:{ width:308 } } });
  tree = render(); events.onStart(); events.onUpdate({ translationX:75 });
  assert.equal(position.value, .5);
  for (const title of ['Collections','Tags']) {
    const option = find(tree, n => n.props.option?.title === title);
    const rendered = option.type(option.props);
    assert.equal(rendered.props.accessibilityState.selected, title === 'Collections');
    const [icon, text] = rendered.props.children;
    assert.deepEqual(icon.props.style.color, { weight:.5, palette:[colors.onSurfaceVariant,colors.onPrimary] });
    assert.deepEqual(text.props.style[1], icon.props.style);
  }
  events.onFinalize(); assert.equal(position.value, 0);
});
