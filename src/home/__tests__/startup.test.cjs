const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loader } = require('../../../scripts/test-support/load-ts.cjs');

function harness() {
  const effects = [], states = [], refs = [], reads = [];
  let stateIndex = 0, refIndex = 0;
  const bible = { ready: false, translations: [{ id: 'test' }], personal: { defaultTranslation: 'test', lastRead: { translationId: 'test', bookId: 'JHN', chapter: 3 }, history: [] } };
  const study = { ready: false, error: null };
  let resolveChapter, hidden = 0;
  const pending = new Promise(resolve => { resolveChapter = resolve; });
  const { StartupGate } = loader({
    react: { useState(initial) { const index = stateIndex++; if (!(index in states)) states[index] = initial; return [states[index], value => { states[index] = value; }]; }, useRef(initial) { const index = refIndex++; return refs[index] ?? (refs[index] = { current: initial }); }, useEffect(effect) { effects.push(effect); } },
    'expo-splash-screen': { hideAsync: async () => { hidden++; } },
    '../bible/BibleProvider': { useBible: () => bible },
    '../study/StudyProvider': { useStudy: () => study },
    '../bible/readerData': { readerData: { books: async id => { reads.push(id); return []; }, chapter: reference => { reads.push(reference); return pending; } } },
  })('src/home/StartupGate.tsx');
  return { bible, study, reads, resolveChapter, get hidden() { return hidden; }, render(interfaceReady = true) { stateIndex = 0; refIndex = 0; effects.length = 0; return StartupGate({ interfaceReady, children: 'home' }); }, effects, runEffects() { effects.splice(0).forEach(effect => effect()); } };
}
test('startup waits for both stores and Home previews, and preloads only once', async () => {
  const previousFrame = global.requestAnimationFrame;
  global.requestAnimationFrame = callback => { callback(); return 1; };
  try {
    const h = harness();
    assert.equal(h.render(), null); h.runEffects(); assert.equal(h.reads.length, 0);
    h.bible.ready = true; h.render(); h.runEffects(); assert.equal(h.reads.length, 0);
    h.study.ready = true; h.render(false); h.runEffects(); assert.equal(h.reads.length, 0);
    h.render(); h.runEffects(); assert.equal(h.reads.length, 3); assert.equal(h.hidden, 0);
    h.resolveChapter(null); await new Promise(resolve => setImmediate(resolve));
    assert.equal(h.render().props.children, 'home'); h.runEffects(); assert.equal(h.hidden, 1);
    assert.equal(h.reads.length, 3);
  } finally { global.requestAnimationFrame = previousFrame; }
});
test('a Study storage error still allows the Home retry interface to appear', async () => {
  const h = harness(); h.bible.ready = true; h.study.error = 'Storage unavailable';
  h.render(); h.runEffects(); h.resolveChapter(null);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(h.render().props.children, 'home');
});
