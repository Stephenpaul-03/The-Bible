const test = require('node:test');
const assert = require('node:assert/strict');
const { loader } = require('../../scripts/test-support/load-ts.cjs');
test('native tablet classification survives rotation, keyboard changes, and narrow split windows', () => {
  let window = { width: 720, height: 1152 };
  const useTablet = loader({ 'react-native': { Platform: { OS: 'android' }, Dimensions: { get: () => ({ width: 720, height: 1152 }) }, useWindowDimensions: () => window } })('hooks/use-tablet-layout.ts').useTabletLayout;
  assert.equal(useTablet(), true);
  window = { width: 1152, height: 720 }; assert.equal(useTablet(), true);
  window = { width: 400, height: 320 }; assert.equal(useTablet(), true);
});
test('browser classification follows its current window and small native phones remain compact', () => {
  const platform = { OS: 'web' };
  let window = { width: 1280, height: 850 };
  const useTablet = loader({ 'react-native': { Platform: platform, Dimensions: { get: () => ({ width: 390, height: 844 }) }, useWindowDimensions: () => window } })('hooks/use-tablet-layout.ts').useTabletLayout;
  assert.equal(useTablet(), true);
  window = { width: 390, height: 844 }; assert.equal(useTablet(), false);
  window = { width: 720, height: 1152 }; assert.equal(useTablet(), true);
  platform.OS = 'android'; assert.equal(useTablet(), false);
});
