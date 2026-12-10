const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loader } = require('../../../scripts/test-support/load-ts.cjs');
const { hookHarness } = require('../../../scripts/test-support/hooks.cjs');
const flush=()=>new Promise(resolve=>setImmediate(resolve));
function harness(cached=false) {
  const h=hookHarness(),reads=[];
  const ref={ translationId:'test',bookId:'JHN',chapter:3 };
  const preview={name:'John',content:{number:3,verses:[{number:'16',text:'God so loved the world.'}]}};
  const bible={ready:false,translations:[{id:'test'}],personal:{defaultTranslation:'test',lastRead:ref,history:[],homePreviews:cached?{[JSON.stringify(['test','JHN',3])]:preview}:{}},cacheHomePreviews:previews=>{Object.assign(bible.personal.homePreviews,previews);}};
  const study={ready:false,error:null};let resolveChapter;
  const pending=new Promise(resolve=>{resolveChapter=resolve;});
  const {StartupGate}=loader({
    react:h.hooks,
    '@/components/animations/Motion':{useMotionEnabled:()=>true},
    '../bible/BibleProvider':{useBible:()=>bible},
    '../study/StudyProvider':{useStudy:()=>study},
    '../bible/readerData':{readerData:{books:async id=>{reads.push(id);return [{id:'JHN',name:'John'}];},chapter:reference=>{reads.push(reference);return pending;}}},
  })('src/home/StartupGate.tsx');
  return {bible,study,reads,resolveChapter,render:(ready=true)=>h.render(()=>StartupGate({interfaceReady:ready,children:'home'})),effects:()=>h.effects()};
}
async function clockTest(run) {
  const original={raf:global.requestAnimationFrame,cancel:global.cancelAnimationFrame,timeout:global.setTimeout,clear:global.clearTimeout};
  let frames=[],finishShell;
  global.requestAnimationFrame=fn=>{frames.push(fn);return frames.length;};global.cancelAnimationFrame=()=>{};
  global.setTimeout=(fn,ms)=>{assert.equal(ms,800);finishShell=fn;return 1;};global.clearTimeout=()=>{};
  const frame=()=>{const current=frames;frames=[];current.forEach(fn=>fn());};
  try {await run({frame,finish:()=>finishShell()});} finally {global.requestAnimationFrame=original.raf;global.cancelAnimationFrame=original.cancel;global.setTimeout=original.timeout;global.clearTimeout=original.clear;}
}
test('header and navigation start without Home data; Home waits for both preparation and their completed opening phase',async()=>clockTest(async({frame,finish})=>{
  const h=harness();let tree=h.render();h.effects();assert.equal(tree.props.children,'home');assert.equal(h.reads.length,0);
  tree.props.value.markReady('main');tree.props.value.markReady('tabs');tree=h.render();h.effects();frame();frame();tree=h.render();h.effects();
  assert.equal(tree.props.value.revealed,true);assert.equal(tree.props.value.contentReady,false);
  h.bible.ready=true;h.study.ready=true;tree=h.render();h.effects();assert.equal(h.reads.length,2);
  h.resolveChapter({number:3,verses:[{number:'16',text:'God so loved the world.'}]});await flush();tree=h.render();h.effects();
  tree.props.value.markReady('home');tree=h.render();h.effects();assert.equal(tree.props.value.contentReady,false);
  finish();tree=h.render();h.effects();assert.equal(tree.props.value.contentReady,true);
  assert.ok(Object.keys(h.bible.personal.homePreviews).length);h.render();h.effects();assert.equal(h.reads.length,2);
}));
test('saved previews prepare Home without any Bible queries, and stay hidden until the header finishes',async()=>clockTest(async({frame,finish})=>{
  const h=harness(true);h.bible.ready=true;h.study.ready=true;let tree=h.render();h.effects();
  for(const part of ['main','tabs','home'])tree.props.value.markReady(part);
  tree=h.render();h.effects();frame();frame();tree=h.render();h.effects();
  assert.equal(tree.props.value.contentReady,false);assert.equal(h.reads.length,0);
  finish();tree=h.render();assert.equal(tree.props.value.contentReady,true);
}));
test('a Study error keeps the normal page and its retry interface usable',async()=>{
  const h=harness(true);h.bible.ready=true;h.study.error='Storage unavailable';h.render();h.effects();const tree=h.render();assert.equal(tree.props.children,'home');
});
