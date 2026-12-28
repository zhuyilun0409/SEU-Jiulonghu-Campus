// A narrow string-bed transient, air from the skirt, and a short hall tail.
// No continuous source. Allocate a buffer only on the first contact.
export function birdSound(kind,rate){
 const snap=kind==='birdSmash',soft=kind==='birdNet',air=kind==='birdAir';
 const a=new Float32Array(Math.ceil(rate*(air?.18:.256)));
 const f=snap?1013:soft?862:1192;
 let seed=7817,band=0,bass=0;
 for(let i=0;i<a.length;i++){
   const t=i/rate;
   const n=(seed=Math.imul(seed,1664525)+1013904223>>>0)/2147483648-1;
   band+=(n-band)*.67;bass+=(band-bass)*(air?.048:.166);
   const tone=Math.sin(Math.PI*2*f*t)*.21+Math.sin(Math.PI*2*f*1.63*t)*.17;
   let x=air?bass*.85*Math.sin(Math.PI*t/.18)**2:
     (tone*Math.exp(-t*47)+(band-bass)*(.69*Math.exp(-t*168)+.115*Math.exp(-t*39))+
       Math.sin(Math.PI*2*(snap?341:493)*t)*.35*Math.exp(-t*124))*Math.min(1,i/13);
   for(const d of [.034,.051])if(i>=d*rate)x+=a[i-Math.round(d*rate)]*(d===.034?.168:.093);
   a[i]=Math.tanh(x);
 }
 return a;
}
