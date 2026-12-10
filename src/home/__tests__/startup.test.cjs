const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loader } = require('../../../scripts/test-support/load-ts.cjs');
const { hookHarness } = require('../../../scripts/test-support/hooks.cjs');
const flush=()=>new Promise(resolve=>setImmediate(resolve));
function harness() {
  const h=hookHarness(), marker=()=>null, reads=[];
  const bible={ ready:false, translations:[{ id:'test' }], personal:{ defaultTranslation:'test', lastRead:{ translationId:'test',bookId:'JHN',chapter:3 },history:[] } };
  const study={ready:false,error:null}; let resolveChapter;
  const pending=new Promise(resolve=>{resolveChapter=resolve;});
  const { StartupGate }=loader({
    react:h.hooks,
    'react-native':{View:marker},
    'react-native-paper':{ Text:marker, ActivityIndicator:marker,useTheme:()=>({colors:{}}) },
    '../bible/BibleProvider':{useBible:()=>bible},
    '../study/StudyProvider':{useStudy:()=>study},
    '../bible/readerData':{readerData:{books:async id=>{reads.push(id);return [];},chapter:reference=>{reads.push(reference);return pending;}}},
  })('src/home/StartupGate.tsx');
  return {bible,study,reads,resolveChapter,render:(interfaceReady=true)=>h.render(()=>StartupGate({interfaceReady,children:'home'})),effects:()=>h.effects()};
}
test('startup always shows the route and starts animations only after stores, previews and layouts are ready',async()=>{
  const oldFrame=global.requestAnimationFrame,oldCancel=global.cancelAnimationFrame;
  let frames=[];global.requestAnimationFrame=fn=>{frames.push(fn);return frames.length;};global.cancelAnimationFrame=()=>{};
  const frame=()=>{const current=frames;frames=[];current.forEach(fn=>fn());};
  try {
    const h=harness();let tree=h.render();h.effects();
    assert.equal(tree.props.children,'home');assert.equal(h.reads.length,0);
    assert.equal(tree.props.value.revealed,false);
    h.bible.ready=true;h.render();h.effects();assert.equal(h.reads.length,0);
    h.study.ready=true;h.render(false);h.effects();assert.equal(h.reads.length,0);
    tree=h.render();h.effects();assert.equal(h.reads.length,3);
    h.resolveChapter(null);await flush();tree=h.render();h.effects();
    assert.equal(tree.props.value.revealed,false);assert.equal(tree.props.children,'home');
    tree.props.value.markReady('main');tree.props.value.markReady('home');
    tree=h.render();h.effects();frame();assert.equal(tree.props.children,'home');assert.equal(tree.props.value.revealed,false);
    tree.props.value.markReady('tabs');tree=h.render();h.effects();
    frame();tree=h.render();h.effects();assert.equal(tree.props.value.revealed,false);
    frame();tree=h.render();h.effects();assert.equal(tree.props.value.revealed,true);assert.equal(tree.props.children,'home');
    h.render();h.effects();assert.equal(h.reads.length,3);assert.equal(tree.props.children,'home');
  } finally {global.requestAnimationFrame=oldFrame;global.cancelAnimationFrame=oldCancel;}
});
test('storage failures keep the normal page mounted for its retry UI',async()=>{
  const h=harness();h.bible.ready=true;h.study.error='Storage unavailable';h.render();h.effects();h.resolveChapter(null);await flush();
  const tree=h.render();assert.equal(tree.props.children,'home');assert.equal(tree.props.value.revealed,false);
});
