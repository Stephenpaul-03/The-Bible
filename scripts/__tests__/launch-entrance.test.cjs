const { test }=require('node:test');
const assert=require('node:assert/strict');
const { loader }=require('../test-support/load-ts.cjs');
const { hookHarness }=require('../test-support/hooks.cjs');
test('Home cards stay hidden while the header starts and enter only once after their own readiness',()=>{
  const h=hookHarness(),scheduled=[];let revealed=false,contentReady=false,focused=true;
  const marker=()=>null;
  const { MainEntrance }=loader({
    react:{...h.hooks,useContext:()=>1},
    '@/src/home/startup':{useStartup:()=>({revealed,contentReady})},
    './Motion':{useMotionEnabled:()=>true,useMotionFocus:()=>focused},
    'react-native-reanimated':{__esModule:true,default:{View:marker},cancelAnimation(){},Easing:{out:x=>x,cubic:0},useSharedValue:value=>h.hooks.useRef({value}).current,useAnimatedStyle:fn=>fn(),withDelay:(delay,value)=>{scheduled.push(delay);return value;},withTiming:value=>value},
  })('components/animations/MainEntrance.tsx');
  const render=()=>h.render(()=>MainEntrance({children:'card',delay:220,phase:'home'}));
  let tree=render();h.effects();assert.deepEqual(scheduled,[]);
  assert.equal(tree.props.style[1].opacity,0);
  assert.deepEqual(tree.props.style[1].transform,[{translateY:14}]);
  revealed=true;render();h.effects();assert.deepEqual(scheduled,[]);
  contentReady=true;render();h.effects();assert.deepEqual(scheduled,[220]);
  render();h.effects();focused=false;render();h.effects();focused=true;render();h.effects();assert.deepEqual(scheduled,[220]);
});
