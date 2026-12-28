// Short mechanical effects for the existing action bus. No timers or loops.
const {sin,exp,min,max,PI,tanh}=Math;
export function galaSample(kind,rate){
 const id=kind.slice(3),rush=id==='air'||id==='motor',jet=id==='jet',power=id==='spark'||id==='slam',chime=id==='star'||id==='goal';
 const duration=rush?.224:jet?.564:power?.287:chime?.233:.128;
 const data=new Float32Array(Math.ceil(rate*duration));
 let seed=216731,hi=0,lo=0,mid=0,last=0;
 for(let i=0;i<data.length;i++){
   const t=i/rate,u=t/duration,r=(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2147483648-1;
   hi+=(r-hi)*.66;mid+=(hi-mid)*.18;lo+=(mid-lo)*.048;
   let v=0;
   if(rush){
     const a=sin(PI*u)**1.7;
     v=(mid+.42*lo)*a;
     if(id==='motor')v+=a*(sin(940*t+2700*t*t)+sin(1460*t+2400*t*t))*.166;
   }else if(jet){
     const a=sin(PI*u)**.73;
     v=(mid-lo)*a*1.1+lo*a;
     const phase=t%.047;
     v+=sin((3750-1450*u)*phase-9000*phase*phase)*exp(-129*phase)*a*.22;
   }else if(chime){
     const f=id==='star'?953:687;
     v=(.513*sin(2*PI*t*f)+.168*sin(2*PI*t*f*2.74)+.14*sin(2*PI*t*f*1.02))*exp(-21*t)+mid*exp(-71*t);
   }else if(id==='spark'){
     const dt=t%.033;v=(hi-mid)*.47*exp(-dt*103)+lo*.967;
     v=(v+.357*sin(1738*t-1740*t*t))*exp(-11*t);
   }else if(power){
     v=lo*2.815*exp(-17*t)+(mid-lo)*.65*exp(-41*t)+sin(t*467+14*(1-exp(-t*79)))*exp(-17*t)*.65;
   }else{
     v=(hi-mid)*.8*exp(-93*t)+.579*sin(t*1178+11*(1-exp(-t*133)))*exp(-49*t)+lo*.793*exp(-36*t);
   }
   last=tanh(v);data[i]=last*min(1,i/24,(data.length-1-i)/88);
 }
 return data;
}
const timbres={
 popGum:['tap',.31],offer:['tap',.24],part:['star',.4],grab:['motor',.24],go:['goal',.42],dash:['air',.28],boost:['motor',.28],jump:['air',.25],bump:['slam',.362],
 brace:['tap',.26],pull:['motor',.182],catch:['tap',.31],throw:['air',.256],dock:['star',.32],
 pulse:['jet',.39],blast:['spark',.44],shock:['spark',.27],coin:['star',.27],paint:['air',.28],
 swipe:['slam',.23],round:['goal',.49],finish:['star',.3],signal:['tap',.185]
};
export function galaCue(hit,e){
 const kit=timbres[e.type];
 if(kit)hit('ga-'+kit[0],kit[1],0,max(-.61,min(.61,(e.x||0)*.000077)));
}
