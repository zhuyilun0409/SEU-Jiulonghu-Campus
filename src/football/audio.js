// Short original impact, woodwork and crowd transients. No looping bed.
export function pitchSound(key,hz){
 const crowd=key==='fc-goal',post=key==='fc-post',tap=key==='fc-tap',stop=key==='fc-stop';
 const duration=crowd?1.4:post?.485:.252;
 const out=new Float32Array(Math.ceil(hz*duration));
 let seed=381,low=0,band=0;
 for(let i=0;i<out.length;i++){
   const s=i/hz,r=2*Math.PI*s;
   const n=(seed=Math.imul(1664525,seed)+1013904223>>>0)/2147483648-1;
   band+=(n-band)*.43;low+=(band-low)*(crowd?.145:.062);
   let v=0;
   if(crowd){
     v=(low*2.8+(band-low)*.18)*Math.sin(Math.PI*Math.pow(s/duration,.67))**1.55;
     for(let j=0;j<6;j++)v+=.018*Math.sin(r*(392+j*87+9*Math.sin(s*6+j)))*Math.sin(Math.PI*s/duration)**2;
   }else if(post)v=(.44*Math.sin(r*496)+.22*Math.sin(r*1218)+.18*band)*Math.exp(-10*s)+n*.21*Math.exp(-103*s);
   else v=(.41*band+.19*n)*Math.exp(-s*(stop?22:85))+
      Math.sin(r*((tap?137:88)+68*Math.exp(-s*68)))*Math.exp(-s*28)*(stop?.32:.84)+low*Math.exp(-s*20);
   out[i]=Math.tanh(v*Math.min(1,i/12));
 }
 return out;
}
