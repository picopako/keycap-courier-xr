// One geometric map for rendering, highlighting and hits. Units: meters in local XR space.
export const deck={x:.61,y:-.63,z:-1.48,w:.72,h:.60};
export const buttons=[
 {id:'up',x:.80,y:-.43,w:.18,h:.14},
 {id:'left',x:.62,y:-.28,w:.17,h:.14},
 {id:'down',x:.80,y:-.28,w:.18,h:.14},
 {id:'right',x:.99,y:-.28,w:.17,h:.14},
 {id:'jump',x:1.18,y:-.30,w:.12,h:.27},
 {id:'run',x:.80,y:-.57,w:.36,h:.12},
];
export function controlHit(matrix){
 // XR rays point down local -Z. Positive t means in front of the input device.
 if(!matrix||matrix[10]<.001)return null;
 const t=(matrix[14]-deck.z)/matrix[10];
 if(t<=0||t>5)return null;
 const x=matrix[12]-matrix[8]*t,y=matrix[13]-matrix[9]*t;
 for(const b of buttons)if(x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h)return {id:b.id,x,y};
 return null;
}
// The platform may derive a transient primary action from gaze without exposing raw eye data.
// Neither transient-pointer nor gaze guarantees eye origin; never synthesize one from head pose.
function platformPointing(src){
 return !src.hand&&!src.gamepad&&['transient-pointer','gaze'].includes(src.targetRayMode);
}
const handKey=src=>src.handedness==='left'||src.handedness==='right'?src.handedness:src;
export function handIsOpen(frame,src,space){
 const index=src.hand?.get?.('index-finger-tip'),thumb=src.hand?.get?.('thumb-tip');
 if(!index||!thumb||!frame?.getJointPose)return false;
 const a=frame.getJointPose(index,space)?.transform.position,b=frame.getJointPose(thumb,space)?.transform.position;
 return !!(a&&b&&Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)>.035);
}
export function spatialInput(){
 const held=new Map(),aim=new Map(),lost=new Map(),tracked=new Set(),pressed=new Set(),waitOpen=new Set(),openFrames=new Map();
 let runner=null,pulse=null;
 function update(sources,getMatrix,isOpen=()=>false){
   for(const src of tracked)if(!sources.includes(src)){lostHand(src);tracked.delete(src)}

   for(const src of new Set([...held.keys(),...aim.keys(),...lost.keys(),...(runner?[runner]:[])])){
     if(!sources.includes(src)){held.delete(src);aim.delete(src);lost.delete(src);if(runner===src)runner=null}
   }
   for(const src of sources){
    const matrix=getMatrix(src);
    if(!matrix){aim.delete(src);const n=(lost.get(src)??0)+1;lost.set(src,n);if(n>=2){held.delete(src);if(runner===src)runner=null;lostHand(src);tracked.delete(src)}continue}
    lost.delete(src);
    if(src.hand){
      tracked.add(src);const key=handKey(src);
      if(waitOpen.has(key)){
        const n=isOpen(src)?(openFrames.get(key)??0)+1:0;
        if(n>=2){waitOpen.delete(key);openFrames.delete(key)}else openFrames.set(key,n);
      }
    }
    const hit=controlHit(matrix);
    if(hit)aim.set(src,hit);else aim.delete(src);
   }
 }
 function lostHand(src){
   if(!src.hand)return;
   const key=handKey(src);if(pressed.delete(key))waitOpen.add(key);
   openFrames.delete(key);
 }
 function hasPriority(now){return tracked.size>0||(pulse!==null&&pulse.until>now)}
 function start(src,matrix,onJump,now=0){
   if(src.hand){
     const key=handKey(src);
     if(!matrix||waitOpen.has(key)||pressed.has(key))return;
     pressed.add(key);tracked.add(src);
   }else if(src.gamepad&&hasPriority(now))return;
   const hit=controlHit(matrix);
   if(hit?.id==='run'){
     if(src.hand){
       runner=runner?null:src;
     }else if(platformPointing(src)){
       // A transient source cannot demonstrate continued tracking: offer a bounded step only.
       pulse={id:'up',until:now+400};
     }
     return;
   }
   if(hit?.id==='jump'){
     if(platformPointing(src))pulse={id:'up',until:now+300};
     onJump();return;
   }
   if(hit){
     if(platformPointing(src))pulse={id:hit.id,until:now+350};
     else{
       if(hit.id==='down'&&runner){runner=null;held.delete(src);return;}
       held.set(src,hit.id);
     }
     return;
   }
   if(!src.hand&&src.gamepad)onJump();
 }
 function down(k,now){
   if(pulse&&now>=pulse.until)pulse=null;
   if(k==='up'&&runner&&![...held.values()].includes('down'))return true;
   return pulse?.id===k||[...held.values()].includes(k);
 }
 function stop(s){
   held.delete(s);
   if(s.hand){const key=handKey(s);pressed.delete(key);waitOpen.delete(key);openFrames.delete(key);}
 }
 function resetLive(){held.clear();aim.clear();lost.clear();tracked.clear();openFrames.clear();runner=pulse=null}
 function suspend(){
   waitOpen.add('left');waitOpen.add('right');
   for(const source of tracked)waitOpen.add(handKey(source));
   for(const key of pressed)waitOpen.add(key);
   pressed.clear();resetLive();
 }
 function clear(){pressed.clear();waitOpen.clear();resetLive()}
 function stopRun(){runner=pulse=null}
 return {update,start,stop,clear,suspend,stopRun,down,hasPriority,held,aim,get running(){return runner!==null}};
}
const GLYPHS={
 up:['00100','01110','10101','00100','00100'],
 down:['00100','00100','10101','01110','00100'],
 left:['00100','01000','11111','01000','00100'],
 right:['00100','00010','11111','00010','00100'],
 jump:['00100','00100','11111','01110','01010'],
 run:['10100','01010','00101','01010','10100'],
 stop:['11111','11111','11111','11111','11111'],
};
export function drawControls(r,controls,stage,max,progress,failed){
 const {x,y,z,w,h}=deck;
 r.box(x-.016,y-.018,z-.029,w+.032,h+.036,.017,0x40546a);
 r.box(x,y,z-.012,w,h,.012,0x162532);
 for(const b of buttons){
   const over=[...controls.aim.values()].some(v=>v.id===b.id);
   const down=b.id==='run'?controls.running:[...controls.held.values()].includes(b.id);
   const action=b.id==='jump',base=action?0xf5bc65:0x63c8bd;
   r.box(b.x,b.y,z-.014,b.w,b.h,.014,0x284250);
   r.box(b.x+.008,b.y+.010,z,b.w-.016,b.h-.020,.009,down?0xf9f0b1:over?0xcbffea:base);
   const icon=GLYPHS[b.id==='run'&&controls.running?'stop':b.id], unit=.010, ox=b.x+b.w/2-2.5*unit, oy=b.y+b.h/2+2.5*unit;
   for(let j=0;j<5;j++)for(let i=0;i<5;i++)if(icon[j][i]==='1'){
     r.box(ox+i*unit,oy-(j+1)*unit,z+.010,unit+.0005,unit+.0005,.002,0x193744)
   }
 }
 // Readable world-space round and stage progress rails; white = completed, gold = current.
 const barW=(w-.08)/max;
 for(let i=0;i<max;i++)r.box(x+.04+i*barW,y+h-.038,z+.005,barW-.004,.018,.005,i<stage?0x8af3cc:i===stage?0xffcc74:0x395063);
 r.box(x+.04,y+h-.061,z+.005,w-.08,.009,.005,0x395063);
 if(progress>0)r.box(x+.04,y+h-.061,z+.012,(w-.08)*progress,.009,.005,failed?0xef6788:0x67edc0);
 for(const hit of controls.aim.values())r.box(hit.x-.007,hit.y-.007,z+.017,.014,.014,.003,0xf9ffdb);
}
