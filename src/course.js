// Original procedural courses for the port; no upstream stage layouts or art.
export const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
export const stageSize = Array.from({length:15},(_,i)=>26+i*2);
export const starts=stageSize.reduce((a,n)=>[...a,a.at(-1)+n],[0]);
export const terrain=[], sweets=[], hazards=[];
const gaps=[];
for(let i=0;i<stageSize.length;i++){
 const len=stageSize[i], start=starts[i];
 const holes=new Set([Math.floor(len*.32),Math.floor(len*.67)]);
 for(let k=0;k<len;k++){
   const s=start+k, skip=holes.has(k), mid=k<4||k>len-5?0:Math.round(Math.sin(k*.36+i)*Math.min(1+i*.1,2));
   const half=k<4||k>len-5?3:i>8?2:3;
   const keys=skip?[]:Array.from({length:half*2+1},(_,j)=>({x:mid+j-half,s,width:1,hit:-10}));
   terrain[s]={s,i,skip,mid,half,keys};
   if(skip){gaps.push({lip:s-.5,end:s+.5,stage:i});continue}
   if(k>5&&k<len-4&&k%5===1) sweets.push({i,s,x:mid,taken:false});
   if(k>7&&k<len-4&&k%8===3) hazards.push({type:'rotor',i,s,x:mid-1,cx:mid-1,y:0,h:.45,n:.72});
 }
}
for(let s=starts.at(-1);s<starts.at(-1)+3;s++)terrain[s]={s,i:14,skip:false,mid:0,half:3,keys:Array.from({length:7},(_,j)=>({x:j-3,s,width:1,hit:-10}))};
export function at(x,s){return terrain[Math.round(s)]?.keys.find(k=>Math.abs(k.x-x)<=.5)??null}
export function animateHazards(t){for(const h of hazards)h.cx=h.x+Math.sin(t*1.8+h.s)*.65}
export function ahead(p){return gaps.find(g=>g.stage===p.stage&&g.end>p.s-.6&&g.lip<p.s+14)}
export function gapsForStage(i){return gaps.filter(g=>g.stage===i)}
