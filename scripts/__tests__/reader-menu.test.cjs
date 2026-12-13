const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loader } = require('../test-support/load-ts.cjs');
const { hookHarness, find } = require('../test-support/hooks.cjs');
test('the reader menu consumes outside taps through its full exit and uses its supplied width and colours', () => {
  const h = hookHarness(), complete = [];
  const View = () => null, Pressable = () => null, Portal = () => null;
  class Value { stopAnimation() {} setValue() {} interpolate() { return 0; } }
  let dismissed = 0, action = 0;
  const load = loader({
    react: h.hooks,
    'react-native': { View, Pressable, ScrollView: View, StyleSheet: { create: value => value, absoluteFill: {} }, Platform: { OS: 'android' }, BackHandler: { addEventListener: () => ({ remove() {} }) }, useWindowDimensions: () => ({ fontScale: 1 }), Animated: { View, Value, subtract: () => 1, multiply: (value, factor) => ({ factor }), timing: () => ({ start: done => complete.push(done) }) } },
    'react-native-paper': { Icon: View, IconButton: View, Portal, useTheme: () => ({ colors: { elevation: {} } }) },
    'react-native-reanimated': { __esModule: true, default: { View } },
    'react-native-safe-area-context': { useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) },
    '@/components/DesignText': { DesignText: View },
    '@/components/animations/Motion': { useMotionEnabled: () => false },
    '@/hooks/use-escape-to-close': { useEscapeToClose() {} },
  });
  const { OverflowMenu } = load('components/OverflowMenu.tsx');
  const { dismissAllMenus, dismissMenusOutside } = load('components/menuDismissal.ts');
  const props = { blockOutsidePress: true, menuWidth: 200, horizontalGutter: 24, align: 'left', exitDirection: 'right', externalAnchor: { x: 100, y: 200 }, actions: [{ key: 'copy', label: 'Copy', onPress: () => action++ }], onDismiss: () => { dismissed++; props.externalAnchor = null; }, theme: { colors: { onSurface: '#443A2C', onSurfaceVariant: '#443A2C', elevation: { level3: '#F3EBDD' } } } };
  const render = () => h.render(() => OverflowMenu(props));
  render(); h.effects(); let tree = render();
  const frame = find(tree, node => !!node.props?.onLayout);
  assert.equal(frame.props.style[1].left, 24);
  assert.equal(frame.props.style[1].right, 24);
  frame.props.ref.current = { measureInWindow: callback => callback(0, 0) };
  frame.props.onLayout({ nativeEvent: { layout: { width: 390, height: 800 } } });
  tree = render();
  const menu = find(tree, node => node.props?.accessibilityRole === 'menu');
  assert.equal(menu.props.style[1].width, 200);
  const option = find(tree, node => node.props?.accessibilityRole === 'menuitem');
  assert.equal(option.props.style({ pressed: false })[1].backgroundColor, '#F3EBDD');
  const exitRow = find(tree, node => node.props?.style?.transform?.[0]?.translateX?.factor === 12);
  assert.ok(exitRow);
  find(tree, node => node.type === Pressable && node.props.accessibilityLabel === 'Dismiss verse actions').props.onPress();
  tree = render(); h.effects();
  assert.equal(dismissed, 1); assert.equal(action, 0);
  assert.ok(find(tree, node => node.props?.accessibilityLabel === 'Dismiss verse actions'));
  complete.at(-1)({ finished: true }); tree = render();
  assert.equal(find(tree, node => node.type === Portal), null);
  h.effects();

  props.externalAnchor = { x: 100, y: 200 };
  render(); h.effects(); tree = render(); h.effects();
  const reopenedFrame = find(tree, node => !!node.props?.onLayout);
  reopenedFrame.props.ref.current = { measureInWindow: callback => callback(0, 0) };
  reopenedFrame.props.onLayout({ nativeEvent: { layout: { width: 390, height: 800 } } });
  tree = render();
  dismissMenusOutside({ x: 10, y: 780 });
  assert.equal(dismissed, 1);
  find(tree, node => node.props?.accessibilityRole === 'menuitem').props.onPress();
  dismissAllMenus();
  complete.at(-1)({ finished: true });
  assert.equal(action, 1);
});
