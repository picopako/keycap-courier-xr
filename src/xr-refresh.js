// Nominal session rate is a runtime setting, not a measurement of rendered frames.
export function trackXRRefresh(session) {
 const targetHz=90;
 const read=()=>Number.isFinite(session.frameRate)&&session.frameRate>0?session.frameRate:null;
 const initialHz=read();
 const advertisedHz=Array.from(session.supportedFrameRates??[]).filter(n=>Number.isFinite(n)&&n>0);
 let latestHz=initialHz, changeCount=0, request='unavailable', stopped=false;
 const changes=[];
 function readChange(){
   const next=read();
   if(next===latestHz)return;
   latestHz=next;changeCount++;
   if(changes.length<16)changes.push(next);
 }
 session.addEventListener('frameratechange',readChange);
 if(typeof session.updateTargetFrameRate==='function'&&advertisedHz.includes(targetHz)){
   if(initialHz===targetHz)request='already-current';
   else {
     request='pending';
     try {
       Promise.resolve(session.updateTargetFrameRate(targetHz)).then(
         ()=>{if(!stopped){request='accepted';readChange()}},
         ()=>{if(!stopped){request='rejected';readChange()}}
       );
     } catch {request='rejected'}
   }
 }
 function snapshot(){return {targetHz,advertisedHz:[...advertisedHz],initialHz,latestHz,changes:[...changes],changeCount,request}}
 return {
   report(){if(!stopped)readChange();return snapshot()},
   stop(){if(!stopped){readChange();stopped=true;session.removeEventListener('frameratechange',readChange)}return snapshot()}
 };
}
