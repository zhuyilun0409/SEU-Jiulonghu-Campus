import * as T from 'three';
import {pi} from './academy-kit.js';

export const brass=0xb68a47,walnut=0x603624,oak=0xb77c4c,glow=0xffedc1,teal=0x225752;
export function pourOver(k){
  const {box,cylinder,part,pipe}=k;
  for(let j=0;j<5;j++){
    const x=17.04+j*.357;
    cylinder(0xb8885a,x,1.23,-6.5,.256,.381);cylinder(walnut,x,1.445,-6.5,.268,.05,'wood');
    box(0xf2e6be,x,1.254,-6.377,.155,.134,.013);
  }
  for(let j=0;j<3;j++){
    const x=19.35+j*.454;
    cylinder(0x244444,x,1.128,-6.53,.236,.183);cylinder(brass,x,1.229,-6.53,.267,.023,'metal');
    for(let n=0;n<5;n++)cylinder(0xe9e1d0,x,1.26+n*.023,-6.53,.091+.036*n,.024);
  }
  part('globe','metal',0x354243,21.29,1.208,-6.47,.38,.349,.369);
  cylinder(brass,21.29,1.398,-6.47,.224,.039,'metal');
  pipe(0x394245,[21.15,1.16,-6.47],[20.953,1.218,-6.47],.025);pipe(0x394245,[20.953,1.218,-6.47],[20.894,1.39,-6.47],.023);
  part('hoop','metal',walnut,21.492,1.246,-6.47,.128,.137,.871);
  plaque(k,'健雄咖啡','COFFEE   /   TEA',19.54,2.44,-6.366,3.56,.753,teal);
}
const sky=new T.Color(0xaad8ee),evening=new T.Color(0xf1bc91);
export function daylightRoom(span,side=1){
  return {span,light(sun,fill,scene,x,state,day){
    const dusk=Math.max(0,1-Math.abs(state.hour-17.89)/1.37);
    fill.color.set(day>.25?0xfff8ef:0xffebcf);fill.groundColor.set(0xc9bcaf);
    fill.intensity=1.58+day*.35;sun.position.set(x+Math.cos((state.hour-6)*pi/12)*19,8+9*day,side*25);
    sun.intensity=(state.weather?.36:1)*(.14+day*2.1+dusk*1.24);sun.color.set(dusk>.2?0xffbb76:0xffedce);
    scene.fog.density=.006;scene.background.set(0x132746).lerp(sky,day).lerp(evening,dusk*.82);
    scene.fog.color.copy(scene.background);
  }};
}

export function plaque(k,name,en,x,y,z,w,h,colour=teal,a=0){
  k.box(colour,x,y,z,w,h,.074,'wood',false,a);
  k.sign(name,en,x+.041*Math.sin(a),y,z+.041*Math.cos(a),w*.92,h*.86,a,'letter','#fff1c4');
}

export function southWindows(k,width,z,h,level=0){
  const {box,part,rand,solid}=k;
  solid(0,h/2,z,width,h,.15);
  box(0xa5cfdf,0,h/2,z,width,h,.046,'glass');
  for(let i=-width/2;i<=width/2;i+=1.5)box(0x334044,i,h/2,z,.075,h,.132,'metal');
  for(const y of [.2,h*.73,h-.14])box(0x354043,0,y,z,width,.106,.15,'metal');
  box(0x7b9359,0,-.23-level,z+15,120,.31,32,'outside');
  const back=z+22;
  box(0xd1b792,0,8.2-level,back,113,16.4,6,'outside');
  for(let i=0;i<5;i++){
    const y=1.67+3.21*i-level;
    box(0x4b6971,0,y,back-3.04,110,1.7,.11,'outside');
    box(0xe4d9c6,0,y-.91,back-3.29,110,.137,.65,'outside');
    for(let j=-18;j<=18;j++)box(0xd8ccb9,3*j,y,back-3.15,.414,1.94,.25,'outside');
  }
  for(let j=-9;j<=9;j++){
    const x=j*4.7+rand(),v=z+7+rand()*6,H=3.2+rand()*2.6;
    box(0x5e5544,x,H/2-level,v,.204,H,.204,'outside');
    for(let n=0;n<22;n++){
      const a=n*2.4,r=rand()*2.08;
      part('leaf','outside',[0x51835b,0x83974b,0x406b48,0x769447][n%4],x+Math.cos(a)*r,H+rand()*2.4-level-r*.2,v+Math.sin(a)*r,2.29,1.92,2.1,a,false);
    }
  }
}
