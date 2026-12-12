const V=`attribute vec3 pos; attribute vec3 color; uniform mat4 camera; varying vec3 tint; void main(){gl_Position=camera*vec4(pos,1.0);tint=color;}`;
const F=`precision mediump float; varying vec3 tint; void main(){gl_FragColor=vec4(tint,1.0);}`;
const faces=[
 [[0,0,0],[1,0,0],[1,1,0],[0,1,0],.78], [[1,0,1],[0,0,1],[0,1,1],[1,1,1],.76],
 [[0,0,1],[0,0,0],[0,1,0],[0,1,1],.68], [[1,0,0],[1,0,1],[1,1,1],[1,1,0],.86],
 [[0,1,0],[1,1,0],[1,1,1],[0,1,1],1], [[0,0,1],[1,0,1],[1,0,0],[0,0,0],.57]
];
export const batchLimits={boxes:1950,verticesPerBox:24,indicesPerBox:36,stride:16};
export function makeBoxIndices(boxes=batchLimits.boxes){
 const out=new Uint16Array(boxes*36);
 for(let b=0;b<boxes;b++)for(let f=0;f<6;f++){
    const at=b*36+f*6,v=b*24+f*4;
    out[at]=v;out[at+1]=v+1;out[at+2]=v+2;out[at+3]=v;out[at+4]=v+2;out[at+5]=v+3;
 }
 return out;
}
export function multiply(a,b){
 const m=new Float32Array(16);
 for(let i=0;i<4;i++)for(let j=0;j<4;j++)for(let k=0;k<4;k++)m[i*4+j]+=a[k*4+j]*b[i*4+k];
 return m;
}
export function perspective(aspect){
 const f=1/Math.tan(.95/2), n=.05, r=60;
 return new Float32Array([f/aspect,0,0,0,0,f,0,0,0,0,(r+n)/(n-r),-1,0,0,2*r*n/(n-r),0]);
}
export function tabletop(){
 const t=.47,c=Math.cos(t),s=Math.sin(t),y=1.75,z=1.8;
 return new Float32Array([1,0,0,0,0,c,s,0,0,-s,c,0,0,-c*y+s*z,-s*y-c*z,1]);
}
export function renderer(canvas){
 const gl=canvas.getContext('webgl',{alpha:false,antialias:true,xrCompatible:true});
 if(!gl)throw Error('WebGL unavailable / 此浏览器不支持 WebGL');
 const shader=(type,body)=>{const s=gl.createShader(type);gl.shaderSource(s,body);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s};
 const pr=gl.createProgram(), vs=shader(gl.VERTEX_SHADER,V), fs=shader(gl.FRAGMENT_SHADER,F);
 gl.attachShader(pr,vs);gl.attachShader(pr,fs);gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pr));
 gl.deleteShader(vs);gl.deleteShader(fs);
 const buf=gl.createBuffer(), index=gl.createBuffer(),matrix=gl.getUniformLocation(pr,'camera');
 const raw=new ArrayBuffer(batchLimits.boxes*24*16),vertices=new Float32Array(raw),packed=new Uint8Array(raw);
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,index);
 gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,makeBoxIndices(),gl.STATIC_DRAW);
 const pos=gl.getAttribLocation(pr,'pos'), color=gl.getAttribLocation(pr,'color');let n=0,dropped=0;
 const box=(x,y,z,w,h,d,t)=>{
   if(n===batchLimits.boxes){dropped++;return}
   const red=t>>>16&255,green=t>>>8&255,blue=t&255;
   let off=n++*24*4;
   for(const f of faces){
     const a=f[4],r=Math.round(red*a),g=Math.round(green*a),b=Math.round(blue*a);
     for(let i=0;i<4;i++){
       const p=f[i];vertices[off]=x+p[0]*w;vertices[off+1]=y+p[1]*h;vertices[off+2]=z+p[2]*d;
       const at=(off+3)*4;packed[at]=r;packed[at+1]=g;packed[at+2]=b;packed[at+3]=255;off+=4;
     }
   }
 };
 function begin(){n=dropped=0}
 function upload(){
   gl.useProgram(pr);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,packed.subarray(0,n*24*16),gl.DYNAMIC_DRAW);
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,index);
   gl.enableVertexAttribArray(pos);gl.enableVertexAttribArray(color);gl.vertexAttribPointer(pos,3,gl.FLOAT,false,16,0);gl.vertexAttribPointer(color,3,gl.UNSIGNED_BYTE,true,16,12);gl.enable(gl.DEPTH_TEST);
 }
 function stats(){return {boxes:n,dropped,trianglesPerView:n*12,vertexUploadBytes:n*24*16}}
 function clear(target){gl.bindFramebuffer(gl.FRAMEBUFFER,target);gl.clearColor(.047,.10,.18,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)}
 function draw(x,y,w,h,m){gl.viewport(x,y,w,h);gl.uniformMatrix4fv(matrix,false,m);gl.drawElements(gl.TRIANGLES,n*36,gl.UNSIGNED_SHORT,0)}
 return {gl,begin,box,upload,clear,draw,stats};
}
