import {game,initial} from './simulation.js';
import {starts,terrain,hazards,sweets,gapsForStage} from './course.js';
import {renderer,perspective,tabletop,multiply} from './render.js';
import {spatialInput,drawControls,handIsOpen} from './spatial-controls.js';
import {drawSkylands,drawKeycap,drawCourier,drawArch} from './skylands.js';
import {frameMeter} from './xr-perf.js';
import {trackXRRefresh} from './xr-refresh.js';
const diagnostics=new URLSearchParams(globalThis.location?.search??'').get('xrperf')==='1';
let meter=null,lastReport=null,peakBatch=null,refresh=null;
const el=id=>document.getElementById(id), canvas=el('view'), xr=el('xr'), reset=el('reset');
const dict={
 en:{hint:'Cross the floating keycaps. Jump the bright gaps and collect sparks. Keyboard/touch in windowed mode. In XR, pinch the arrows; tap the double chevron to run with one hand and the gold key to jump. Controller optional.',reset:'Restart stage',checking:'Checking Full Space…',unsupported:'Full Space unavailable',supported:'Enter Full Space',exit:'Exit Full Space',stage:'Stage',speed:'Speed XP',lost:'Try again',win:'Stage cleared',end:'Course complete',err:'Could not start immersive mode; desktop mode is still available.'},
 zh:{hint:'踏过漂浮键帽，跳过发光缺口，收集光点。普通模式支持键盘与触屏；全空间捏合悬浮键盘：双箭头切换单手奔跑，金色键跳跃。手柄可选。',reset:'重开本关',checking:'正在检查全空间…',unsupported:'当前设备不支持全空间',supported:'进入全空间',exit:'退出全空间',stage:'关卡',speed:'速度经验',lost:'再试一次',win:'通过本关',end:'完成赛程',err:'全空间启动失败，仍可使用普通模式。'}
};
let lang=(navigator.languages??[navigator.language]).find(x=>/^zh|^en/i.test(x))?.startsWith('zh')?'zh':'en';
let canXR=null, session=null, layer=null, space=null, last=null, status='', transitioning=false;
const state=initial();
const sim=game(state,(name)=>{if(['lose','win','complete'].includes(name)){controls.stopRun();status={lose:'lost',win:'win',complete:'end'}[name]}});
const keys=new Set(), touches=new Map(), controls=spatialInput();
let previousJump=false,r;
function updateUI(){
 const t=dict[lang];document.documentElement.lang=lang==='zh'?'zh-Hans':'en';
 el('hint').textContent=t.hint;reset.textContent=t.reset;el('lang').textContent=lang==='zh'?'English':'中文';
 xr.textContent=session?t.exit:canXR===null?t.checking:canXR?t.supported:t.unsupported;
 xr.disabled=!canXR||transitioning;el('info').textContent=`${t.stage} ${sim.p.stage+1}/15 · ${t.speed} ${Math.floor(state.speed)}${status?` · ${t[status]}`:''}`;
}
function keymap(k){return ({ArrowUp:'up',w:'up',ArrowDown:'down',s:'down',ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right',' ':'jump',Shift:'slow'})[k]??({w:'up',a:'left',s:'down',d:'right'})[k.toLowerCase()]}
const focusInput=()=>document.activeElement?.matches('button,a,input,select,textarea');
addEventListener('keydown',e=>{
 if(e.key==='Escape'&&session){void session.end();return}
 if((e.key===' '||e.key==='Enter')&&focusInput())return;
 const k=keymap(e.key);if(!k||e.metaKey||e.ctrlKey||e.altKey)return;e.preventDefault();keys.add(k);
});
addEventListener('keyup',e=>{const k=keymap(e.key);if(k)keys.delete(k)});
function clearInput(suspend=false){keys.clear();touches.clear();if(suspend)controls.suspend();else controls.clear();previousJump=false;last=null;for(const b of document.querySelectorAll('[data-key]'))b.classList.remove('active')}
addEventListener('blur',()=>clearInput(!!session));document.addEventListener('visibilitychange',()=>clearInput(!!session));
for(const b of document.querySelectorAll('[data-key]')){
 b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);touches.set(e.pointerId,b.dataset.key);b.classList.add('active')});
 for(const event of ['pointerup','pointercancel','lostpointercapture']) b.addEventListener(event,e=>{touches.delete(e.pointerId);b.classList.remove('active')});
 b.addEventListener('click',e=>{if(e.detail!==0)return;const k=b.dataset.key;if(k==='jump')sim.jump();else{keys.add(k);setTimeout(()=>keys.delete(k),150)}});
}
reset.addEventListener('click',()=>{sim.reset();status='';clearInput();updateUI()});
el('lang').addEventListener('click',()=>{lang=lang==='zh'?'en':'zh';updateUI()});
function tick(now,inputSession){
 const dt=last===null?0:Math.min(.04,Math.max(0,(now-last)/1000));last=now;
 const down=k=>keys.has(k)||[...touches.values()].includes(k)||controls.down(k,now);const input={up:down('up'),down:down('down'),left:down('left'),right:down('right'),slow:down('slow')};
 for(const src of controls.hasPriority(now)?[]:inputSession?.inputSources??[]){
   const a=src.gamepad?.axes;if(!a||a.length<2)continue;
   const [x,y]=a.length>=4?[a[2],a[3]]:[a[0],a[1]];
   if(src.handedness!=='right'||inputSession.inputSources.length===1){input.left||=x<-.27;input.right||=x>.27;input.up||=y<-.27;input.down||=y>.27}
 }
 const jumping=down('jump');if(jumping&&!previousJump)sim.jump();previousJump=jumping;
 if(dt>0)sim.advance(dt,input);
 if(Math.floor(now/130)!==Math.floor((now-dt*1000)/130)||dt===0)updateUI();
}
const gapColors=new Set();
function model(inXR=false){
 r.begin();const p=sim.p, scale=.22,z0=-2.8, y0=-1.1,current=Math.floor(p.s),far=inXR?32:38,detail=inXR?10:13;
 const z=s=>z0-(s-p.s)*scale, x=k=>k*scale;
 gapColors.clear();for(const g of gapsForStage(p.stage))gapColors.add(Math.floor(g.lip));
 for(let s=Math.max(0,current-5);s<current+far;s++){
   const row=terrain[s];if(!row)continue;
   for(const k of row.keys){
     const offset=Math.max(0,1-(sim.time-k.hit)*5)*.025;
     drawKeycap(r,x(k.x),y0-offset,z(s),row.i,k.x,s,gapColors.has(s),s<current+detail);
   }
 }
 for(const h of hazards)if(!h.dead&&h.s-p.s<far&&h.s-p.s>=-5){
   const hx=x(h.cx),hz=z(h.s);
   r.box(hx-.080,y0,hz-.08,.16,.13,.16,0xdf587e);
   r.box(hx-.058,y0+.13,hz-.058,.116,.024,.116,0xff8a95);
   r.box(hx-.035,y0+.05,hz+.081,.07,.035,.006,0x623258);
 }
 for(const a of sweets)if(!a.taken&&a.s-p.s<far&&a.s-p.s>=-5){
   const hx=x(a.x),hz=z(a.s),hy=y0+.11+(state.less?0:Math.sin(sim.time*3+a.s)*.018);
   r.box(hx-.028,hy,hz-.027,.056,.080,.054,0xffce67);
   r.box(hx-.055,hy+.028,hz-.022,.11,.024,.044,0xf9ad67);
 }
 const gate=starts[p.stage+1]-1;
 if(Math.abs(gate-p.s)<36)drawArch(r,y0,z(gate));
 drawCourier(r,x(p.x),y0+p.y*.24,z0,p.loss,p.ground,Math.hypot(p.vs,p.vx),sim.time,state.less);
 drawSkylands(r,p.stage,p.s,inXR);
 if(inXR)drawControls(r,controls,p.stage,15,Math.min(1,Math.max(0,(p.s-starts[p.stage])/(starts[p.stage+1]-starts[p.stage]))),p.loss);
 r.upload();
 if(inXR&&meter){const batch=r.stats();if(!peakBatch||batch.vertexUploadBytes>peakBatch.vertexUploadBytes)peakBatch=batch;}
}
function desktop(now){
 if(session)return;
 tick(now,null);
 const d=Math.min(globalThis.devicePixelRatio||1,1.7), w=Math.max(1,Math.floor(canvas.clientWidth*d)),h=Math.max(1,Math.floor(canvas.clientHeight*d));
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 model();r.clear(null);r.draw(0,0,w,h,multiply(perspective(w/h),tabletop()));requestAnimationFrame(desktop);
}
function immersive(now,frame){
 const s=frame.session;if(session!==s)return;s.requestAnimationFrame(immersive);
 const pose=frame.getViewerPose(space);if(!pose||s.visibilityState!=='visible'){last=null;controls.suspend();meter?.interrupt();return}
 controls.update(Array.from(s.inputSources),src=>ray(frame,src),src=>handIsOpen(frame,src,space));
 tick(now,s);model(true);r.clear(layer.framebuffer);
 let stereoViews=0;
 for(const view of pose.views){const v=layer.getViewport(view);if(v){r.draw(v.x,v.y,v.width,v.height,multiply(view.projectionMatrix,view.transform.inverse.matrix));stereoViews++}}
 if(stereoViews===2)meter?.record(now);else meter?.interrupt();
}
function ray(frame,input){return frame?.getPose?.(input.targetRaySpace,space)?.transform.matrix??null}
xr.addEventListener('click',async()=>{
 if(transitioning)return;
 if(session){await session.end();return}
 transitioning=true;updateUI();el('error').textContent='';
 // requestSession is invoked inside the original trusted click, before any await.
 let acquired=null;
 try{
   acquired=await navigator.xr.requestSession('immersive-vr',{optionalFeatures:['hand-tracking']});
   acquired.addEventListener('end',()=>{if(session!==acquired)return;const nominal=refresh?.stop();refresh=null;if(meter){lastReport={...meter.report(),peakBatch,nominal};showPerf(lastReport);console.info('XR callback cadence (local):',lastReport);meter=null;}session=layer=space=null;clearInput();updateUI();requestAnimationFrame(desktop)},{once:true});
   await r.gl.makeXRCompatible();
   const nextLayer=new XRWebGLLayer(acquired,r.gl);
   const nextSpace=await acquired.requestReferenceSpace('local');
   acquired.updateRenderState({baseLayer:nextLayer,depthNear:.05,depthFar:50});
   acquired.addEventListener('selectstart',e=>{
     if(session!==acquired||session.visibilityState!=='visible')return;
     if(!e.inputSource.hand&&e.inputSource.gamepad&&Array.from(acquired.inputSources).some(s=>s.hand&&ray(e.frame,s)))return;
     controls.start(e.inputSource,ray(e.frame,e.inputSource),()=>sim.jump(),e.frame?.predictedDisplayTime??performance.now());
   });
   acquired.addEventListener('selectend',e=>controls.stop(e.inputSource));
   acquired.addEventListener('visibilitychange',()=>{clearInput(true);meter?.interrupt()});
   session=acquired;layer=nextLayer;space=nextSpace;meter=diagnostics?frameMeter():null;peakBatch=null;lastReport=null;clearInput();refresh=trackXRRefresh(acquired);acquired.requestAnimationFrame(immersive);
 }catch(e){try{await acquired?.end()}catch{}el('error').textContent=dict[lang].err;console.warn('XR:',e?.message)}
 finally{transitioning=false;updateUI()}
});
try{r=renderer(canvas);requestAnimationFrame(desktop);if(navigator.xr)navigator.xr.isSessionSupported('immersive-vr').then(v=>{canXR=v;updateUI()},()=>{canXR=false;updateUI()});else canXR=false}
catch(e){canXR=false;el('error').textContent=e.message}
updateUI();

if(diagnostics)globalThis.keycapXRPerf=()=>meter?{...meter.report(),peakBatch,nominal:refresh?.report()}:lastReport;
function showPerf(report){
 const node=el('xr-report');
 if(!node)return;
 const round=(x)=>x==null?'—':x.toFixed(1);
 const {initialHz,latestHz}=report.nominal??{};
 const rates=initialHz===latestHz?round(initialHz):round(initialHz)+' → '+round(latestHz);
 node.textContent=lang==='zh'
   ? `XR 回调均值 ${round(report.fps)} fps · P95 ${round(report.p95Ms)} ms\n≥50 ms ${report.atLeast50Ms} 次 · 样本 ${report.intervals} · 会话标称 ${rates} Hz`
   : `XR callbacks ${round(report.fps)} fps · P95 ${round(report.p95Ms)} ms\n≥50 ms ${report.atLeast50Ms} · ${report.intervals} intervals · nominal session ${rates} Hz`;
 node.hidden=false;
}
