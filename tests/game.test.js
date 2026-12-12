import test from 'node:test';
import assert from 'node:assert/strict';
import { game, initial } from '../src/simulation.js';
import { starts,stageSize,terrain,at,gapsForStage } from '../src/course.js';
import { multiply,perspective } from '../src/render.js';
const none={up:false,down:false,left:false,right:false,slow:false};
test('all fifteen procedural stages have safe starts, landings and distinct one-row gaps',()=>{
 assert.equal(stageSize.length,15);
 for(let i=0;i<15;i++){
  assert.ok(at(0,starts[i]));
  for(const g of gapsForStage(i)){
   assert.equal(g.end-g.lip,1);
   assert.equal(terrain[Math.floor(g.lip)+1].skip,true);
   assert.ok(terrain[Math.floor(g.lip)].keys.length);
   assert.ok(terrain[Math.ceil(g.end)].keys.length);
  }
 }
});
test('upstream sim moves, jumps, then lands using port course data',()=>{
 const u=initial(),g=game(u),z=g.p.s;
 g.advance(.1,{...none,up:true});
 assert.ok(g.p.s>z);
 g.jump();g.advance(.1,{...none,up:true});assert.ok(g.p.y>.2);
 for(let i=0;i<30;i++)g.advance(.025,none);
 assert.equal(g.p.ground,true);
 g.reset(10);assert.equal(g.p.s,starts[10]);assert.equal(u.stage,10);
});
test('column-major matrix multiplication preserves identity',()=>{
 const ident=Float32Array.of(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1);
 const p=perspective(1.5);assert.deepEqual(multiply(p,ident),p);assert.deepEqual(multiply(ident,p),p);
});
