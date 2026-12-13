const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loader } = require('../test-support/load-ts.cjs');
const load = loader();
const { needsOnboarding, onboardingKey } = load('src/onboarding/persistence.ts');
const { searchBibleCatalog, catalogBibleMetadata } = load('src/onboarding/bibleCatalog.ts');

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

test('catalog searches language names and scripts and retains publisher credit', () => {
  for (const query of ['Tamil', 'தமிழ்', 'irvtam']) assert.equal(searchBibleCatalog(query).map(item => item.language).join(), 'ta');
  for (const query of ['Hindi', 'हिन्दी', 'हिंदी']) assert.equal(searchBibleCatalog(query).map(item => item.language).join(), 'hi');
  assert.equal(searchBibleCatalog('English')[0].kind, 'bundled');
  assert.deepEqual(searchBibleCatalog('not available'), []);
  assert.match(catalogBibleMetadata(searchBibleCatalog('Tamil')[0]).license, /Bridge Connectivity Solutions.*CC BY-SA 4\.0/);
});
