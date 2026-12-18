const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loader } = require('../../../scripts/test-support/load-ts.cjs');
const { splashGeometry, splashImageSize } = loader()('src/home/splashGeometry.ts');
const app = require('../../../app.json');
const native = app.expo.plugins.find(plugin => Array.isArray(plugin) && plugin[0] === 'expo-splash-screen')[1];
test('the animated mark matches the original native image canvas and ink bounds on phone and tablet sizes', () => {
  assert.equal(splashImageSize, native.imageWidth);
  for (const [width,height] of [[393,873],[360,800],[430,932],[800,1280]]) {
    const mark=splashGeometry(width,height);
    assert.equal(mark.size,160);
    assert.equal(mark.left,160*41/512);
    assert.equal(mark.top,160*52/512);
    assert.ok(Math.abs(mark.width-160*430/512)<.01);
    assert.ok(Math.abs(mark.height-160*409/512)<.05);
    assert.equal((width-mark.size)/2+mark.left+mark.width/2,width/2);
    assert.ok(Math.abs((height-mark.size)/2+mark.top+mark.height/2-height/2)<.2);
  }
});
test('both native splash themes use the same blank image', () => {
  assert.equal(native.image, './assets/splash/native-blank.png');
  assert.equal(native.dark.image, native.image);
});

test('native splash follows the device theme with warm paper and charcoal backgrounds', () => {
  const { warmPaper } = loader()('theme/warmPaper.ts');
  const { expressiveSurfaces } = loader()('theme/expressivePalette.ts');
  assert.equal(app.expo.userInterfaceStyle, 'automatic');
  assert.equal(native.backgroundColor, warmPaper.background);
  assert.equal(native.dark.backgroundColor, expressiveSurfaces('#606846', true).background);
});
