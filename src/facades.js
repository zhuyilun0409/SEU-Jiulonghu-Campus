import {staticRegion} from './static-region.js';
import {lightMode} from './web-bridge.js';
import * as T from 'three';
import {architecture} from './architecture.js';

// Derive mullions from the vertical glass triangles. No separate model transform
// or second set of campus coordinates is needed.
export function facades(scene,glass,light,wallMaterial,shine){
  const buildings=architecture(scene,light,glass,wallMaterial,shine);
  const trim=new T.MeshStandardMaterial({roughness:.43,metalness:.29});
  const bar=new T.BoxGeometry(),items=[],batches=[];
  const up=new T.Vector3(0,1,0),o=new T.Object3D();
  function beam(from,to,w,d,color){
    o.position.lerpVectors(from,to,.5);
    o.scale.set(w,from.distanceTo(to),d);
    o.quaternion.setFromUnitVectors(up,new T.Vector3().subVectors(to,from).normalize());
    o.updateMatrix();
    items.push([o.matrix.clone(),color]);
  }
  function windows(geo,name,category,uv,block){
    const pos=geo.attributes.position,surface=geo.attributes.surface.array,index=geo.index.array;
    const strips=[];
    const lobby=name.includes('正门金匾'),library=name==='李文正图书馆'||lobby,pool=name==='游泳馆';
    const dorm=category===5;
    const a=new T.Vector3(),b=a.clone(),c=a.clone();
    for(let i=0;i<index.length;i+=3){
      if(surface[index[i]]!==4)continue;
      a.fromBufferAttribute(pos,index[i]);b.fromBufferAttribute(pos,index[i+1]);c.fromBufferAttribute(pos,index[i+2]);
      // Use only the lower triangle, with two bottom corners and one top corner.
      const w=a.distanceTo(b),h=c.y-a.y;
      if(Math.abs(b.y-a.y)>.015||h<1.42||h>22||w<2.7||w>190)continue;
      if(Math.hypot(c.x-b.x,c.z-b.z)>.034)continue;
      if(index[i+3]!==index[i]||index[i+4]!==index[i+2])continue;
      const d=new T.Vector3().fromBufferAttribute(pos,index[i+5]);
      if(Math.hypot(d.x-a.x,d.z-a.z,d.y-c.y)>.034)continue;
      const axis=b.clone().sub(a).normalize(),normal=axis.clone().cross(up);
      const street=block?.court&&normal.z*block.court<-.75&&w>35;
      strips.push({axis,normal,origin:a.clone(),w,h,street});
      const columns=street?28:Math.round(w/(lobby?1.35:library?1.14:pool?1.45:dorm?1.28:1.52));
      const row=1+Math.round(a.y*2),start=1+Math.abs(Math.round(a.x*.65+a.z*.62));
      // Share the measured pane divisions between the physical frame and shader.
      if(!uv.getY(index[i])){
        const flag=h>4?1024:0;
        uv.setXY(index[i],start,row+flag);uv.setXY(index[i+1],start+columns,row+flag);
        uv.setXY(index[i+2],start+columns,row+1+flag);uv.setXY(index[i+5],start,row+1+flag);
      }
      if(lightMode||library||street||h>13)continue;
      const rotation=new T.Quaternion().setFromAxisAngle(up,Math.atan2(-axis.z,axis.x));
      function section(u,y,z,length,height,depth,tint){
        o.position.copy(a).addScaledVector(axis,u).addScaledVector(up,y).addScaledVector(normal,z);
        o.quaternion.copy(rotation);o.scale.set(length,height,depth);o.updateMatrix();
        items.push([o.matrix.clone(),tint]);
      }
      const frame=dorm?0x526066:pool?0x637b8a:0x354956;
      for(let j=0;j<=columns;j++){
        const primary=j%3===0;
        section(j*w/columns,h*.5,.037,primary?.092:.057,h,primary?.15:.10,frame);
      }
      for(const f of (h>5?[.32,.66]:[dorm?.71:.76]))section(w*.5,h*f,.038,w,.069,.11,frame);
      section(w*.5,h-.035,.044,w,.074,.151,frame);
      section(w*.5,.015,.074,w,.115,.26,dorm?0xa19e95:0x899096);
      section(w*.5,.069,.119,w,.027,.204,0xd5d6cd);
      if(!pool&&h<4){
        section(w*.5,h+.039,.109,w,.089,.278,0xc6c3b9);
        section(w*.5,h-.015,.183,w,.028,.095,0x575751);
      }
    }
    glass.register(geo.boundingSphere,strips);
    return strips;
  }
  function entrance(){
    // Local to the original library canopy, whose bronze lettering projects
    // from the front of the panel at z=51.77 m.
    const angle=.063,cs=Math.cos(angle),sn=Math.sin(angle);
    function piece(u,y,z,w,h,d,tint){
      o.position.set(u*cs+z*sn,y,z*cs-u*sn);
      o.rotation.set(0,angle,0);o.scale.set(w,h,d);o.updateMatrix();
      items.push([o.matrix.clone(),tint]);
    }
    const bronze=0xbd9152,charcoal=0x302b25,brass=0xe9c78c;
    for(const sign of [-1,1]){
      piece(3.77*sign,11.96,51.775,.09,2.29,.10,bronze);
      piece(3.66*sign,11.96,51.79,.018,2.02,.04,brass);
      piece(0,11.96+1.108*sign,51.775,7.56,.082,.10,bronze);
      piece(0,11.96+1.01*sign,51.79,7.34,.018,.04,brass);
    }
    for(const x of [-7.25,0,7.25]){
      piece(x,6.393,47.98,2.78,.05,.45,0x80847f);
      piece(x,6.49,47.93,2.69,.135,.105,0x576166);
      piece(x,9.36,47.934,2.84,.121,.22,charcoal);
      for(const sign of [-1,1]){
        piece(x+sign*1.35,7.87,47.94,.069,2.91,.125,0x4d545b);
        piece(x+sign*.027,7.87,47.93,.038,2.91,.09,0x343f42);
        for(const y of [7.44,8.42])piece(x+sign*.16,y,47.992,.073,.068,.19,bronze);
      }
    }
    for(const y of [13.13,14.09])piece(0,y,56.057,26.95,.055,.098,0xafa28d);
    // Slatted soffit, leaving the existing lamp rows clear.
    for(let i=0;i<46;i++)piece(0,13.064,48.65+i*.157,26.94,.053,.061,0xae9168);
  }
  function pool(geo){
    const pos=geo.attributes.position,rows=new Map();
    // Use only the top of each roof course. The pool is rotated with the campus axis.
    for(let i=0;i<pos.count;i++){
      if(geo.attributes.surface.getX(i)!==12)continue;
      const p=new T.Vector3().fromBufferAttribute(pos,i);
      const u=Math.round((.998*p.x-.063*p.z-745.92)/1.2);
      const v=Math.round((.063*p.x+.998*p.z-18.76)/1.5);
      if(u%2)continue;
      if(!rows.has(u))rows.set(u,new Map());
      const row=rows.get(u);
      if(!row.has(v)||row.get(v).y<p.y)row.set(v,p);
    }
    for(const row of rows.values()){
      for(const [i,p] of row){
        const q=row.get(i+1);
        if(!q||q.distanceTo(p)>2)continue;
        beam(p.clone().addScaledVector(up,.043),q.clone().addScaledVector(up,.043),.068,.075,0x8e4334);
      }
    }
  }
  function arena(){
    // Trace the metal wings from the skirt to the roof lip, in polar coordinates.
    const profile=[[47,12.15],[51.5,26.8],[51.9,28.5],[51.2,30.1],[49.4,31.7],[42,34.8],[35,36.3]];
    const point=(a,[r,h])=>new T.Vector3(708+Math.cos(a)*(r+.045),h+.052,89+Math.sin(a)*(r+.045));
    for(let i=0;i<168;i++){
      const a=i*Math.PI/84-.063;
      for(let j=1;j<profile.length;j++){
        beam(point(a,profile[j-1]),point(a,profile[j]),.109,.108,i%6?0x8699aa:0xe5edf1);
      }
      for(const j of [0,2,6])beam(point(a,profile[j]),point(a+Math.PI/84,profile[j]),.175,.165,0xbac5cf);
    }
  }
  function add(name,category,geo,block){
    const uv=new T.BufferAttribute(new Uint16Array(geo.attributes.position.count*2),2);
    geo.setAttribute('uv',uv);
    const lobby=name.includes('正门金匾');
    const landmark=category===3||lobby;
    if(!landmark&&category!==4&&category!==5&&category!==6&&category!==8)return;
    if(name.includes('社科'))return;
    const strips=windows(geo,name,category,uv,block);
    if(!lobby)buildings.add(name,category,geo,strips.filter(r=>!r.street));
    if(lobby)entrance();
    if(name==='游泳馆')pool(geo);
    if(name==='九龙湖体育馆')arena();
    if(!items.length)return;
    const m=new T.InstancedMesh(bar,trim,items.length);
    const color=new T.Color();
    items.forEach(([matrix,tint],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,color.set(tint))});
    m.name='外饰 · '+name;m.receiveShadow=true;
    m.computeBoundingSphere();scene.add(m);
    staticRegion(scene,m);batches.push({m,landmark});
    items.length=0;
  }
  function update(pos,quality,scale=1){
    buildings.update(pos,quality);
    for(const {m,landmark} of batches){
      const d=m.boundingSphere.distanceToPoint(pos);
      m.visible=d<[50,108,174][quality]*(landmark?1.95:scale);
      m.castShadow=d<72;
    }
  }
  return {add,update,finish:buildings.finish,fronts:buildings.fronts};
}
