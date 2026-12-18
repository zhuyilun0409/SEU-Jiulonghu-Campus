import {addVehicle,parking} from './vehicle-lots.js';
import {axis,campus} from './taoyuan-plan.js';

const {cos,sin,PI,atan2}=Math;
const local=(x,z,a)=>(u,v)=>({x:x+cos(a)*u+sin(a)*v,z:z-sin(a)*u+cos(a)*v,y:.12});

// Short two-lane circuits on existing campus roads. Distance is in metres.
// The circular ends are tangent to the straights, including at the seam.
function road(start,angle,length,radius,phase,cruise){
  const point=local(start.x,start.z,angle),bend=PI*radius,lap=2*(length+bend);
  function pose(d){
    d=(d+lap)%lap;
    let u,v,theta;
    if(d<length){u=-radius;v=d;theta=0}
    else if(d<length+bend){
      theta=(d-length)/radius;u=-radius*cos(theta);v=length+radius*sin(theta);
    }else if(d<2*length+bend){
      u=radius;v=2*length+bend-d;theta=PI;
    }else{
      theta=PI+(d-2*length-bend)/radius;u=-radius*cos(theta);v=radius*sin(theta);
    }
    const pos=point(u,v);
    return {...pos,angle:angle+theta+PI,bend:theta!==0&&theta!==PI};
  }
  return {pose,lap,cruise,distance:phase,wait:3.5};
}

export function curbside(scene){
  const north=local(381.1,-639,.245),school=local(345.56,75.95,-.047);
  const peach=(u,v)=>{const [x,z]=campus(u,v);return {x,y:.12,z}};
  const axisPoint=local(0,0,.063);
  function park(id,p,a,color,model=0,bike=false){
    addVehicle(scene,bike?'bike':'car',p,a,color,model,1,1,id);
  }
  park('north-car',north(-3.01,7.42),PI+.245,0x3a7294,2);
  park('north-cycle',north(-5.25,5.47),PI+.17,0xe8a12a,0,true);
  park('north-mint',north(-5.27,8.12),PI+.31,0x298777,0,true);
  park('class-car',school(13.72,29.53),PI/2+.063,0x9f4541);
  park('peach-car',peach(-19.35,66.24),PI/2+axis,0xe2e6dc,1);
  park('peach-bike',peach(-5.36,63.24),axis+.21,0x409da9,0,true);
  park('south-car',axisPoint(22.1,714.4),PI/2+.063,0x375d6a);
  function flow(id,route,tint,variant){
    const p=route.pose(route.distance);
    park(id,p,p.angle,tint,variant);parking(scene).at(-1).route=route;
  }
  const x=school(-26,38.6),y=school(34,32.2);
  flow('traffic-north',road(north(1.12,15.3),.257,85,3,13,5.6),0xd2d9d8,0);
  flow('traffic-class',road(x,atan2(y.x-x.x,y.z-x.z),57,2.96,8,4.8),0x38666f,1);
  flow('traffic-peach',road(peach(-23,71.5),PI/2+axis,47,3.05,13,4.35),0xb94a39,0);
  flow('traffic-avenue',road(axisPoint(36,413),.062,266,2.04,62,7.2),0xe9e3d2,2);
}
