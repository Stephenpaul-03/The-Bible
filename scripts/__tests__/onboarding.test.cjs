const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loader } = require('../test-support/load-ts.cjs');
const load = loader();
const { needsOnboarding, onboardingKey } = load('src/onboarding/persistence.ts');

test('onboarding is offered on first run and skipped after completion or legacy setup', async () => {
  const values = new Map();
  const read = async key => values.get(key) ?? null;
  assert.equal(await needsOnboarding(read), true);
  values.set(onboardingKey, '1');
  assert.equal(await needsOnboarding(read), false);
  values.delete(onboardingKey);
  values.set('the-bible.starter-initialized.v1', '1');
  assert.equal(await needsOnboarding(read), false);
});
