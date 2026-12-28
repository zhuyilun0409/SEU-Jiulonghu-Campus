// Short stationery and sports-toy foley. One sample per action, generated
// on first use and kept by the existing effects bus (never an audio loop).
const {sin,exp,PI,max,min,tanh}=Math,tau=PI*2;
export function arenaSample(kind,rate){
 const id=kind.slice(3);
 const gun=/^g[0-6]$/.test(id)?Number(id[1]):-1;
 const pop=id==='pop',boom=pop||id==='burst',air=id==='dash'||id==='throw'||id==='double',win=id==='ko';
 const length=boom?.47:win?.42:air?.201:gun===3?.21:.138;
 const a=new Float32Array(Math.ceil(rate*length));
 let seed=291+kind.charCodeAt(kind.length-1)*155,mid=0,lo=0,sub=0;
 const chirp=(t,f,g,k,p=0)=>t<0?0:sin(tau*(t*f+g*(1-exp(-k*t))/k)+p);
 for(let i=0;i<a.length;i++){
   const t=i/rate;
   const n=(seed=Math.imul(seed,1664525)+1013904223>>>0)/2147483648-1;
   mid+=(n-mid)*.59;lo+=(mid-lo)*.148;sub+=(lo-sub)*.037;
   const grit=mid-lo;
   let x;
   if(boom){
     x=chirp(t,61,149,35)*exp(-12*t)*.46+sub*exp(-7*t)*3+lo*exp(-17*t)*1.7;
     if(pop){
       x+=grit*exp(-9*t)*.25;
       for(let j=0;j<7;j++){
         const dt=t-.018-j*.049;
         if(dt>=0)x+=chirp(dt,596+j*72,-318,55)*exp(-dt*59)*.143;
       }
     }
   }else if(air){
     const u=t/length;
     x=lo*sin(PI*u)**2+grit*sin(PI*u)**4*.096;
     if(id==='double')x+=chirp(t,581,-380,9)*sin(u*PI)*.16;
   }else if(win){
     x=chirp(t,104,840,6)*exp(-t*6.5)*.27+sub*exp(-t*10)*.73+lo*exp(-t*18)*.37;
   }else if(gun>=0){
     const f=[192,354,144,325,94,376,233][gun];
     const body=chirp(t,f,[395,389,199,1140,381,310,244][gun],gun===3?16:82)*exp(-t*(gun===3?21:53));
     x=body*.55+lo*exp(-34*t)*.81+grit*exp(-119*t)*.36;
     if(gun===2||gun===4)x+=sub*exp(-35*t)*2.9;
     if(gun===5)x+=sin(1287*tau*t)*exp(-92*t)*.34;
     if(gun===6)x=x*.49+mid*sin(PI*t/length)**2*.17;
   }else if(id==='hit'){
     x=.462*chirp(t,134,251,100)*exp(-64*t)+mid*exp(-t*83)*.97+grit*exp(-t*186)*.46;
   }else{
     const f=id==='block'?1116:id==='pick'?796:548;
     x=.43*chirp(t,f,-(f*.65),40)*exp(-23*t)+grit*.35*exp(-157*t);
   }
   a[i]=tanh(x)*min(1,i/26,(a.length-1-i)/98);
 }
 return a;
}
export function arenaCue(hit,e){
 const id=e.type,pan=max(-.67,min(.67,e.x*.000075));
 if(id==='shot')hit('ba-g'+e.item,[.31,.226,.417,.341,.47,.328,.33][e.item],0,pan);
 else if(id==='hit')hit('ba-hit',min(.428,.164+e.dy*.00068),0,pan);
 else{
   const volume={ko:.45,pop:.526,burst:.453,double:.225,dash:.352,pick:.274,block:.297,throw:.306,skip:.187}[id];
   if(volume)hit('ba-'+id,volume,0,pan);
 }
}
