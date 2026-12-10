const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loader } = require('../../../scripts/test-support/load-ts.cjs');
const { hookHarness,find } = require('../../../scripts/test-support/hooks.cjs');
const flush=()=>new Promise(resolve=>setImmediate(resolve));
function harness() {
  const h=hookHarness(), marker=()=>null, reads=[];
  const bible={ ready:false, translations:[{ id:'test' }], personal:{ defaultTranslation:'test', lastRead:{ translationId:'test',bookId:'JHN',chapter:3 },history:[] } };
  const study={ready:false,error:null}; let resolveChapter,hidden=0;
  const pending=new Promise(resolve=>{resolveChapter=resolve;});
  const { StartupGate }=loader({
    react:h.hooks,
    'react-native':{View:marker},
    'react-native-paper':{ Text:marker, ActivityIndicator:marker,useTheme:()=>({colors:{}}) },
    'expo-splash-screen':{hideAsync:async()=>{hidden++;}},
    '../bible/BibleProvider':{useBible:()=>bible},
    '../study/StudyProvider':{useStudy:()=>study},
    '../bible/readerData':{readerData:{books:async id=>{reads.push(id);return [];},chapter:reference=>{reads.push(reference);return pending;}}},
  })('src/home/StartupGate.tsx');
  return {bible,study,reads,resolveChapter,get hidden(){return hidden;},render:(interfaceReady=true)=>h.render(()=>StartupGate({interfaceReady,children:'home'})),effects:()=>h.effects()};
}
test('startup covers the route until stores, previews and every layout are ready, then starts one coordinated reveal',async()=>{
  const oldFrame=global.requestAnimationFrame,oldCancel=global.cancelAnimationFrame;
  let frames=[];global.requestAnimationFrame=fn=>{frames.push(fn);return frames.length;};global.cancelAnimationFrame=()=>{};
  const frame=()=>{const current=frames;frames=[];current.forEach(fn=>fn());};
  try {
    const h=harness();let tree=h.render();h.effects();
    assert.ok(find(tree,n=>n.props?.accessibilityLabel==='Preparing The Bible'));assert.equal(h.reads.length,0);
    h.bible.ready=true;h.render();h.effects();assert.equal(h.reads.length,0);
    h.study.ready=true;h.render(false);h.effects();assert.equal(h.reads.length,0);
    tree=h.render();h.effects();assert.equal(h.reads.length,3);
    h.resolveChapter(null);await flush();tree=h.render();h.effects();
    assert.equal(tree.props.value.revealed,false);assert.equal(h.hidden,0);
    tree.props.value.markReady('main');tree.props.value.markReady('home');
    tree=h.render();h.effects();frame();assert.equal(h.hidden,0);assert.equal(tree.props.value.revealed,false);
    tree.props.value.markReady('tabs');tree=h.render();h.effects();
    frame();tree=h.render();h.effects();assert.equal(tree.props.value.revealed,false);
    frame();tree=h.render();h.effects();assert.equal(tree.props.value.revealed,true);assert.equal(h.hidden,1);
    assert.equal(find(tree,n=>n.props?.accessibilityLabel==='Preparing The Bible'),null);
    h.render();h.effects();assert.equal(h.reads.length,3);assert.equal(h.hidden,1);
  } finally {global.requestAnimationFrame=oldFrame;global.cancelAnimationFrame=oldCancel;}
});
test('storage failures release preparation to the normal retry UI instead of trapping the splash',async()=>{
  const h=harness();h.bible.ready=true;h.study.error='Storage unavailable';h.render();h.effects();h.resolveChapter(null);await flush();
  const tree=h.render();assert.ok(find(tree,n=>n.props?.children==='home'));assert.equal(tree.props.value.revealed,false);
});
