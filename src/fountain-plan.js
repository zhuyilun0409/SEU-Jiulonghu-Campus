// x,z in the local frame of the water disc. A jet flies for sqrt(8h/g)
// seconds. Water emitted together retains the same launch speed to impact.
export const outerCount=24,innerCount=12;
export function sprays(){
 const rows=[];
 function ring(n,start,end,h,r,offset=0,kind=0){
   for(let i=0;i<n;i++){
    const a=(i+offset)*Math.PI*2/n;
    rows.push({x:Math.cos(a)*start,z:Math.sin(a)*start,dx:Math.cos(a)*(end-start),
      dz:Math.sin(a)*(end-start),r,h,phase:i*2.39996+offset,kind});
   }
 }
 ring(outerCount,7.72,4.79,1.02,.0118);
 ring(innerCount,1.73,3.69,.54,.0108,.25);
 ring(9,.285,1.51,1.79,.015,0,1);
 ring(5,.085,.62,2.95,.021,.25,2);
 ring(1,0,.26,3.65,.043,.5,2);
 return rows;
}
