const {test}=require('node:test');
const assert=require('node:assert/strict');
const {loader}=require('../../../scripts/test-support/load-ts.cjs');
const {hookHarness}=require('../../../scripts/test-support/hooks.cjs');
test('navigation starts without any font, storage, focus, or caption-layout readiness signal',()=>{
  const original=global.setTimeout,oldClear=global.clearTimeout;let finish;
  global.setTimeout=(fn,ms)=>{assert.equal(ms,800);finish=fn;return 1;};global.clearTimeout=()=>{};
  try {
    const h=hookHarness();
    const {StartupGate}=loader({react:h.hooks,'@/components/animations/Motion':{useMotionEnabled:()=>true}})('src/home/StartupGate.tsx');
    const render=()=>h.render(()=>StartupGate({children:'home'}));
    let tree=render();assert.equal(tree.props.children,'home');assert.equal(tree.props.value.revealed,true);assert.equal(tree.props.value.markReady,undefined);assert.equal(tree.props.value.contentReady,false);
    h.effects();finish();tree=render();assert.equal(tree.props.value.contentReady,true);
  } finally {global.setTimeout=original;global.clearTimeout=oldClear;}
});
test('reduced motion releases Home immediately without readiness dependencies',()=>{
  const h=hookHarness();
  const {StartupGate}=loader({react:h.hooks,'@/components/animations/Motion':{useMotionEnabled:()=>false}})('src/home/StartupGate.tsx');
  const tree=h.render(()=>StartupGate({children:'home'}));assert.equal(tree.props.value.revealed,true);assert.equal(tree.props.value.contentReady,true);
});
