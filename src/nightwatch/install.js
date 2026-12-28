import * as T from 'three';
import {library} from '../library.js';
import {group,paint,mesh,pi} from '../range/geometry.js';
import {disposeTree} from '../lawn/props.js';
import {sites} from './sites.js';
import * as art from './objects.js';

function drawPanel(parent,x,y,z,w,h,draw){
 const tex=paint(864,Math.round(864*h/w),draw);
 return mesh(parent,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex}),x,y,z);
}
function lake(c,w,h){
 const grad=c.createLinearGradient(0,0,0,h);
 grad.addColorStop(0,'#123963');grad.addColorStop(.62,'#ffb486');grad.addColorStop(.63,'#30849c');grad.addColorStop(1,'#213054');
 c.fillStyle=grad;c.fillRect(0,0,w,h);c.fillStyle='#fff2ce';c.beginPath();c.arc(w*.671,h*.352,w*.139,0,2*pi);c.fill();
 c.fillStyle='#344657';c.beginPath();c.moveTo(0,h*.63);
 for(let i=0;i<=w;i+=3)c.lineTo(i,h*(.54+.035*Math.sin(i*.015)+.045*Math.cos(.008*i)));
 c.lineTo(w,h*.63);c.fill();c.fillStyle='#ffdead';
 for(let i=0;i<19;i++)c.fillRect(w*.605+Math.cos(i*4.763)*45,h*.65+i*.018*h,70+Math.sin(i*.36)*29,6);
}
function chalk(spiral){
 return (c,w,h)=>{
  c.fillStyle='#dfebe2';c.fillRect(0,0,w,h);
  c.strokeStyle='#769093';c.lineWidth=3;c.beginPath();
  for(let x=64;x<w;x+=48){c.moveTo(x,16);c.lineTo(x,h-32)}
  for(let y=25;y<h;y+=48){c.moveTo(35,y);c.lineTo(w-22,y)}c.stroke();
  c.beginPath();c.lineWidth=13;c.lineJoin='round';c.lineCap='round';c.strokeStyle=spiral?'#c34322':'#225374';
  if(spiral){
    for(let i=0;i<351;i++){const a=i*.041;c.lineTo(w*.5+Math.cos(a)*i*1.05,h*.511+Math.sin(a)*i*.448)}
  }else{
    for(const [x,y] of [[88,243],[167,107],[296,153],[374,230],[545,77],[662,172],[791,81]])c.lineTo(x,y);
  }
  c.stroke();c.lineWidth=9;c.strokeStyle='#273946';c.beginPath();c.moveTo(64,25);c.lineTo(64,h-44);c.lineTo(w-17,h-44);c.stroke();
 };
}
const near=(a,b)=>Math.abs(a-b)<.012;

// One independent still-camera set. Never reparent the playable room or
// share its instance matrices. All mutations below are local to this set.
export function watchSet(){
 let room,level,camera,current,base,variants;
 function station(id){
  if(id===current)return;
  if(room){
    swap(0);disposeTree(base);
  }
  current=id;
  const h=sites[id];
  if(!room||h.level!==level){
    room?.dispose();
    level=h.level;
    room=library(null,[],level?'reading':'library');
    room.update(0,{hour:21.5,weather:0},0);
    for(const light of room.scene.children){
      if(light.isHemisphereLight){
        light.color.set(0xb0cffb);light.groundColor.set(0xa0a3c9);light.intensity=1.29;
      }
      if(light.isDirectionalLight){
        light.castShadow=false;light.color.set(0xbedeff);light.intensity=.57;
      }
    }
    if(!level){
      // Mask the luminous ceilings in the two side aisles for after-hours.
      for(const o of room.group.children){
        if(o.isInstancedMesh&&o.material?.isMeshBasicMaterial&&o.material.color.r>1.5){
          o.material.color.set(0xc9dcef);
        }
      }
    }
    room.scene.fog.density=.009;
  }
  const building=room.group;
  base=group(building);
  camera=new T.PerspectiveCamera(h.fov,1.6,.04,180);
  const position=a=>new T.Vector3(...a).add(building.position);
  camera.position.copy(position(h.eye));camera.lookAt(position(h.at));camera.updateMatrixWorld();
  const light=(x,y,z,p=18,c=0xffc078,d=10)=>{
    const m=new T.PointLight(c,p,d);m.position.set(x,y,z);base.add(m);
  };
  const prep=parent=>(x,y,z,s,r,draw,emission=0)=>art.prop(parent,x,y,z,s,r,draw,emission);
  const still=prep(base);
  const shadow=(...a)=>art.shade(base,...a);
  variants=[];
  function change(normal,odd){
    const a=group(base),b=group(base),ops=[];
    const mod={
      flip(x,y,z){
       const panel=building.children.find(o=>o.isMesh&&!o.isInstancedMesh&&near(o.position.x,x)&&near(o.position.y,y)&&near(o.position.z,z));
       if(!panel)throw new Error('Missing inspection panel');
       const rot=panel.rotation.z;
       ops.push(on=>panel.rotation.z=rot+(on?pi:0));
      },
      remove(predicate){
       const m=new T.Matrix4(),p=new T.Vector3(),off=new T.Matrix4().makeTranslation(0,-165,0);
       for(const o of building.children){
         if(!o.isInstancedMesh)continue;
         for(let j=0;j<o.count;j++){
           o.getMatrixAt(j,m);p.setFromMatrixPosition(m);
           if(!predicate(p.x,p.y,p.z))continue;
           const saved=m.clone();
           ops.push(on=>{o.setMatrixAt(j,on?off:saved);o.instanceMatrix.needsUpdate=true});
         }
       }
       if(!ops.length)throw new Error('Missing inspection object');
      }
    };
    normal?.(prep(a),a);odd(prep(b),mod,b);
    variants.push(on=>{a.visible=!on;b.visible=on;for(const fn of ops)fn(on)});
  }
  function pair(x,y,z,scale,rot,fn,lit=0){
    change(p=>p(x,y,z,scale,rot,b=>fn(b,false),lit),p=>p(x,y,z,scale,rot,b=>fn(b,true),lit));
  }
  switch(id){
    case 0:
      light(-3.21,3.4,.82,30);light(2.16,3.9,-5.51,36);
      change(null,(_,m)=>m.remove((x,y,z)=>(near(y,4.12)&&Math.abs(z+1)<3.9&&Math.abs(x)<3.9)||
        near(y,5.94)&&near(Math.hypot(x,z+1),1.72)));
      pair(-2.88,0,-.31,1.14,.31,art.cart);shadow(-2.88,0,-.31,2.79,1.3);
      pair(2.76,0,-.28,1.16,-.24,art.board);shadow(2.76,0,-.28,2.07,.93);
      change(null,p=>p(0,1.66,-9.204,1.55,0,art.wheel,0x132532));break;
    case 1:
      light(-9,3.33,-1.96,16);light(-4.71,2.94,-1.73,10);
      change(null,p=>p(-10,1.501,-3.029,.829,.22,art.fish));
      change(p=>p(-9.13,1.057,-2.843,.97,.1,art.lamp),p=>p(-9.13,1.72,-2.843,.97,.1,art.lamp));
      shadow(-9.13,1.057,-2.843,.79,.42);
      pair(-6.62,1.057,-2.855,1.04,.13,art.pile);shadow(-6.62,1.057,-2.855,1,.547);
      pair(-5.52,1.057,-2.802,1.063,-.28,(b,odd)=>art.pet(b,!odd));shadow(-5.52,1.057,-2.802,1.02,.523);break;
    case 2:
      light(6.31,2.91,-.29,13);light(10.31,3.2,-.75,17);
      change(null,(_,m,obj)=>drawPanel(obj,5.51,1.462,-2.23,.83,.8,lake));
      change(null,(p,_,root)=>{
        p(7.16,.001,-1.872,1.017,.06,art.shoes);art.shade(root,7.16,.001,-1.872,1.47,.799);
      });
      change(null,(_,m)=>m.flip(8.81,1.462,-2.25));
      change(null,p=>p(10.364,2.579,-2.351,.814,-.33,art.kite));break;
    case 3:
      light(-.46,3.5,3.91,23);light(4.52,3.87,7.03,29);
      still(.94,4.018,11.24,.45,0,b=>b.ball(0xfff6d4,0,0,0,1),0xffce63);
      change(null,p=>p(5.644,4.013,11.14,.499,0,b=>b.ball(0xfff6d4,0,0,0,1),0xffcf69));
      change(null,p=>p(-1.24,.963,3.455,1.105,pi+.24,art.luggage));
      pair(2.69,.001,5.329,1.23,pi+.25,(b,odd)=>art.flowers(b,true,odd));shadow(2.69,0,5.329,1.14,.76);
      change(p=>p(-1.349,2.91,9.53,.591,pi,art.arrow,0x896938), (p,m)=>{
        p(-1.349,2.91,9.53,.591,pi,b=>art.arrow(b,true),0x896938);
        m.flip(0,2.91,9.573);
      });break;
    case 4:
      light(-11.44,2.58,-4.98,15);light(-5.69,2.84,-6.34,13);
      change(null,p=>p(-9.6,1.608,-9.274,1.468,0,b=>art.boat(b),0x857059));
      change(null,(p,m,obj)=>{
        p(-8.5,.254,-5,.62,.31,art.basketball);art.shade(obj,-8.5,0,-5,.914,.717);
      });
      change(null,p=>p(-6.892,.789,-5.163,1,0,b=>{
        b.box(0x234f68,0,0,0,.476,.433,.067,.047);
        for(let j=-1;j<=1;j++)b.box(0xffedb8,0,j*.134,.029,.476,.068,.018,.008);
      }));
      change(null,p=>p(-13.09,1.322,-7.757,.993,.17,art.flowers));break;
    case 5:
      light(-15.63,2.064,1.32,6.6);light(-15.77,2.1,-3.045,7.77);
      change(p=>p(-16.81,.721,3.22,.722,pi*.5,art.pile),p=>p(-16.81,.721,3.22,.916,pi*.5,b=>art.pile(b,true)));
      change(null,(p,m)=>{
        m.remove((x,y,z)=>near(x,-16.12)&&near(y,1.66)&&near(z,1.21));
        p(-16.12,1.746,1.21,.855,pi*.376,b=>art.orbit(b,true),0x1d3641);
      });
      change(null,p=>p(-15.865,1.184,.092,.885,pi*.392,art.pet));
      change(null,p=>p(-19.724,2.074,-5.362,1.277,pi*.5,art.kite,0x341f12));break;
    case 6:
      light(1.31,2.7,4.54,10);light(4.11,2.62,4.06,7);
      pair(.99,.137,4.348,.89,pi,art.luggage);shadow(.99,0,4.348,1.36,.791);
      pair(2.342,.811,5.351,.897,pi+.33,art.cup);shadow(2.342,.811,5.351,.657,.484);
      still(3.839,.809,5.404,1,pi+.39,b=>{
        b.box(0x244d66,0,.049,0,.784,.089,.416,.023);
        b.box(0xffedc0,0,.087,0,.72,.031,.4,.013);b.box(0xc84232,0,.094,0,.018,.03,.47);
      });
      change(null,p=>p(3.899,1.398,5.3,.713,pi+.21,b=>art.boat(b,true)));
      change(null,p=>p(-.19,2.074,5.71,.928,pi,art.fruit));break;
    case 7:
      light(1.752,2.977,-6.215,11.5);light(5.28,2.42,-4.741,8);
      change((_,o)=>drawPanel(o,3.2,1.97,-9.747,4.437,1.849,chalk(false)),(_,m,o)=>drawPanel(o,3.2,1.97,-9.747,4.437,1.849,chalk(true)));
      pair(1.747,.808,-6.449,.926,0,art.globe);shadow(1.747,.808,-6.449,.917,.695);
      pair(3.18,.808,-6.567,.711,.25,art.pencils);shadow(3.18,.808,-6.567,.677,.463);
      change(p=>p(4.573,.808,-6.284,.962,-.5,art.flask),p=>{
        const obj=p(4.573,1.456,-6.284,.962,-.5,art.flask);
        obj.rotation.z=pi;
      });
      shadow(4.573,.808,-6.284,.62,.452);break;
  }
  swap(0);
 }
 function swap(mask){
  for(let i=0;i<variants.length;i++)variants[i](!!(mask&(1<<i)));
 }
 return {
  draw(renderer,id,mask){station(id);swap(mask);renderer.render(room.scene,camera)},
  dispose(){room?.dispose();room=base=variants=camera=current=null}
 };
}
