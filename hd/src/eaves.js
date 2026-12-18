import {taobei} from '../../src/taobei-plan.js';
// Match residences.streetWall rather than rounding to the balcony count on
// the opposite elevation. A missing ground storey at Jianxiong remains open.
export function eaves({frame,put},dorms){
  for(const b of dorms){
    if(!b.court||b.single||b.passage)continue;
    const f=frame(b.x,b.z,b.a),step=(2*b.width-2.12)/14,s=-b.court,side=s<0?Math.PI:0;
    const place=(key,x,y,range,scale)=>put(key,f,x,y,s*b.depth,side,range,scale);
    if(b.name!=='桃园8B'&&b.name!=='桃园8D')for(const k of [-1,1])
      place('runOff',k*(b.width-1.015),0,65);
    for(let i=0;i<14;i++){
      const x=(i-6.5)*step;
      for(let l=1;l<6;l++){
        if(i%3===2)place('mountPair',x,3.22*l,33);
        else if(((i*37+l*29+b.number*13+b.letter.charCodeAt(0))%11)<3){
          const off=((i+l)%2?-1:1)*.137;
          place('ventLight',x+off*step,3.22*l,49,[step*.249,1,1]);
        }
      }
    }
  }
  put('diningFlashing',frame(...taobei),0,0,0,0,99);
  const library=frame(0,0,.063);
  for(let i=2;i<=7;i++)for(const d of [-1,1])put('bronzeGuard',library,d*i*7.28,0,0,0,81);
  for(const x of [-7.344,0,7.344])put('returnGate',library,x,0,0,0,64);
}
