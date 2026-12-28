import {staticRegion} from './static-region.js';
import {compact,lightMode} from './web-bridge.js';
import {entranceDetails} from './entrance-details.js';
import {plaque} from './lettering.js';
import * as T from 'three';

const up=new T.Vector3(0,1,0);
const brass=0xd8b175,black=0x253339,aluminium=0xc1c6c4,ivory=0xe2dcd0;
const names={
  '纪忠楼':'JIZHONG HALL','游泳馆':'NATATORIUM','九龙湖体育馆':'JIULONGHU GYMNASIUM',
  '焦廷标馆':'JIAO TINGBIAO HALL','梅园食堂':'MEIYUAN DINING HALL',
  '桃园食堂':'TAOYUAN DINING HALL','橘园食堂':'JUYUAN DINING HALL',
  '桃园北食堂':'TAOYUAN NORTH DINING HALL','大学生活动中心':'STUDENT CENTER'
};
const finishes={桃:[0x904635,0xa97c60],梅:[0x433f61,0x9c8053],橘:[0xa05221,0xbd8554],兰:[0x29636b,0x6e999c]};
const hex=value=>'#'+value.toString(16).padStart(6,'0');

function signAtlas(scene){
  const c=document.createElement('canvas');c.width=compact?2048:4096;c.height=compact?1280:2560;
  const g=c.getContext('2d'),labels=new Map(),xyz=[],uv=[],indices=[];
  if(compact)g.scale(.5,.5);
  // The bottom right 4 × 4 cells hold the entrance at 2048 × 512 (half
  // resolution on phones). Other signs keep their density and draw call.
  let ordinary=0;
  function label(name,sub,color,ratio){
    if(labels.has(name))return labels.get(name);
    let x=2048,y=2048,scale=4;
    if(name!=='纪忠楼'){
      const i=ordinary++;
      if(i>=144)throw Error('楼牌图集已满');
      // Only the left four columns are free in the final four rows.
      const cell=i<128?i:i+4*Math.floor((i-128)/4);
      x=cell%8*512;y=Math.floor(cell/8)*128;scale=1;
    }
    const rect={x,y,scale};
    labels.set(name,rect);
    g.save();g.translate(x,y);g.scale(scale,scale);plaque(g,name,sub,hex(color),ratio);
    g.restore();return rect;
  }
  function add(name,sub,color,center,axis,w,h){
    const {x,y,scale}=label(name,sub,color,w/h),offset=xyz.length/3;
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
      const p=center.clone().addScaledVector(axis,w*(u-.5));p.y+=h*(v-.5);
      xyz.push(...p.toArray());
      uv.push((x+scale*(2+508*u))/4096,1-(y+scale*(126-124*v))/2560);
    }
    indices.push(offset,offset+1,offset+2,offset,offset+2,offset+3);
  }
  function finish(){
    const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(indices);
    geo.computeVertexNormals();
    const mat=new T.MeshStandardMaterial({map:tex,emissiveMap:tex,emissive:0xffecd3,roughness:.54});
    mat.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <clipping_planes_fragment>',
        '#include <clipping_planes_fragment>\nif(dot(vViewPosition,vViewPosition)>12600.)discard;');
    };
    const mesh=new T.Mesh(geo,mat);mesh.name='校园 · 楼名铭牌';mesh.userData.labels=[...labels.keys()];scene.add(mesh);
    return mat;
  }
  return {add,finish};
}

// Axes come from the exported outer edge: +X follows the building, +Z points out.
function basis(a,b){
  const axis=b.clone().sub(a);axis.y=0;const width=axis.length();axis.normalize();
  const normal=axis.clone().cross(up),mid=a.clone().lerp(b,.5);mid.y=0;
  const rot=new T.Quaternion().setFromAxisAngle(up,Math.atan2(-axis.z,axis.x));
  const point=(x,y,z)=>mid.clone().addScaledVector(axis,x).addScaledVector(normal,z).setY(y);
  return {point,axis,normal,rot,width,center:mid};
}

export function architecture(scene,light,glass,wallMaterial,shine){
  const signage=signAtlas(scene),box=new T.BoxGeometry(),o=new T.Object3D(),tint=new T.Color();
  const mat=new T.MeshStandardMaterial({roughness:.57,metalness:.19});
  const lamps=new T.MeshStandardMaterial({color:0xfff1c6,emissive:0xffc473});
  const fronts=[],zones=[],bulbs=[],doorPoints=[],doorUvs=[],doorIndices=[];
  const shadowTint=0x354247;
  const start=new T.Vector3(),stop=new T.Vector3(),top=new T.Vector3();
  let primary=[],near=[],signMaterial;
  function put(list,p,rot,w,h,d,color){
    o.position.copy(p);o.quaternion.copy(rot);o.scale.set(w,h,d);o.updateMatrix();
    list.push([o.matrix.clone(),color]);
  }
  function beam(list,a,b,thickness,color){
    const dir=b.clone().sub(a),len=dir.length();
    if(len<.01)return;
    put(list,a.clone().lerp(b,.5),new T.Quaternion().setFromUnitVectors(up,dir.normalize()),thickness,len,thickness,color);
  }
  function batch(name,list,material,range){
    if(!list.length)return;
    const m=new T.InstancedMesh(box,material,list.length);
    list.forEach(([matrix,rgb],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,tint.set(rgb))});
    m.name=name;m.receiveShadow=material!==lamps;m.computeBoundingSphere();scene.add(m);
    staticRegion(scene,m);zones.push({m,range});
  }
  const section=(basis,list)=>(x,y,z,w,h,d,color)=>put(list,basis.point(x,y,z),basis.rot,w,h,d,color);
  function doorway(frame,base,h,z,w){
    const {point,axis,normal}=frame,offset=doorPoints.length/3;
    const origin=point(-w/2,base,z);
    const cover=new T.Sphere(point(0,base+h*.5,z),Math.hypot(w,h)*.5);
    glass.register(cover,[{origin,axis,normal,w,h}]);
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
      doorPoints.push(...point((u-.5)*w,base+h*v,z).toArray());doorUvs.push(1+4*u,1025+v);
    }
    doorIndices.push(offset,offset+1,offset+2,offset,offset+2,offset+3);
    const s=section(frame,primary),detail=section(frame,near);
    for(let i=-2;i<=2;i++)s(i*w/4,base+h/2,z+.055,.076,h,.112,black);
    for(const y of [.105,h*.77,h])s(0,base+y,z+.064,w,.112,.132,black);
    for(const i of [-1.5,-.5,.5,1.5]){
      detail(i*w/4,base+1.27,z+.083,w/4-.083,.058,.012,aluminium);
      const x=i*w/4+(Math.abs(i)>1?1:-1)*Math.sign(i)*(-w/8+.135);
      detail(x,base+1.18,z+.145,.04,.84,.042,brass);
      for(const y of [.83,1.53])detail(x,base+y,z+.086,.04,.042,.114,brass);
    }
  }
  function entrance(name,cat,frame,y,h,feature=false){
    const {axis,point,width}=frame,s=section(frame,primary),d=section(frame,near),lit=section(frame,bulbs);
    const text=name.split(' ·')[0];
    const dorm=cat===5;
    const [paint,edge]=finishes[text[0]]||[cat===3?0x263e4b:0x19453f,0x977b52];
    const peach=dorm&&/^桃园[1-8][A-D]$/.test(name)&&!/^桃园8[BD]$/.test(name);
    const size=peach?.765:feature?1.01:dorm?.67:.76;
    const length=size*Math.min(6.4,Math.max(3.8,text.length*.69));
    const center=y+h*.5;
    s(0,center,.065,width+.09,h+.075,.195,edge);
    s(0,y-.074,.108,width+.14,.078,.27,black);
    s(0,y+h+.072,.036,width+.28,.081,.322,ivory);
    // The projecting canopy here hides the wall from a pedestrian's eye level.
    const offset=peach?.368:feature?2.33:0,mid=peach?3.454:feature?4.95:center;
    if(feature)for(const side of [-1,1]){
      s(side*length*.382,4.56,2.34,.085,.36,.18,edge);
      s(side*length*.382,4.74,1.29,.085,.09,2.28,edge);
    }
    s(0,mid,offset+.185,length+.094,size+.084,.14,brass);
    signage.add(text,names[text]||(dorm?'STUDENT RESIDENCE':cat===4?'SOUTHEAST UNIVERSITY':''),paint,point(0,mid,offset+.262),axis,length,size);
    const apron=point(0,0,.95);shine(apron.x,apron.z,8);
    for(const side of [-1,1]){
      const end=side*(width/2-.23);
      s(end,y-.205,-.91,.126,.26,1.97,shadowTint);
      for(let j=0;j<3;j++)d(end-side*j*.183,center,.181,.056,h,.052,brass);
    }
    const count=Math.max(4,Math.round(width/1.8));
    for(let i=0;i<count;i++)lit(width*((i+.5)/count-.5),y-.068,-.44,.59,.045,.117,0xffffff);
    for(let i=0;i<12;i++)d(0,y-.033,-.19-.154*i,width-.54,.052,.067,0x896144);
    if(!feature&&!peach){
      const front=dorm?-1.35:-2.02;
      doorway(frame,.20,y-.23,front,5.54);
      if(/^教学楼[1-8]$/.test(name))entranceDetails(d,lit,front,y);
      s(0,.168,front+.051,5.79,.16,.32,shadowTint);
      for(const side of [-1,1])s(side*2.79,y*.5,front-.49,.112,y,1.14,aluminium);
    }
  }
  function publicFront(name,frame,y,h){
    const s=section(frame,primary),d=section(frame,near),lit=section(frame,bulbs);
    const pool=name==='游泳馆',theatre=name.includes('剧场');
    const accent=pool?0x206479:theatre?0x75332b:finishes[name[0]][0];
    const gold=pool?aluminium:brass;
    const len=Math.min(frame.width,25);
    const z=pool?2.58:.13;
    if(name.endsWith('食堂')){
      // Leave the original freestanding title clear of the fascia. Install
      // bilingual identification on the return at eye level instead.
      const card=name==='梅园食堂'?4.82:name==='橘园食堂'?11.83:12.13;
      const deep=name==='橘园食堂'?-3.88:name==='梅园食堂'?-2.36:-3.27;
      s(card,1.94,deep,2.43,.604,.168,gold);
      signage.add(name,names[name],accent,frame.point(card,1.94,deep+.088),frame.axis,2.38,.553);
      for(let j=-5;j<=5;j++){
        const x=j*(name==='橘园食堂'?3.83:1.71);
        lit(x,y-.071,-.42,1.07,.073,.194,0xfff1d7);
        const p=frame.point(x,0,.47);shine(p.x,p.z,3.47);
      }
      return;
    }
    if(pool){
      s(0,y+.12,1.25,len,.25,2.76,0x516574);
      for(let j=-5;j<=5;j++)beam(primary,frame.point(j*2.26,y+.25,2.44),frame.point(j*2.26,y+1.8,.14),.046,aluminium);
      doorway(frame,.17,y-.16,.36,5.64);
    }
    const text=name.split(' ·')[0];
    const signHeight=pool?1.04:Math.min(1.08,h+.16),length=signHeight*4.4;
    s(0,y+h*.5,z,len,h,.18,accent);
    s(0,y+h*.5,z+.14,length+.115,signHeight+.077,.141,gold);
    signage.add(text,names[text],accent,frame.point(0,y+h*.5,z+.218),frame.axis,length,signHeight);
    for(const side of [-1,1]){
      s(0,y+h*.5+side*h*.5,z+.066,len,.068,.13,gold);
      for(let x=length*.5+.28;x<len*.5-.1;x+=.27)d(side*x,y+h*.5,z+.118,.043,h-.045,.098,gold);
    }
    for(let i=-4;i<=4;i++){
      const x=i*len*.11;
      lit(x,y-.062,z-.32,1.33,.055,.11,0xffffff);
      const p=frame.point(x,0,z+.7);shine(p.x,p.z,4.3);
    }
    if(!pool&&!theatre){
      for(const side of [-1,1]){
        const x=side*(len*.5-.58);
        s(x,1.88,z-.49,.44,3.68,.44,accent);
        for(let j=-2;j<=2;j++)d(x+.08*j,1.88,z-.22,.028,3.58,.083,gold);
        lit(x,2.86,z-.16,.42,.078,.081,0xffc78e);
      }
    }
  }
  function balcony(row,dorm){
    const {origin,w,h,axis}=row;
    if(w<14||h>3||origin.y<3.2||Math.abs(axis.x)<.64)return;
    const frame=basis(origin,origin.clone().addScaledVector(axis,w));
    const s=section(frame,primary),d=section(frame,near);
    const y=origin.y,metal=0x405760;
    if(dorm&&h<2){
      // The existing slab projects 0.86m beyond these windows.
      const n=Math.round(w/3.68),step=w/n;
      s(0,y+1.16,.79,w,.066,.083,metal);
      s(0,y+.36,.79,w,.054,.071,metal);
      d(0,y+.91,.79,w,.034,.044,aluminium);
      for(let j=0;j<=n;j++){
        const x=-w*.5+j*step;
        s(x,y+.708,.79,.06,.935,.067,metal);
        if(j===n)break;
        d(x+step/2,y+.708,.79,.041,.926,.051,metal);
        for(let b=1;b<8;b++)if(b!==4)d(x+step*b/8,y+.64,.79,.024,.55,.024,metal);
        const key=Math.abs(Math.sin(origin.x+4.72*j+y*12.93)*803.67)%1;
        if(key<.15){
          const cx=x+step*.54;
          d(cx,y+.42,.59,.93,.32,.34,key<.07?0x99543c:0xaca392);
          for(let k=-2;k<=2;k++)d(cx+k*.168,y+.63,.6,.17,.16+.108*Math.sin(origin.x+k),.24,k%2?0x677e33:0x365d38);
        }else if(key<.34){
          const cx=x+step*.5;
          d(cx,y+.56,.49,1.04,.6,.37,0xbfbfba);
          d(cx-.096,y+.56,.692,.721,.441,.03,0x434e54);
          for(let k=-2;k<=2;k++)d(cx-.096,y+.56+k*.083,.712,.716,.022,.02,0x8c9a9a);
        }
      }
    }else if(!dorm&&h>2&&h<2.6){
      s(0,y+h+.04,.185,w,.091,.43,aluminium);
      d(0,y+h-.101,.328,w,.055,.143,shadowTint);
      const bays=Math.ceil(w/4.5);
      for(let j=0;j<=bays;j++)d(w*(j/bays-.5),y+h-.09,.163,.052,.195,.315,shadowTint);
    }
  }
  function ridgeDetail(frame,y,seed){
    const s=section(frame,primary),d=section(frame,near);
    const span=frame.width,n=Math.floor(span/14);
    if(n<2)return;
    // A low vent sits across both slopes. Its legs reach below the ridge cap.
    for(let j=0;j<n;j++){
      const x=(j+.5)*span/n-span/2;
      const length=1.26+.56*Math.cos(seed+j*2.74);
      s(x,y+.14,0,length,.95,.97,0x7c898d);
      s(x,y+.37,.50,length-.19,.38,.047,0x293442);
      s(x,y+.645,0,length+.17,.104,1.12,0xc1c5bf);
      for(let k=0;k<4;k++)d(x,y+.24+k*.086,.54,length-.19,.03,.064,0x859298);
    }
  }
  function roofEdges(geo){
    const pos=geo.attributes.position,kind=geo.attributes.surface.array,index=geo.index.array;
    const seen=new Set();
    for(let i=0;i<index.length;i+=3){
      if(kind[index[i]]!==17)continue;
      for(let j=0;j<3;j++){
        const a=index[i+j],b=index[i+(j+1)%3],c=index[i+(j+2)%3];
        const key=Math.min(a,b)*pos.count+Math.max(a,b);
        if(seen.has(key))continue;
        seen.add(key);
        start.fromBufferAttribute(pos,a);stop.fromBufferAttribute(pos,b);top.fromBufferAttribute(pos,c);
        const span=start.distanceTo(stop),rise=Math.abs(stop.y-start.y);
        if(span<3||rise>.08&&rise/span<.14)continue;
        const ridge=Math.min(start.y,stop.y)>top.y+.1;
        if(rise<.08&&Math.abs(top.y-start.y)<.1)continue;
        if(ridge&&rise<.08&&span>27&&stop.x<start.x)ridgeDetail(basis(stop,start),start.y,start.x);
        start.y+=.064;stop.y+=.064;
        beam(primary,start,stop,ridge?.246:.156,ridge?0x57666e:0x42535e);
        if(rise<.08&&!ridge){
          start.y-=.196;stop.y-=.196;
          beam(primary,start,stop,.22,0xa0abb1);
        }
      }
    }
  }
  function arenaLights(){
    const step=Math.PI/84;
    const circle=(a,r,y)=>new T.Vector3(708+r*Math.cos(a),y,89+r*Math.sin(a));
    for(let i=0;i<168;i++){
      const a=i*step-.063;
      beam(bulbs,circle(a,51.99,28.5),circle(a+step,51.99,28.5),.071,0x98d6fa);
      if(i%6===0){
        for(let j=0;j<3;j++){
          const y=12.3+j*1.8;
          beam(bulbs,circle(a,47.24+j*.553,y),circle(a,47.64+j*.553,y+1.3),.089,0x91cce4);
        }
      }
    }
  }
  function finish(){
    signMaterial=signage.finish();
    batch('校园 · 门廊灯带',bulbs,lamps,360);
    const geo=new T.BufferGeometry(),count=doorPoints.length/3;
    geo.setAttribute('position',new T.Float32BufferAttribute(doorPoints,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(doorUvs,2));
    geo.setAttribute('surface',new T.BufferAttribute(new Uint8Array(count).fill(4),1));
    geo.setAttribute('skylight',new T.BufferAttribute(new Uint8Array(count).fill(154),1,true));
    const colors=new Float32Array(count*3);
    for(let i=0;i<count;i++)colors.set([.049,.114,.154],i*3);
    geo.setAttribute('color',new T.BufferAttribute(colors,3));geo.setIndex(doorIndices);geo.computeVertexNormals();
    const doors=new T.Mesh(geo,wallMaterial);doors.receiveShadow=true;doors.name='校园 · 玻璃门组';scene.add(doors);
  }
  function update(pos,quality){
    const dusk=1-light.day.value;
    signMaterial.emissiveIntensity=.185+dusk*.64;lamps.emissiveIntensity=.21+3.8*dusk;
    const factor=[.35,.68,1][quality];
    for(const {m,range} of zones){
      const dist=m.boundingSphere.distanceToPoint(pos);
      m.visible=dist<range*factor;
      m.castShadow=m.visible&&dist<55&&m.material!==lamps;
    }
  }
  function add(name,category,geo,rows){
    const pos=geo.attributes.position,index=geo.index.array;
    if(name==='九龙湖体育馆')arenaLights();
    if(!lightMode){
      if(category>=3&&category<=6)roofEdges(geo);
      for(const row of rows)if(category===5||category===4||name==='纪忠楼')balcony(row,category===5);
    }
    const anEntry=[];
    const special={'游泳馆':[114,0,3.81,.77],'焦廷标馆 · 剧场':[40,4.69,4.69,1.09],
      '梅园食堂':[21,3.65,3.65,1.32],'橘园食堂':[79,4.24,4.24,.89],
      '桃园食堂':[37.2,4.05,4.05,.71]}[name];
    let canopy=null;
    for(let i=0;i<index.length;i+=3){
      start.fromBufferAttribute(pos,index[i]);stop.fromBufferAttribute(pos,index[i+1]);top.fromBufferAttribute(pos,index[i+2]);
      const h=top.y-start.y,w=start.distanceTo(stop);
      if(Math.abs(start.y-stop.y)>.018||stop.x-start.x<w*.67||Math.hypot(top.x-stop.x,top.z-stop.z)>.035)continue;
      if(special&&Math.abs(w-special[0])<.04&&Math.abs(start.y-special[1])<.025)canopy=basis(start,stop);
      if(Math.abs(w-8)<.035&&Math.abs(h-.38)<.025&&start.y>3&&start.y<4)anEntry.push([basis(start,stop),start.y,h]);
      if(name==='纪忠楼'&&Math.abs(w-16)<.02&&Math.abs(h-.53)<.02&&start.y>4.5)anEntry.unshift([basis(start,stop),start.y,h,true]);
    }
    if(canopy){
      if(name==='游泳馆')canopy.width=22.8;
      publicFront(name,canopy,special[2],special[3]);
    }
    if(anEntry.length&&!/配套用房|食堂|剧场|门房/.test(name)){
      if(name!=='纪忠楼')anEntry.sort(([a],[b])=>b.point(0,0,0).z-a.point(0,0,0).z);
      entrance(name,category,...anEntry[0]);
    }
    // Retain the actual facade axes, including the secondary wings of
    // a compound. Only the frontmost public entry gets an address sign.
    if(canopy)fronts.push({name,category,frame:canopy,base:special[2],kind:'public'});
    else if(anEntry.length&&!/配套用房|食堂|剧场|门房/.test(name)){
      for(const [i,[frame,base]] of anEntry.entries()){
        if(i&&anEntry.slice(0,i).some(([f])=>f.point(0,0,0).distanceTo(frame.point(0,0,0))<13))continue;
        if(i&&category===3)continue;
        fronts.push({name,category,frame,base,kind:category===5||name.includes('宿舍')?'dorm':'campus'});
      }
    }
    if(!lightMode&&(category===5||category===4||category===6||category===8)){
      const dorm=category===5||name.includes('宿舍');
      const color=(finishes[name[0]]||[category===6?0x765849:0x436368])[0];
      let index=0;
      for(const {origin,w,h,axis} of rows){
        if(h>5||w<4||origin.y>51)continue;
        const face=basis(origin,origin.clone().addScaledVector(axis,w));
        const y=origin.y+h;
        const edge=section(face,primary),detail=section(face,near);
        if(dorm&&w>14&&h<2.1){
          // Narrow folding privacy screens cantilevered within each balcony.
          const n=Math.round(w/3.68);
          for(let j=0;j<n;j++){
            const key=Math.abs(Math.sin((j+1)*13.51+origin.y*1.31+origin.z*.04));
            if(origin.y<3.1||key<.68)continue;
            const x=(j+.5)*w/n-w/2;
            const screen=x+(key>.86?-.81:.81);
            const tint=key>.92?color:0xc5af92;
            edge(screen,y-.31,.645,.76,1.07,.045,tint);
            for(let i=-3;i<=3;i++)detail(screen+i*.114,y-.31,.69,.029,1.07,.067,0xede4ce);
            detail(screen,y+.24,.66,.89,.081,.14,0x2e4345);
          }
          edge(0,origin.y-.061,.861,w,.042,.094,0x8c8072);
        }else if(!/^教学楼[1-8]$/.test(name)){
          const bays=Math.max(1,Math.round(w/4.2));
          edge(0,y+.094,.221,w+.11,.108,.54,0xdddacf);
          detail(0,y+.047,.489,w+.11,.057,.047,color);
          for(let j=0;j<bays;j++){
            if((j+index)%3!==0)continue;
            const x=(j+.12)*w/bays-w/2;
            if(origin.y<2&&Math.abs(x)<3.6)continue;
            for(let k=0;k<3;k++)detail(x+k*.149,y-h*.5,.21,.051,h,.37,k===0?color:0xb8ada0);
          }
        }
        index++;
      }
      if(!anEntry.length&&!canopy&&name!=='桃园北食堂'){
        const chosen=rows.filter(r=>r.w>4&&r.origin.y<1.7&&r.axis.x>.67&&r.h<12)
          .sort((a,b)=>b.w-a.w)[0];
        if(chosen){
          const f=basis(chosen.origin,chosen.origin.clone().addScaledVector(chosen.axis,chosen.w));
          const outer=section(f,primary),w=Math.min(6.1,chosen.w-.24);
          const height=Math.min(4.15,chosen.origin.y+chosen.h+.12);
          outer(0,height,.72,w,.169,1.56,0x6b777a);
          outer(0,height+.09,1.47,w,.13,.144,color);
          for(const sign of [-1,1])beam(primary,f.point(sign*w*.39,height,1.33),f.point(sign*w*.39,height+.79,0),.055,aluminium);
          section(f,bulbs)(0,height-.1,1.27,w-.44,.054,.075,0xffe3bc);
        }
      }
    }
    batch('楼宇 · '+name,primary,mat,214);batch('精饰 · '+name,near,mat,80);
    primary=[];near=[];
  }
  return {add,finish,update,fronts};
}
