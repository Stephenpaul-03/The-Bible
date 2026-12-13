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
  const aliases = {
    react: h.hooks,
    'react-native': { Pressable: marker, View: marker, StyleSheet: { absoluteFill: {} } },
    'react-native-paper': { Text: marker, useTheme: () => ({ colors }) },
    '@expo/vector-icons': { MaterialCommunityIcons: marker },
    './animations/Motion': { useMotionEnabled: () => true },
    'react-native-gesture-handler': { Gesture: { Pan: () => chain }, GestureDetector: marker },
    'react-native-reanimated': { __esModule: true, default: { View: marker }, useSharedValue: value => h.hooks.useRef({ value }).current, useAnimatedStyle: fn => fn(), cancelAnimation() {}, withTiming: value => value, runOnJS: fn => fn },
  };
  const load = loader(aliases);
  aliases['./ToggleIcon'] = load('components/ToggleIcon.tsx');
  const { PagerToggle } = load('components/PagerToggle.tsx');
  const selected = [];
  const render = () => h.render(() => PagerToggle({ options: [{ title:'Collections', icon:'folder' }, { title:'Tags', icon:'tag' }], position, selected:0, onSelect: index => selected.push(index) }));
  let tree = render();
  find(tree, n => n.props.onLayout).props.onLayout({ nativeEvent:{ layout:{ width:308 } } });
  tree = render(); events.onStart(); events.onUpdate({ translationX:75 });
  assert.equal(position.value, .5);
  for (const title of ['Collections','Tags']) {
    const option = find(tree, n => n.props.option?.title === title);
    const rendered = option.type(option.props);
    assert.equal(rendered.props.accessibilityState.selected, title === 'Collections');
    const [icon, text] = rendered.props.children;
    assert.deepEqual(icon.props.colors, [colors.onSurfaceVariant,colors.onPrimary]);
    assert.deepEqual(icon.props.blend, { inactive: { opacity:.5 }, active: { opacity:.5 } });
    assert.equal(text.props.children[0].props.style, icon.props.blend.inactive);
    assert.equal(text.props.children[1].props.style[1], icon.props.blend.active);
  }
  events.onEnd({}, true);
  events.onFinalize();
  find(tree, n => n.props.option?.title === 'Collections').props.onPress();
  assert.deepEqual(selected, [1]);
  assert.equal(position.value, 1);
  events.onBegin();
  find(tree, n => n.props.option?.title === 'Collections').props.onPress();
  assert.deepEqual(selected, [1, 0]);
});
