// One geometric map for rendering, highlighting and hits. Units: meters in local XR space.
export const deck={x:.61,y:-.50,z:-1.48,w:.66,h:.47};
export const buttons=[
 {id:'up',x:.80,y:-.43,w:.18,h:.14},
 {id:'left',x:.62,y:-.28,w:.17,h:.14},
 {id:'down',x:.80,y:-.28,w:.18,h:.14},
 {id:'right',x:.99,y:-.28,w:.17,h:.14},
 {id:'jump',x:1.18,y:-.30,w:.12,h:.27},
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
export function spatialInput(){
 const held=new Map(),aim=new Map(), lost=new Map();
 function update(sources,getMatrix){
   for(const src of new Set([...held.keys(),...aim.keys(),...lost.keys()])){
     if(!sources.includes(src)){held.delete(src);aim.delete(src);lost.delete(src)}
   }
   for(const src of sources){
    const matrix=getMatrix(src);
    if(!matrix){aim.delete(src);const n=(lost.get(src)??0)+1;lost.set(src,n);if(n>=2)held.delete(src);continue}
    lost.delete(src);
    const hit=controlHit(matrix);
    if(hit)aim.set(src,hit);else aim.delete(src);
   }
 }
 function start(src,matrix,onJump){
   const hit=controlHit(matrix);
   if(hit?.id==='jump'){onJump();return}
   if(hit){held.set(src,hit.id);return}
   // A controller trigger jumps even while aimed toward the course, not onto the panel.
   // Unmapped hand pinches do nothing to avoid spurious starts from system gestures.
   if(!src.hand&&src.gamepad)onJump();
 }
 function stop(s){held.delete(s)}
 function clear(){held.clear();aim.clear();lost.clear()}
 return {update,start,stop,clear,held,aim};
}
const GLYPHS={
 up:['00100','01110','10101','00100','00100'],
 down:['00100','00100','10101','01110','00100'],
 left:['00100','01000','11111','01000','00100'],
 right:['00100','00010','11111','00010','00100'],
 jump:['00100','00100','11111','01110','01010'],
};
export function drawControls(r,controls,stage,max,progress,failed){
 const {x,y,z,w,h}=deck;
 r.box(x-.016,y-.018,z-.029,w+.032,h+.036,.017,0x40546a);
 r.box(x,y,z-.012,w,h,.012,0x162532);
 for(const b of buttons){
   const over=[...controls.aim.values()].some(v=>v.id===b.id);
   const down=[...controls.held.values()].includes(b.id);
   const action=b.id==='jump',base=action?0xf5bc65:0x63c8bd;
   r.box(b.x,b.y,z-.014,b.w,b.h,.014,0x284250);
   r.box(b.x+.008,b.y+.010,z,b.w-.016,b.h-.020,.009,down?0xf9f0b1:over?0xcbffea:base);
   const icon=GLYPHS[b.id], unit=.010, ox=b.x+b.w/2-2.5*unit, oy=b.y+b.h/2+2.5*unit;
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
