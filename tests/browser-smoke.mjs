import assert from 'node:assert/strict';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try {
 const page=await browser.newPage({viewport:{width:1000,height:720}});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 const address=process.env.TEST_URL||'http://127.0.0.1:8521';
 await page.goto(address);
 await page.waitForFunction(()=>document.querySelector('#xr').disabled&&document.querySelector('#info').textContent.includes('Stage 1/15'));
 await page.locator('canvas').click({position:{x:590,y:270}});
 await page.keyboard.down('w');await page.waitForTimeout(530);await page.keyboard.up('w');
 assert.match(await page.locator('#info').innerText(),/Speed XP [1-9]/);
 await page.getByRole('button',{name:'中文'}).click();
 assert.equal(await page.locator('html').getAttribute('lang'),'zh-Hans');
 await page.getByRole('button',{name:'重开本关'}).click();
 assert.match(await page.locator('#info').innerText(),/第|关卡 1\/15/);
 assert.equal(await page.locator('#error').innerText(),'');
 await page.setViewportSize({width:360,height:620});
 const boxes=await page.locator('.overlay,.inputs,.credit').evaluateAll(els=>els.map(e=>e.getBoundingClientRect().toJSON()));
 assert.ok(boxes.every(b=>b.x>=0&&b.right<=360&&b.top>=0&&b.bottom<=620));
 assert.ok(boxes[0].bottom<boxes[1].top);
 assert.deepEqual(errors,[]);

 const mock=await browser.newPage({viewport:{width:1000,height:720}});
 mock.on('pageerror',e=>errors.push(e.message));
 await mock.addInitScript(()=>{
  const identity=Float32Array.of(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1);
  globalThis.__xr={requested:0,poses:0,views:0,end:0};
  class Session extends EventTarget {
   constructor(){super();this.inputSources=[];this.visibilityState='visible';globalThis.__mockSession=this}
   requestReferenceSpace(t){if(t!=='local')throw Error('incorrect space');return Promise.resolve({})}
   updateRenderState(v){if(!v.baseLayer)throw Error('no projection layer')}
   requestAnimationFrame(fn){if(this.ended)return;requestAnimationFrame(t=>{if(!this.ended)fn(t,{session:this,getViewerPose(){globalThis.__xr.poses++;return{views:[{projectionMatrix:identity,transform:{inverse:{matrix:identity}},i:0},{projectionMatrix:identity,transform:{inverse:{matrix:identity}},i:1}]}}})})}
   end(){this.ended=true;globalThis.__xr.end++;this.dispatchEvent(new Event('end'));return Promise.resolve()}
  }
  WebGLRenderingContext.prototype.makeXRCompatible=()=>Promise.resolve();
  globalThis.XRWebGLLayer=class{constructor(s){this.framebuffer=null}getViewport(v){globalThis.__xr.views++;return{x:v.i*100,y:0,width:100,height:100}}};
  Object.defineProperty(navigator,'xr',{value:{isSessionSupported:async()=>true,requestSession(type){if(type!=='immersive-vr'||!navigator.userActivation.isActive)throw Error('not an immersive click');globalThis.__xr.requested++;return Promise.resolve(new Session())}}});
 });
 const perfAddress=new URL(address);perfAddress.searchParams.set('xrperf','1');
 await mock.goto(perfAddress.toString());
 await mock.getByRole('button',{name:'Enter Full Space'}).click();
 await mock.waitForFunction(()=>globalThis.__xr.poses>=4);
 const metrics=await mock.evaluate(()=>globalThis.__xr);
 assert.equal(metrics.requested,1);assert.equal(metrics.views,metrics.poses*2);
 const perf=await mock.evaluate(()=>({report:globalThis.keycapXRPerf(),poses:globalThis.__xr.poses}));
 assert.equal(perf.report.intervals,perf.poses-1);
 assert.equal(perf.report.peakBatch.dropped,0);
 assert.equal(perf.report.peakBatch.vertexUploadBytes,perf.report.peakBatch.boxes*384);
 // Use a tracked hand targeting the forward key; verify simulation movement and release.
 await mock.evaluate(()=>{
   const s=globalThis.__mockSession,hand={hand:{},targetRaySpace:{}};
   s.inputSources=[hand];
   const aim=Float32Array.of(1,0,0,0,0,1,0,0,0,0,1,0,.87,-.36,0,1);
   const e=new Event('selectstart');Object.assign(e,{inputSource:hand,frame:{getPose:()=>({transform:{matrix:aim}})}});
   // From the live frame loop keep reporting a valid tracked pointer.
   const raf=s.requestAnimationFrame.bind(s);
   s.requestAnimationFrame=fn=>raf((now,f)=>{f.getPose=()=>({transform:{matrix:aim}});fn(now,f)});
   s.dispatchEvent(e);
 });
 await mock.waitForFunction(()=>/Speed XP [2-9]/.test(document.querySelector('#info').textContent));
 await mock.evaluate(()=>{
   const s=globalThis.__mockSession,e=new Event('selectend');Object.assign(e,{inputSource:s.inputSources[0]});s.dispatchEvent(e);
 });
 await mock.getByRole('button',{name:'Exit Full Space'}).click();
 await mock.waitForFunction(()=>globalThis.__xr.end===1&&document.querySelector('#xr').textContent==='Enter Full Space');
 assert.equal(await mock.locator('#error').innerText(),'');
 const lastReport=await mock.evaluate(()=>keycapXRPerf());assert.ok(lastReport.intervals>0);
 console.log('Starting XR batch:',JSON.stringify(perf.report.peakBatch),'session peak:',JSON.stringify(lastReport.peakBatch));
 assert.deepEqual(errors,[]);
 console.log('Browser: desktop WebGL, keyboard movement, locale switch, reset, mobile layout, and mocked XR click, stereo draw, and exit passed.');
}finally{await browser.close()}
