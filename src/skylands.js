// Original art: tiered floating islands, engraved keycaps and a small parcel drone.
// No images, materials, fonts or geometry from the upstream game.
const palettes=[
 [0x51c2a1,0x79d3b7,0xa4e5b1,0x72bade,0x3c7584,0x2a586d],
 [0xe39975,0xf4bf80,0xf4df9f,0xce8ea5,0x794a76,0x533865],
 [0x9abffa,0xbab5f2,0x95d7ed,0x8de8d2,0x466199,0x294b76],
];
const engravings=['F','J','A','S','D','K','L','W','R','T','X','Z'];
const bitmaps={
 F:'111100100110100',J:'001001001101111',A:'010101111101101',S:'111100111001111',
 D:'110101101101110',K:'101101110101101',L:'100100100100111',W:'101101111111101',
 R:'110101110101101',T:'111010010010010',X:'101101010101101',Z:'111001010100111',
};
function stripes(row,k){
 return k===0?0:(Math.abs(k+Math.floor(row/4))%3)+1
}
export function drawKeycap(r,x,y,z,stage,key,row,gap,near){
 const pal=palettes[Math.floor(stage/5)];
 const color=gap?0xffcc67:pal[stripes(row,key)];
 if(!near){
   r.box(x-.101,y-.109,z-.100,.202,.11,.20,color);
   return;
 }
 // Three height bands read as key switches without specular shimmer or texture fetches.
 r.box(x-.102,y-.120,z-.102,.204,.070,.204,pal[4]);
 r.box(x-.097,y-.056,z-.095,.194,.041,.190,color);
 r.box(x-.083,y-.019,z-.080,.166,.019,.160,color);
 if(gap){
   for(let j=0;j<3;j++){
     r.box(x-.034+j*.012,y,z-.014-j*.012,.023,.004,.008,0x503851);
     r.box(x+.015-j*.012,y,z-.014-j*.012,.023,.004,.008,0x503851);
   }
 }else if(row%2===0&&Math.abs(key)<=2){
   const glyph=bitmaps[engravings[(row+Math.abs(key)*3)%engravings.length]];
   for(let j=0;j<5;j++){
    let i=0;
    while(i<3){
      if(glyph[j*3+i]!=='1'){i++;continue}
      const x0=i;
      while(i<3&&glyph[j*3+i]==='1')i++;
      r.box(x-.023+x0*.015,y,z-.042+j*.013,.015*(i-x0),.003,.0135,0x243e51);
    }
   }
 }else{
   r.box(x-.037,y,z-.036,.074,.003,.009,pal[4]);
 }
}
export function drawCourier(r,x,y,z,lost,ground,speed,t,less){
 const fl=less||!ground?0:Math.min(1,speed/4)*Math.sin(t*24)*.025;
 const shell=lost?0xfa7f87:0xf7ce83;
 r.box(x-.053,y+.031,z-.059,.106,.118,.12,shell);
 r.box(x-.063,y+.136,z-.047,.126,.067,.10,0x48a49e);
 r.box(x-.046,y+.152,z+.053,.092,.029,.009,0xd1fff0);
 r.box(x-.041,y+.073,z-.079,.082,.082,.032,0xb55164);
 r.box(x-.013,y+.070,z-.083,.026,.086,.005,0xffc16b);
 r.box(x+.042,y+.061,z-.03,.042,.044,.053,0x54c6af);
 r.box(x-.084,y+.061,z-.03,.042,.044,.053,0x54c6af);
 r.box(x-.05,y+.004,z-.051+fl,.043,.045,.069,0x2d465c);
 r.box(x+.007,y+.004,z-.051-fl,.043,.045,.069,0x2d465c);
}
export function drawArch(r,y,z){
 for(const sign of [-1,1]){
   r.box(sign*.58-.045,y,z-.05,.09,.435,.10,0x578f9b);
   r.box(sign*.58-.034,y+.08,z+.051,.068,.31,.014,0x7fe2c0);
   r.box(sign*.51-.052,y+.414,z-.05,.104,.09,.10,0x52c9bb);
 }
 r.box(-.49,y+.48,z-.05,.98,.073,.10,0x7fe2c0);
 r.box(-.10,y+.542,z-.053,.20,.063,.106,0xffd178);
}
const hills=[
  [[2.0,-4.9,1.6],[3.2,-10.4,2.5],[2.6,-16.0,3.0]],
  [[2.35,-5.6,1.55],[3.7,-12.4,2.7],[2.55,-20.2,3.2]],
];
export function drawSkylands(r,stage,s,inXR){
 const region=Math.floor(stage/5),pal=palettes[region];
 for(let side=0;side<2;side++){
  const sign=side?1:-1;
  for(let j=0;j<3;j++){
   const [rx,rz,w]=hills[side][j], x=sign*rx-w*.5,z=rz+((s*.065+j)%1.5), y=-1.95-j*.12;
   r.box(x,y,z,w,.16,.79*w,pal[4]);
   r.box(x+.17*w,y-.105,z+.12*w,.66*w,.105,.55*w,pal[5]);
   r.box(x+.30*w,y-.23,z+.24*w,.40*w,.125,.29*w,pal[5]);
   r.box(x+.44*w,y-.30,z+.33*w,.11*w,.07,.14*w,pal[5]);
   for(let t=0;t<4;t++){
    const u=x+.10*w+t*.225*w,v=z+.12*w+((t*19+j)%7)*.08,h=.10+(t*39+j*28)%15*.018;
    r.box(u,y+.15,v,.03,h,.03,region===1?0xba7c78:0x3d888e);
    r.box(u-.058,y+.21+h*.28,v-.045,.145,h*.58,.13,pal[t%3]);
    r.box(u-.031,y+.22+h*.80,v-.027,.09,h*.44,.08,pal[(t+1)%3]);
   }
  }
 }
 // Distant layered aurora tiles, fixed in reference space: no forced camera motion.
 for(let j=0;j<9;j++){
   const x=(j-4)*1.18,y=.75+Math.sin(j*.59)*.33, tint=region===1?0x4c4670:region===2?0x2a627e:0x294e6c;
   r.box(x,y,-23-(j%2)*.28,1.11,.10+(j%3)*.07,.12,tint);
 }
 if(inXR){
   // Calm lower void marker, well behind the control panel and course.
   r.box(-1.1,-2.4,-7,2.2,.018,.08,0x233f55);
 }
}
