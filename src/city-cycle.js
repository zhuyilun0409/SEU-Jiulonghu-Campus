// A light step-through city bike. Shared origin for people in the street and
// the player, including the rims, pedal spindle and tyre contact patch.
import * as T from 'three';
const tau=2*Math.PI;
export const bikeDims={radius:.344,hub:.544,axle:.318,chainZ:.025,crank:.16,gripY:1.046,gripZ:-.3};
export function cityCycle(emit,fine=true,steer=false){
  const {radius,hub,axle,chainZ,crank,gripY,gripZ}=bikeDims;
  const steel=0x9aabad,rubber=0x222831,leather=0x443637,dark=0x39444b,rim=0xe4e0d1;
  const v=(...p)=>new T.Vector3(...p),up=v(0,1,0);
  let axis='frame';
  function draw(geometry,color){emit({geometry,color,axis})}
  const rod=(c,a,b,r,k=r,n=fine?10:6)=>{
    const p=v(...a),d=v(...b).sub(p);
    draw(new T.CylinderGeometry(k,r,d.length(),n).applyQuaternion(
      new T.Quaternion().setFromUnitVectors(up,d.clone().normalize())).translate(...p.addScaledVector(d,.5).toArray()),c);
  };
  const arc=(c,x,y,z,r,w,m=1,phase=0,n=fine?40:24)=>
    draw(new T.TorusGeometry(r,w,fine?8:5,n,m*tau).rotateZ(phase).rotateY(Math.PI/2).translate(x,y,z),c);
  const box=(c,x,y,z,w,h,d)=>draw(new T.BoxGeometry(w,h,d).translate(x,y,z),c);
  const egg=(c,x,y,z,w,h,d)=>draw(new T.SphereGeometry(1,fine?16:9,fine?9:5).scale(w,h,d).translate(x,y,z),c);
  for(const d of [-1,1]){
    const z=hub*d;
    axis=d<0?'front':'rear';
    arc(rubber,0,radius,z,.317,.027);
    arc(steel,0,radius,z,.287,.013);
    if(fine)for(const s of [-1,1])arc(rim,.021*s,radius,z,.305,.0038);
    const spokes=fine?26:12;
    for(let j=0;j<spokes;j++){
      const a=j*tau/spokes;
      rod(steel,[(j%2===0?.034:-.034),radius,z],[0,radius+.287*Math.sin(a),z+.287*Math.cos(a)],fine?.0024:.003,.002,4);
    }
    rod(dark,[-.084,radius,z],[.084,radius,z],.026);
    box(0xe19037,.012,radius+.206,z,.014,.07,.018);
    axis=d<0&&steer?'fork':'frame';
    for(const s of [-1,1]){
      const x=.063*s;
      rod('enamel',[x,radius,z],[.021*s,d<0?.786:.752,d<0?-.448:.117],.014,.018);
      if(d>0)rod('enamel',[x,radius,z],[x*.5,axle,chainZ],.013);
      rod(steel,[x,radius,z],[x*.54,.578,d*.76],.004);
      if(fine)rod(dark,[x,radius,z],[x*1.48,radius,z],.018,.012,6);
    }
    arc(dark,0,radius,z,.37,.019,d<0?.34:.469,d<0?.523:.353,fine?28:13);
  }
  rod('enamel',[0,axle,chainZ],[0,.864,.136],.026,.021);
  rod('enamel',[0,.332,.047],[0,.766,-.447],.033,.029);
  rod('enamel',[0,.584,.083],[0,.81,-.419],.019,.021);
  rod('enamel',[0,.671,-.472],[0,.875,-.401],.034);
  if(steer)axis='fork';
  rod(steel,[0,.84,-.418],[0,1.043,-.366],.019);
  rod(steel,[-.144,1.044,-.366],[.144,1.044,-.366],.015);
  for(const s of [-1,1]){
    rod(steel,[s*.144,1.044,-.366],[s*.223,gripY,gripZ],.015);
    rod(rubber,[s*.19,gripY,gripZ],[s*.31,gripY,gripZ],.019);
    if(fine){
      rod(steel,[.181*s,1.04,-.319],[.258*s,1.013,-.361],.009);
      const wire=new T.CatmullRomCurve3([[s*.21,1.039,-.332],[s*.181,.969,-.442],[s*.082,.832,-.496],[0,.743,-.448]].map(p=>v(...p)));
      draw(new T.TubeGeometry(wire,9,.003,5),rubber);
    }
  }
  egg(steel,.166,1.075,-.339,.029,.021,.03);
  axis='frame';
  rod(steel,[0,.791,.12],[0,.878,.137],.023);
  egg(leather,0,.877,.139,.091,.044,.108);
  egg(leather,0,.867,.048,.048,.031,.098);
  box(0xce392d,0,.77,.195,.097,.047,.029);
  rod(rubber,[-.085,axle,chainZ],[.085,axle,chainZ],.036);
  arc(dark,.087,axle,chainZ,.09,.013,1,0,18);
  for(const d of [-1,1])rod(dark,[.082,axle+.09*d,chainZ],[.082,radius+.034*d,hub],.007);
  if(fine){
    if(steer)axis='fork';
    rod(dark,[0,.903,-.471],[0,.91,-.532],.036,.048);
    rod(0xfff0ca,[0,.91,-.532],[0,.91,-.537],.042);
    axis='frame';
    for(const s of [-1,1]){
      rod(steel,[s*.053,.347,.524],[s*.074,.736,.673],.008);
      rod(steel,[s*.074,.736,.686],[s*.074,.736,.244],.009);
      rod(steel,[s*.074,.736,.246],[s*.024,.758,.126],.007);
    }
    for(let j=0;j<7;j++)rod(steel,[-.076,.736,.26+j*.069],[.076,.736,.26+j*.069],.007);
  }
  for(const s of [-1,1]){
    axis='crank';
    rod(steel,[.085*s,axle,chainZ],[.094*s,axle+crank*s,chainZ],.014,.011);
    axis=s<0?'leftPedal':'rightPedal';
    box(dark,.131*s,axle+crank*s,chainZ,.097,.026,.079);
    box(0xf9ad4a,.132*s,axle+crank*s,chainZ+.039,.069,.014,.005);
  }
}
