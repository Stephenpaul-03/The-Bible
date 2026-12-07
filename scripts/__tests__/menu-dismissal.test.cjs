const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loader } = require('../test-support/load-ts.cjs');
const { registerOpenMenu, pointInMenu, dismissMenusOutside, dismissAllMenus, dismissOtherMenus } = loader()('components/menuDismissal.ts');
test('outside interactions dismiss a menu while menu options and its trigger remain usable', () => {
  const bounds = { x: 20, y: 100, width: 220, height: 180 };
  const trigger = { x: 220, y: 50, width: 48, height: 48 };
  let dismissed = 0;
  const unregister = registerOpenMenu({ contains: point => pointInMenu(point, bounds) || pointInMenu(point, trigger), dismiss: () => dismissed++ });
  try {
    dismissMenusOutside({ x: 80, y: 150 });
    dismissMenusOutside({ x: 240, y: 60 });
    assert.equal(dismissed, 0);
    dismissMenusOutside({ x: 160, y: 750 }); // Bottom navigation.
    assert.equal(dismissed, 1);
    dismissAllMenus(); // Programmatic navigation or page swipe.
    assert.equal(dismissed, 2);
  } finally { unregister(); }
  dismissAllMenus();
  assert.equal(dismissed, 2);
});
test('an opening menu without measured bounds can still dismiss, and stale registrations are removed', () => {
  let dismissed = 0;
  const unregister = registerOpenMenu({ contains: point => pointInMenu(point, null), dismiss: () => dismissed++ });
  dismissMenusOutside({ x: 0, y: 0 });
  assert.equal(dismissed, 1);
  unregister(); dismissMenusOutside({ x: 0, y: 0 });
  assert.equal(dismissed, 1);
});

test('opening another menu dismisses the previous one without dismissing itself', () => {
  const first = {}, second = {}, calls = [];
  const a = registerOpenMenu({ owner: first, contains: () => false, dismiss: () => calls.push('first') });
  const b = registerOpenMenu({ owner: second, contains: () => false, dismiss: () => calls.push('second') });
  try { dismissOtherMenus(second); assert.deepEqual(calls, ['first']); }
  finally { a(); b(); }
});
