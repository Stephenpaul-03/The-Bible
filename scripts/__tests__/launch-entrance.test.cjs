const { test }=require('node:test');
const assert=require('node:assert/strict');
const { loader }=require('../test-support/load-ts.cjs');
const { hookHarness }=require('../test-support/hooks.cjs');
test('entrances wait for splash release, run once, and do not replay on returning to the route',()=>{
  const h=hookHarness(),scheduled=[];let revealed=false,focused=true;
  const marker=()=>null;
  const { MainEntrance }=loader({
    react:{...h.hooks,useContext:()=>1},
    '@/src/home/startup':{useStartup:()=>({revealed})},
    './Motion':{useMotionEnabled:()=>true,useMotionFocus:()=>focused},
    'react-native-reanimated':{__esModule:true,default:{View:marker},cancelAnimation(){},Easing:{out:x=>x,cubic:0},useSharedValue:value=>h.hooks.useRef({value}).current,useAnimatedStyle:fn=>fn(),withDelay:(delay,value)=>{scheduled.push(delay);return value;},withTiming:value=>value},
  })('components/animations/MainEntrance.tsx');
  const render=()=>h.render(()=>MainEntrance({children:'card',delay:220}));
  render();h.effects();assert.deepEqual(scheduled,[]);
  revealed=true;render();h.effects();assert.deepEqual(scheduled,[220]);
  render();h.effects();focused=false;render();h.effects();focused=true;render();h.effects();assert.deepEqual(scheduled,[220]);
});
