// Bounded local instrumentation. One record per presented application stereo frame.
export function frameMeter(){
 const bins=new Uint32Array(50001);
 let previous=null,samples=0,sum=0,long=0,overflow=0,max=0;
 function interrupt(){previous=null}
 function record(now){
   if(!Number.isFinite(now))return;
   const before=previous;previous=now;
   if(before===null||now<=before)return;
   const elapsed=now-before;
   samples++;sum+=elapsed;max=Math.max(max,elapsed);
   if(elapsed>=50)long++;
   const i=Math.round(elapsed*10);
   if(i<bins.length)bins[i]++;else overflow++;
 }
 function report(){
   let rank=Math.ceil(samples*.95),p95Ms=null;
   for(let i=0;rank>0&&i<bins.length;i++){
      rank-=bins[i];if(rank<=0)p95Ms=i/10;
   }
   return {intervals:samples,fps:samples?1000*samples/sum:null,p95Ms,atLeast50Ms:long,maxMs:samples?max:null,overflow};
 }
 return {record,report,interrupt};
}
