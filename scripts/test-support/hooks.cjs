const React = require('react');
function hookHarness() {
  const cells = [], pending = [];
  let cursor = 0;
  const equal = (a, b) => a && b && a.length === b.length && a.every((value, i) => Object.is(value, b[i]));
  const hooks = {
    ...React,
    useState(initial) { const index = cursor++; if (!(index in cells)) cells[index] = typeof initial === 'function' ? initial() : initial; return [cells[index], value => { cells[index] = typeof value === 'function' ? value(cells[index]) : value; }]; },
    useRef(initial) { const index = cursor++; return cells[index] ?? (cells[index] = { current: initial }); },
    useMemo(callback, deps) { const index = cursor++; if (!cells[index] || !equal(cells[index].deps, deps)) cells[index] = { deps, value: callback() }; return cells[index].value; },
    useCallback(callback, deps) { return hooks.useMemo(() => callback, deps); },
    useEffect(effect, deps) { const index = cursor++; if (!cells[index] || !equal(cells[index].deps, deps)) { const previous = cells[index]; cells[index] = { deps }; pending.push(() => { previous?.cleanup?.(); cells[index].cleanup = effect(); }); } },
    useLayoutEffect(effect, deps) { hooks.useEffect(effect, deps); },
  };
  return { hooks, render(callback) { cursor = 0; return callback(); }, effects() { pending.splice(0).forEach(run => run()); } };
}
function find(node, predicate) {
  if (!node || typeof node !== 'object') return null;
  if (predicate(node)) return node;
  for (const child of [node.props?.children].flat(Infinity)) { const match = find(child, predicate); if (match) return match; }
  return null;
}
module.exports = { hookHarness, find };
