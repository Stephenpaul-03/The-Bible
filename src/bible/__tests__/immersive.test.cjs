const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loader } = require('../../../scripts/test-support/load-ts.cjs');
const { hookHarness } = require('../../../scripts/test-support/hooks.cjs');
const flush = () => new Promise(resolve => setImmediate(resolve));
function harness(module, platform = 'android') {
  const h = hookHarness(), errors = [];
  const { useReaderImmersive } = loader({ react: h.hooks, 'react-native': { NativeModules: module ? { BibleImmersive: module } : {}, Platform: { OS: platform } } })('src/bible/readerImmersive.ts');
  const onUnavailable = () => errors.push('unavailable');
  return { errors, render(active) { h.render(() => useReaderImmersive(active, onUnavailable)); h.effects(); } };
}
test('full immersive bridge enables only in the focused reader and restores bars on exit', async () => {
  const calls = [], app = harness({ setEnabled: async value => { calls.push(value); } });
  app.render(false); assert.deepEqual(calls, []);
  app.render(true); app.render(true); await flush(); assert.deepEqual(calls, [true]);
  app.render(false); await flush(); assert.deepEqual(calls, [true, false]); assert.deepEqual(app.errors, []);
  app.render(true); app.render(false); assert.deepEqual(calls, [true, false, true, false]);
});
test('older Pocket Metro hosts fail open with an install hint instead of imitating immersive mode', () => {
  const app = harness(null); app.render(false); assert.equal(app.errors.length, 0);
  app.render(true); assert.equal(app.errors.length, 1);
});
test('leaving the reader ignores a late failed enter and still restores the bars', async () => {
  let rejectEnter; const calls = [];
  const app = harness({ setEnabled: value => { calls.push(value); return value ? new Promise((_, reject) => { rejectEnter = reject; }) : Promise.resolve(); } });
  app.render(true); app.render(false); rejectEnter(new Error('old activity')); await flush();
  assert.deepEqual(calls, [true, false]); assert.deepEqual(app.errors, []);
});
test('an active native error exits fullscreen cleanly, while non-Android platforms do not call the Android bridge', async () => {
  const app = harness({ setEnabled: async () => { throw Error('unavailable'); } }); app.render(true); await flush(); assert.equal(app.errors.length, 1);
  let calls = 0; const ios = harness({ setEnabled: async () => { calls++; } }, 'ios'); ios.render(true); ios.render(false); assert.equal(calls, 0);
});
