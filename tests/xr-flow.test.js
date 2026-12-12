import test from 'node:test';
import assert from 'node:assert/strict';
test('windowed and mocked XR lifecycle: trusted-click request, stereo views, denied fallback, exit',async()=>{
 class Element extends EventTarget {
   constructor(){super();this.textContent='';this.disabled=false;this.style={};this.clientWidth=800;this.clientHeight=500}
 }
 const els=Object.fromEntries(['view','xr','reset','hint','lang','info','error','xr-report'].map(k=>[k,new Element()]));
 const doc=new EventTarget();
 Object.assign(doc,{documentElement:{lang:'en'},activeElement:null,getElementById:id=>els[id],querySelectorAll:()=>[]});
 globalThis.document=doc;
 globalThis.location={search:'?xrperf=1'};
 globalThis.addEventListener=()=>{};
 const events={draws:0,uploads:0,requests:0,views:0};
 const gl=new Proxy({getShaderParameter:()=>true,getProgramParameter:()=>true,drawElements:()=>events.draws++,bufferData:(target,type,usage)=>{if(type instanceof Uint8Array)events.uploads++},makeXRCompatible:async()=>{}},{get:(t,p)=>t[p]??(typeof p==='string'&&p.toUpperCase()===p?1:()=>({}))});
 els.view.getContext=()=>gl;
 const desktopFrames=[];globalThis.requestAnimationFrame=fn=>desktopFrames.push(fn);
 const id=Float32Array.of(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1);
 const views=Array.from({length:2},()=>({projectionMatrix:id,transform:{inverse:{matrix:id}}}));
 let immersiveFrames=[],session,allowed=false,inside=false;
 class Session extends EventTarget {
   constructor(){super();this.inputSources=[];this.visibilityState='visible';this.frameRate=72;this.supportedFrameRates=Float32Array.of(72,90)}
   async updateTargetFrameRate(n){assert.equal(n,90);this.frameRate=n;this.dispatchEvent(new Event('frameratechange'))}
   requestReferenceSpace(mode){assert.equal(mode,'local');return Promise.resolve({})}
   updateRenderState({baseLayer}){assert.ok(baseLayer)}
   requestAnimationFrame(fn){immersiveFrames.push(fn)}
   async end(){immersiveFrames=[];this.dispatchEvent(new Event('end'))}
 }
 globalThis.XRWebGLLayer=class {constructor(){this.framebuffer={}}getViewport(){events.views++;return{x:0,y:0,width:100,height:100}}};
 const xr={isSessionSupported:async()=>true,requestSession(type){assert.equal(type,'immersive-vr');assert.ok(inside);events.requests++;return allowed?Promise.resolve(session=new Session()):Promise.reject(new Error('denied fixture'))}};
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:{xr,languages:['en']}});
 await import('../src/app.js');
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(els.xr.textContent,'Enter Full Space');
 desktopFrames.shift()(100);
 assert.equal(events.draws,1);
 inside=true;els.xr.dispatchEvent(new Event('click'));inside=false;
 await new Promise(resolve=>setImmediate(resolve));
 assert.match(els.error.textContent,/Could not start/);
 desktopFrames.shift()(126);assert.equal(events.draws,2);
 allowed=true;inside=true;els.xr.dispatchEvent(new Event('click'));inside=false;
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(els.xr.textContent,'Exit Full Space');assert.equal(els.error.textContent,'');
 // Desktop callback queued before entering XR must not draw or restart itself.
 desktopFrames.shift()(138);assert.equal(events.draws,2);
 const frame={session,getViewerPose:()=>({views})};
 immersiveFrames.shift()(140,frame);
 assert.equal(events.draws,4);
 assert.equal(events.uploads,3,'one geometry upload for the two XR eyes');
 assert.equal(events.views,2);assert.equal(events.requests,2);
 els.xr.dispatchEvent(new Event('click'));
 assert.equal(els.xr.textContent,'Enter Full Space');
 assert.equal(keycapXRPerf().nominal.initialHz,72);
 assert.equal(keycapXRPerf().nominal.latestHz,90);
 assert.equal(keycapXRPerf().nominal.request,'accepted');
 assert.match(els['xr-report'].textContent,/nominal session 72.0 → 90.0 Hz/);
 desktopFrames.shift()(152);assert.equal(events.draws,5);
});
