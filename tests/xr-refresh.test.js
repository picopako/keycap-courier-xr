import test from 'node:test';
import assert from 'node:assert/strict';
import {trackXRRefresh} from '../src/xr-refresh.js';
class Session extends EventTarget {
 constructor(rates,initial){super();this.supportedFrameRates=rates;this.frameRate=initial;this.requested=[];}
 async updateTargetFrameRate(rate){this.requested.push(rate);this.change(rate);}
 change(rate){this.frameRate=rate;this.dispatchEvent(new Event('frameratechange'));}
}
test('72-only stays at 72 without requesting 90',()=>{
 const s=new Session(Float32Array.of(72),72),r=trackXRRefresh(s);
 assert.deepEqual(s.requested,[]);
 assert.deepEqual(r.stop(),{targetHz:90,advertisedHz:[72],initialHz:72,latestHz:72,changes:[],changeCount:0,request:'unavailable'});
});
test('advertised 90 requested once, records subsequent runtime changes',async()=>{
 const s=new Session(Float32Array.of(72,90),72),r=trackXRRefresh(s);
 await Promise.resolve();
 s.change(72);s.change(90);
 assert.deepEqual(s.requested,[90]);
 assert.deepEqual(r.report(),{targetHz:90,advertisedHz:[72,90],initialHz:72,latestHz:90,changes:[90,72,90],changeCount:3,request:'accepted'});
 r.stop();s.change(72);assert.equal(r.report().latestHz,90);
});
test('reject, sync failure, missing API or already at 90 do not block the game',async()=>{
 const s=new Session([72,90],72);
 s.updateTargetFrameRate=async()=>{throw Error('denied')};
 const rejected=trackXRRefresh(s);await Promise.resolve();
 assert.equal(rejected.stop().request,'rejected');assert.equal(rejected.report().latestHz,72);
 s.updateTargetFrameRate=()=>{throw Error('sync')};
 assert.equal(trackXRRefresh(s).stop().request,'rejected');
 s.updateTargetFrameRate=undefined;
 assert.equal(trackXRRefresh(s).stop().request,'unavailable');
 const ready=new Session([72,90],90);
 assert.equal(trackXRRefresh(ready).stop().request,'already-current');assert.deepEqual(ready.requested,[]);
});
