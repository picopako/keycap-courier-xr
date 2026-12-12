import test from 'node:test';
import assert from 'node:assert/strict';
import {buttons,controlHit,spatialInput} from '../src/spatial-controls.js';
const pointing=(id)=>{
 const b=buttons.find(b=>b.id===id);
 return [1,0,0,0,0,1,0,0,0,0,1,0,b.x+b.w/2,b.y+b.h/2,0,1];
};
test('spatial hit uses the visible button bounds and rejects backwards rays',()=>{
 for(const b of buttons)assert.equal(controlHit(pointing(b.id))?.id,b.id);
 const ray=pointing('up');ray[10]=-1;
 assert.equal(controlHit(ray),null);
});
test('one pinch jumps once, independent second hand can hold forward, release and loss stop movement',()=>{
 const input=spatialInput(), l={hand:{}},r={hand:{}};
 let jumps=0;
 const jump=()=>jumps++;
 input.update([l,r],x=>x===l?pointing('up'):pointing('jump'));
 assert.equal(input.aim.get(r).id,'jump');
 input.start(l,pointing('up'),jump);input.start(r,pointing('jump'),jump);
 assert.equal(input.held.get(l),'up');assert.equal(input.held.has(r),false);assert.equal(jumps,1);
 input.stop(l);assert.equal(input.held.size,0);
 input.start(l,pointing('up'),jump);
 input.update([l],()=>null);input.update([l],()=>null);
 assert.equal(input.held.size,0);assert.equal(input.aim.size,0);
 input.start(l,pointing('left'),jump);input.update([],()=>null);
 assert.equal(input.held.size,0);assert.equal(jumps,1);
 input.start(l,null,jump);assert.equal(jumps,1);
 input.start({gamepad:{}},null,jump);assert.equal(jumps,2);
});
test('same tracked hand toggles autorun, jumps, and cancels with down or tracking loss',()=>{
 const input=spatialInput(),h={hand:{}};
 let jumps=0;
 input.start(h,pointing('run'),()=>jumps++,0);
 input.stop(h);
 assert.equal(input.down('up',500),true);
 input.start(h,pointing('jump'),()=>jumps++,500);
 assert.equal(jumps,1);assert.equal(input.running,true);input.stop(h);
 input.start(h,pointing('down'),()=>jumps++,600);
 assert.equal(input.running,false);assert.equal(input.down('down',601),false);input.stop(h);
 input.start(h,pointing('run'),()=>jumps++,900);
 input.update([h],()=>null);input.update([h],()=>null);
 assert.equal(input.running,false);input.stop(h);
 input.start(h,pointing('run'),()=>jumps++,1000);
 input.stopRun();assert.equal(input.down('up',1001),false);
});
test('runtime gaze/transient primary actions are bounded and never latch or fire on visual hover',()=>{
 for(const targetRayMode of ['gaze','transient-pointer']){
  const input=spatialInput(),s={targetRayMode};
  let jumps=0;
  input.update([s],()=>pointing('run'));
  assert.equal(input.aim.get(s).id,'run');assert.equal(input.down('up',1),false);
  input.start(s,pointing('run'),()=>jumps++,100);
  input.stop(s);input.update([],()=>null);
  assert.equal(input.running,false);assert.equal(input.down('up',499),true);assert.equal(input.down('up',500),false);
  input.start(s,pointing('jump'),()=>jumps++,600);
  assert.equal(jumps,1);assert.equal(input.down('up',601),true);assert.equal(input.down('up',900),false);
 }
});

test('controller is fallback only while tracked hands or a system pointer action have priority',()=>{
 const input=spatialInput(),h={hand:{},handedness:'left'},controller={gamepad:{}},gaze={targetRayMode:'transient-pointer'};
 let jumps=0;
 input.update([h,controller],s=>s===h?pointing('up'):null);
 assert.equal(input.hasPriority(10),true);
 input.start(controller,null,()=>jumps++,10);assert.equal(jumps,0);
 input.update([controller],()=>null);
 assert.equal(input.hasPriority(11),false);
 input.start(controller,null,()=>jumps++,11);assert.equal(jumps,1);
 input.start(gaze,pointing('up'),()=>jumps++,12);
 assert.equal(input.hasPriority(13),true);assert.equal(input.hasPriority(362),false);
});
test('blur disarms closed hand across source replacement, requiring release or confirmed open pose',()=>{
 const input=spatialInput(),h={hand:{},handedness:'left'},replacement={hand:{},handedness:'left'};
 let jumps=0;
 input.start(h,pointing('run'),()=>jumps++,0);assert.equal(input.running,true);
 input.suspend();assert.equal(input.running,false);
 input.update([replacement],()=>pointing('jump'));
 input.start(replacement,pointing('jump'),()=>jumps++,10);assert.equal(jumps,0);
 input.update([replacement],()=>pointing('jump'),()=>true);
 input.start(replacement,pointing('jump'),()=>jumps++,20);assert.equal(jumps,0);
 input.update([replacement],()=>pointing('jump'),()=>true);
 input.start(replacement,pointing('jump'),()=>jumps++,30);assert.equal(jumps,1);
 input.start(replacement,pointing('jump'),()=>jumps++,31);assert.equal(jumps,1);
 input.suspend();input.stop(replacement);
 input.start(replacement,pointing('jump'),()=>jumps++,40);assert.equal(jumps,2);
});
