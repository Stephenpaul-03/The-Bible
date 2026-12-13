const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loader } = require('../test-support/load-ts.cjs');
const enUS = require('../../src/i18n/locales/en-US.json');
const enGB = require('../../src/i18n/locales/en-GB.json');
const ta = require('../../src/i18n/locales/ta.json');
const hi = require('../../src/i18n/locales/hi.json');

const load = loader();
const { bibleMatchesAppLanguage, resolveAppLanguage, restoreAppLanguage } = load('src/i18n/language.ts');
const { translate } = load('src/i18n/messages.ts');

test('translation suggestions recognize language tags and imported language names', () => {
  for (const value of ['ta', 'ta-IN', 'tam', ' Tamil ', 'Tamil (India)', 'தமிழ்']) assert.ok(bibleMatchesAppLanguage('ta', value), value);
  for (const value of ['hi-IN', 'hin', 'Hindi', 'हिंदी', 'हिन्दी']) assert.ok(bibleMatchesAppLanguage('hi', value), value);
  assert.ok(bibleMatchesAppLanguage('en-GB', 'eng'));
  assert.equal(bibleMatchesAppLanguage('ta', 'en'), false);
  assert.equal(bibleMatchesAppLanguage('ta', 'und'), false);
});

test('app language respects an explicit choice and supported system languages in order', () => {
  assert.equal(resolveAppLanguage('hi', ['ta-IN']), 'hi');
  assert.equal(resolveAppLanguage('system', ['es-ES', 'ta-IN', 'en-GB']), 'ta');
  assert.equal(resolveAppLanguage('system', ['hi-IN']), 'hi');
  assert.equal(resolveAppLanguage('system', ['en-GB', 'hi-IN']), 'en-GB');
  assert.equal(resolveAppLanguage('system', ['en-IN']), 'en-US');
  assert.equal(resolveAppLanguage('system', ['es-ES']), 'en-US');
  assert.equal(restoreAppLanguage('en-GB'), 'en-GB');
  assert.equal(restoreAppLanguage('es'), 'system');
  assert.equal(restoreAppLanguage(undefined), 'system');
});

test('regional dictionaries fall back to US English and preserve interpolated values', () => {
  assert.equal(translate('en-GB', 'navigation.settings'), 'Settings');
  assert.equal(translate('en-GB', 'appearance.accents'), 'Accent colours');
  assert.equal(translate('en-US', 'appearance.accents'), 'Accent colors');
  assert.ok(translate('hi', 'settings.reportIssueDescription', { appName: 'The Bible' }).includes('The Bible'));
});

test('translated messages use known keys and preserve message placeholders', () => {
  const placeholders = message => (message.match(/\{[a-zA-Z][a-zA-Z0-9]*\}/g) ?? []).sort();
  for (const dictionary of [enGB, ta, hi]) {
    for (const [key, message] of Object.entries(dictionary)) {
      assert.ok(Object.hasOwn(enUS, key), key);
      assert.ok(message.trim(), key);
      assert.deepEqual(placeholders(message), placeholders(enUS[key]), key);
    }
  }
  assert.deepEqual(Object.keys(ta).sort(), Object.keys(enUS).sort());
  assert.deepEqual(Object.keys(hi).sort(), Object.keys(enUS).sort());
});
