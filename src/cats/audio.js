// A very short voiced trill with two moving resonances. Runs only on the
// first call. Reuse the campus action bus for level, pan and mute controls.
export function catSound(kind,hz){
 const {exp,sin,cos,PI,pow,min}=Math,duration=kind==='cat-chirp'?.392:.54;
 const b=new Float32Array(Math.ceil(duration*hz));
 let phase=0,previous=0;
 for(let i=0;i<b.length;i++){
   const t=i/hz/duration;
   const f=(duration<.4?1.25:1)*(466+174*sin(t*PI*1.15-.48)-53*t+11*sin(t*36.2));
   phase+=f*(2*PI/hz);
   const formant=1150-495*t,bright=2450-680*t;
   let y=0;
   for(let k=1;k<=8;k++){
     const q=f*k;
     const g=.33*exp(-.5*pow((q-formant)/353,2))+.18*exp(-.5*pow((q-bright)/490,2));
     y+=sin(phase*k+.036*sin(37*t+k))*(g+.22/k)/Math.sqrt(k);
   }
   const edge=min(1,t*8)*pow(sin(t*PI),.8)*(.92+.08*cos(66*t));
   b[i]=previous=.29*previous+.71*edge*y;
 }
 return b;
}
