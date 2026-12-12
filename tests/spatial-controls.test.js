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
