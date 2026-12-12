import test from 'node:test';
import assert from 'node:assert/strict';
import {batchLimits,makeBoxIndices} from '../src/render.js';
import {frameMeter} from '../src/xr-perf.js';
test('static quad indices preserve box topology and fit an unsigned 16-bit index',()=>{
 const small=makeBoxIndices(2),big=makeBoxIndices();
 assert.deepEqual([...small.slice(0,6)],[0,1,2,0,2,3]);
 assert.deepEqual([...small.slice(36,42)],[24,25,26,24,26,27]);
 assert.equal(big.length,batchLimits.boxes*36);
 assert.equal(big.at(-1),batchLimits.boxes*24-1);
 assert.equal(batchLimits.stride*batchLimits.verticesPerBox,384);
});
test('reports 90 Hz cadence, hidden period exclusion and a genuine long frame',()=>{
 const m=frameMeter();
 for(let i=0;i<=90;i++)m.record(i*1000/90);
 let stats=m.report();assert.equal(stats.intervals,90);assert.ok(Math.abs(stats.fps-90)<1e-7);assert.equal(stats.p95Ms,11.1);
 m.interrupt();m.record(2800);m.record(2860);
 stats=m.report();assert.equal(stats.intervals,91);assert.equal(stats.maxMs,60);assert.equal(stats.atLeast50Ms,1);assert.equal(stats.overflow,0);
});
