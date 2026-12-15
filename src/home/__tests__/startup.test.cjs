const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loader } = require('../../../scripts/test-support/load-ts.cjs');
const { hookHarness, find } = require('../../../scripts/test-support/hooks.cjs');

function startupHarness(settings) {
  const h = hookHarness();
  const calls = [];
  const VineSplash = () => null;
  const { StartupGate } = loader({
    react: h.hooks,
    'react-native': { View: 'View', Platform: { OS: 'android' }, StyleSheet: { create: styles => styles, absoluteFillObject: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 } } },
    'react-native-paper': { useTheme: () => ({ colors: settings.colors ?? { primary: '#606846', onPrimary: '#FFFFFF', background: '#F4EFE5' } }) },
    'expo-navigation-bar': { setButtonStyleAsync: async () => {} },
    'expo-splash-screen': {
      setOptions: options => { calls.push(['options', options]); },
      preventAutoHideAsync: async () => { calls.push('hold'); },
      hideAsync: async () => { calls.push('hide'); },
    },
    'expo-status-bar': { StatusBar: () => null },
    '@/components/animations/Motion': { useMotionEnabled: () => settings.motion },
    '@/hooks/use-app-theme': { useAppTheme: () => ({ isHydrated: settings.accentReady }) },
    '@/hooks/use-theme-mode': { useThemeMode: () => ({ isHydrated: true }) },
    '@/hooks/use-interface-preferences': { useInterfacePreferences: () => ({ isHydrated: true }) },
    '@/src/bible/BibleProvider': { useBible: () => ({ ready: settings.bibleReady }) },
    './VineSplash': { VineSplash },
  })('src/home/StartupGate.tsx');
  return {
    calls,
    render: () => {
      const tree = h.render(() => StartupGate({ children: 'home', fontsReady: settings.fontsReady }));
      h.effects();
      return tree;
    },
    vine: tree => find(tree, node => node.type === VineSplash),
    overlay: tree => find(tree, node => node.props?.testID === 'vine-splash'),
  };
}

test('navigation mounts immediately and the saved accent is ready before the native splash hands off', () => {
  const settings = { motion: true, accentReady: false, fontsReady: false, bibleReady: false };
  const app = startupHarness(settings);
  let tree = app.render();
  assert.ok(find(tree, node => node.props?.children === 'home'));
  find(tree, node => node.props?.onLayout).props.onLayout();
  tree = app.render();
  assert.deepEqual(app.calls, ['hold']);
  assert.equal(app.vine(tree), null);

  settings.accentReady = true;
  tree = app.render();
  assert.deepEqual(app.calls, ['hold', ['options', { fade: true, duration: 400 }], 'hide']);
  assert.equal(app.overlay(tree).props.style[1].backgroundColor, '#F4EFE5');
  assert.equal(app.vine(tree).props.color, '#606846');
  const markFrame = find(tree, node => node.props?.children?.type === app.vine(tree).type);
  assert.equal(markFrame.props.style.top, 0);
  assert.equal(markFrame.props.style.bottom, 0);
  assert.equal(markFrame.props.style.height, undefined);
  assert.equal(app.vine(tree).props.readyToExit, false);

  settings.fontsReady = true;
  settings.bibleReady = true;
  tree = app.render();
  assert.equal(app.vine(tree).props.readyToExit, true);
  assert.equal(tree.props.value.contentReady, false);
  app.vine(tree).props.onFinished();
  tree = app.render();
  assert.equal(tree.props.value.contentReady, true);
  assert.equal(app.overlay(tree), null);
});

test('reduced motion skips the animation and enabling motion later keeps Home open', () => {
  const settings = { motion: false, accentReady: true, fontsReady: true, bibleReady: false };
  const app = startupHarness(settings);
  find(app.render(), node => node.props?.onLayout).props.onLayout();
  assert.equal(app.vine(app.render()).props.animate, false);
  assert.deepEqual(app.calls, ['hold', ['options', { fade: false, duration: 0 }], 'hide']);

  settings.bibleReady = true;
  assert.equal(app.render().props.value.contentReady, true);
  settings.motion = true;
  const tree = app.render();
  assert.equal(tree.props.value.contentReady, true);
  assert.equal(app.overlay(tree), null);
});

for (const background of ['#111111', '#000000']) {
  test(`dark splash uses the ${background} surface and selected accent`, () => {
    const settings = { motion: true, accentReady: true, fontsReady: true, bibleReady: true,
      colors: { primary: '#CBD5A0', onPrimary: '#283112', background } };
    const app = startupHarness(settings);
    find(app.render(), node => node.props?.onLayout).props.onLayout();
    const tree = app.render();
    assert.equal(app.overlay(tree).props.style[1].backgroundColor, background);
    assert.equal(app.vine(tree).props.color, settings.colors.primary);
  });
}
