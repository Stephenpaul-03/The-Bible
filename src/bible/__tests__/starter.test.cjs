const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loader } = require('../../../scripts/test-support/load-ts.cjs');
const { createStarterInitializer } = loader()('src/bible/starter.ts');
function fixture() {
  const state = { initialized: false, installed: false, installs: 0, fail: false };
  const dependencies = {
    wasInitialized: async () => state.initialized,
    hasTranslations: async () => state.installed,
    install: async () => { state.installs++; if (state.fail) throw new Error('Storage full'); state.installed = true; },
    markInitialized: async () => { state.initialized = true; },
  };
  return { state, dependencies };
}
test('fresh startup installs once across concurrent mounts and respects deletion after restart', async () => {
  const { state, dependencies } = fixture();
  const initialize = createStarterInitializer(dependencies);
  await Promise.all([initialize(), initialize()]);
  assert.equal(state.installs, 1);
  assert.equal(state.initialized, true);
  state.installed = false;
  await createStarterInitializer(dependencies)();
  assert.equal(state.installs, 1);
  assert.equal(state.installed, false);
});
test('existing libraries are preserved and failed first installation can retry', async () => {
  const existing = fixture(); existing.state.installed = true;
  await createStarterInitializer(existing.dependencies)();
  assert.equal(existing.state.installs, 0);
  assert.equal(existing.state.initialized, true);
  const { state, dependencies } = fixture(); state.fail = true;
  const initialize = createStarterInitializer(dependencies);
  await assert.rejects(initialize(), /Storage full/);
  assert.equal(state.initialized, false);
  state.fail = false; await initialize();
  assert.equal(state.installed, true);
  assert.equal(state.initialized, true);
});

test('concurrent startup callers share install progress and late callers get the current count', async () => {
  const { dependencies } = fixture();
  let report;
  let complete;
  const started = new Promise(resolve => { report = resolve; });
  const finish = new Promise(resolve => { complete = resolve; });
  dependencies.install = async progress => {
    progress(0, 20);
    progress(10, 20);
    report();
    await finish;
    progress(20, 20);
  };
  const initialize = createStarterInitializer(dependencies);
  const first = [], second = [];
  const firstMount = initialize((done, total) => first.push([done, total]));
  await started;
  const secondMount = initialize((done, total) => second.push([done, total]));
  complete();
  await Promise.all([firstMount, secondMount]);
  assert.deepEqual(first, [[0, 20], [10, 20], [20, 20]]);
  assert.deepEqual(second, [[10, 20], [20, 20]]);
});
