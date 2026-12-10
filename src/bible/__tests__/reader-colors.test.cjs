const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loader } = require('../../../scripts/test-support/load-ts.cjs');
const load=loader();
const { readerColors }=load('src/bible/readerColors.ts');
const { warmPaper }=load('theme/warmPaper.ts');
test('explicit and system light reader pages and menus share the interface paper palette', () => {
  for (const [preference, system] of [['light','dark'],['system','light'],['system',null]]) {
    assert.deepEqual(readerColors(preference,system),{ dark:false,...warmPaper });
  }
});
test('AMOLED uses black independently of the system and keeps regular Dark separate', () => {
  assert.deepEqual(readerColors('dark','light'),readerColors('system','dark'));
  assert.equal(readerColors('dark','light').background,'#171717');
  for (const system of ['light','dark',null]) {
    assert.equal(readerColors('amoled',system).background,'#000000');
    assert.equal(readerColors('amoled',system).surface,'#000000');
    assert.equal(readerColors('amoled',system).dark,true);
  }
});
